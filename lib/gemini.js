import crypto from 'node:crypto';

const modelsCache = new Map();
const explainCache = new Map();
const cardCache = new Map();

const MODELS_TTL_MS = 30 * 60 * 1000;
const EXPLAIN_TTL_MS = 6 * 60 * 60 * 1000;
const CARD_TTL_MS = 6 * 60 * 60 * 1000;

const FALLBACK_MODELS = [
    'gemini-3.5-flash-lite',
    'gemini-3.8-flash',
    'gemini-3-flash-preview',
    'gemini-2.5-flash-lite',
    'gemini-2.5-flash',
];

const EXCLUDE_MODEL_RE = /(embedding|imagen|veo|tts|audio|robotics|computer-use|aqa|bisection|learnlm|image|live|deep-research|nano-banana|exp-image|gemma-3n)/i;

function getCached(map, key, ttlMs) {
    const entry = map.get(key);
    if (!entry) return null;
    if (Date.now() - entry.at > ttlMs) {
        map.delete(key);
        return null;
    }
    return entry.value;
}

function setCached(map, key, value, maxSize = 500) {
    if (map.size >= maxSize) {
        const oldestKey = map.keys().next().value;
        map.delete(oldestKey);
    }
    map.set(key, { at: Date.now(), value });
}

function keyHash(apiKey) {
    return crypto.createHash('sha256').update(String(apiKey)).digest('hex').slice(0, 12);
}

export function getApiKey(req) {
    const headers = req?.headers || {};
    const fromHeader = headers['x-gemini-api-key'] || headers['X-Gemini-Api-Key'];
    const raw = (typeof fromHeader === 'string' && fromHeader.trim()) || process.env.GEMINI_API_KEY || '';
    return raw.trim();
}

export function requireApiKey(req) {
    const key = getApiKey(req);
    if (!key) {
        const err = new Error('请先在「我的」页面填入免费的 Gemini API Key');
        err.statusCode = 400;
        err.code = 'NO_API_KEY';
        throw err;
    }
    return key;
}

function parseVersionNumber(id) {
    const m = id.match(/gemini-(\d+(?:\.\d+)?)/i);
    return m ? parseFloat(m[1]) : 0;
}

function modelTier(id) {
    const lower = id.toLowerCase();
    if (lower.includes('flash-lite')) return 0;
    if (lower.includes('flash')) return 1;
    if (lower.includes('gemini')) return 2;
    return 3;
}

function normalizeModelId(name) {
    return String(name || '').replace(/^models\//, '').trim();
}

function mapGeminiError(status, bodyText) {
    let msg = bodyText || '';
    let apiStatus = '';
    try {
        const parsed = JSON.parse(bodyText);
        msg = parsed?.error?.message || msg;
        apiStatus = parsed?.error?.status || '';
    } catch {
        // Keep raw message
    }

    if (status === 400 && (/API_KEY_INVALID|API key not valid/i.test(msg))) {
        const err = new Error('Gemini API Key 无效或已失效，请检查是否完整复制自 Google AI Studio');
        err.statusCode = 401;
        err.code = 'INVALID_KEY';
        return err;
    }
    if (status === 403) {
        const err = new Error('该 API Key 暂无调用权限（可能地区受限或未启用 Gemini API）');
        err.statusCode = 403;
        err.code = 'PERMISSION_DENIED';
        return err;
    }
    if (status === 429 || apiStatus === 'RESOURCE_EXHAUSTED') {
        const err = new Error('免费额度触发每分钟限流了，等几秒再试或在「我的」切到 Flash-Lite 模型');
        err.statusCode = 429;
        err.code = 'RATE_LIMIT';
        return err;
    }
    if (status === 404 || (status === 400 && /model.*not found|deprecated|not supported/i.test(msg))) {
        const err = new Error(`当前模型不可用：${msg.slice(0, 120)}`);
        err.statusCode = 404;
        err.code = 'MODEL_NOT_FOUND';
        return err;
    }

    const err = new Error(`Gemini 调用失败 (${status})：${msg.slice(0, 140)}`);
    err.statusCode = status >= 400 && status < 600 ? status : 502;
    err.code = 'GEMINI_ERROR';
    return err;
}

export async function listAvailableModels(apiKey, forceRefresh = false) {
    const cacheKey = keyHash(apiKey);
    if (!forceRefresh) {
        const cached = getCached(modelsCache, cacheKey, MODELS_TTL_MS);
        if (cached) return cached;
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
    let res;
    for (let attempt = 0; attempt <= 1; attempt++) {
        try {
            res = await fetch(url, { signal: AbortSignal.timeout(15000) });
            break;
        } catch (e) {
            if (attempt === 0) {
                await new Promise((r) => setTimeout(r, 500));
                continue;
            }
            const err = new Error('无法连接到 Gemini 接口，请检查网络或 FlClash 代理节点');
            err.statusCode = 502;
            err.code = 'NETWORK_ERROR';
            throw err;
        }
    }

    const text = await res.text();
    if (!res.ok) throw mapGeminiError(res.status, text);

    const data = JSON.parse(text);
    const rawModels = Array.isArray(data.models) ? data.models : [];

    const filtered = rawModels
        .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => ({
            id: normalizeModelId(m.name),
            displayName: m.displayName || normalizeModelId(m.name),
            description: m.description || '',
        }))
        .filter((m) => m.id.startsWith('gemini') && !EXCLUDE_MODEL_RE.test(m.id));

    filtered.sort((a, b) => {
        const tierDiff = modelTier(a.id) - modelTier(b.id);
        if (tierDiff !== 0) return tierDiff;
        const verDiff = parseVersionNumber(b.id) - parseVersionNumber(a.id);
        if (verDiff !== 0) return verDiff;
        const aPreview = /preview|exp/i.test(a.id) ? 1 : 0;
        const bPreview = /preview|exp/i.test(b.id) ? 1 : 0;
        return aPreview - bPreview;
    });

    const models = filtered.slice(0, 12);
    const recommendedModel = models[0]?.id || FALLBACK_MODELS[0];
    const result = { recommendedModel, models };
    setCached(modelsCache, cacheKey, result, 50);
    return result;
}

function extractTextFromResponse(data) {
    const parts = data?.candidates?.[0]?.content?.parts;
    if (!Array.isArray(parts)) return '';
    // Skip internal reasoning/thought parts from Gemini 2.5/3.x models
    const visible = parts.filter((p) => !p.thought && typeof p.text === 'string');
    if (visible.length > 0) return visible.map((p) => p.text).join('\n').trim();
    return parts.filter((p) => typeof p.text === 'string').map((p) => p.text).join('\n').trim();
}

async function resolveModelName(apiKey, requestedModel, forceRefresh = false) {
    const clean = normalizeModelId(requestedModel);
    if (clean && clean !== 'auto') return clean;
    try {
        const info = await listAvailableModels(apiKey, forceRefresh);
        if (info.recommendedModel) return info.recommendedModel;
    } catch (err) {
        if (err.code === 'INVALID_KEY' || err.code === 'PERMISSION_DENIED') throw err;
    }
    return FALLBACK_MODELS[0];
}

export async function callGemini({
    apiKey,
    model = 'auto',
    contents,
    systemInstruction = '',
    jsonMode = false,
    maxOutputTokens = 1200,
    temperature = 0.5,
}) {
    const body = {
        contents,
        generationConfig: {
            temperature,
            maxOutputTokens,
        },
    };
    if (systemInstruction) {
        body.systemInstruction = { parts: [{ text: systemInstruction }] };
    }
    if (jsonMode) {
        body.generationConfig.responseMimeType = 'application/json';
    }

    const execute = async (targetModel) => {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        let res;
        for (let attempt = 0; attempt <= 1; attempt++) {
            try {
                res = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body),
                    signal: AbortSignal.timeout(25000),
                });
                break;
            } catch {
                if (attempt === 0) {
                    await new Promise((r) => setTimeout(r, 500));
                    continue;
                }
                const err = new Error('连接 Gemini 超时或代理网络波动，请稍后重试');
                err.statusCode = 502;
                err.code = 'NETWORK_ERROR';
                throw err;
            }
        }
        const text = await res.text();
        if (!res.ok) throw mapGeminiError(res.status, text);
        const data = JSON.parse(text);
        const output = extractTextFromResponse(data);
        if (!output) {
            const reason = data?.candidates?.[0]?.finishReason || 'EMPTY';
            const err = new Error(`Gemini 未返回内容（${reason}），请重试`);
            err.statusCode = 502;
            err.code = 'EMPTY_RESPONSE';
            throw err;
        }
        return { text: output, modelUsed: targetModel };
    };

    let currentModel = await resolveModelName(apiKey, model);
    try {
        return await execute(currentModel);
    } catch (err) {
        if (err.code !== 'MODEL_NOT_FOUND') throw err;
        // Refresh live model list and retry ONCE with another free-tier candidate
        let retryModel = null;
        try {
            const info = await listAvailableModels(apiKey, true);
            retryModel = info.models.find((m) => m.id !== currentModel)?.id || info.recommendedModel;
        } catch {
            retryModel = FALLBACK_MODELS.find((m) => m !== currentModel) || FALLBACK_MODELS[1];
        }
        if (!retryModel || retryModel === currentModel) throw err;
        return execute(retryModel);
    }
}

function safeParseJson(rawText) {
    if (!rawText) return null;
    const stripped = rawText
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
    try {
        return JSON.parse(stripped);
    } catch {
        const start = stripped.indexOf('{');
        const end = stripped.lastIndexOf('}');
        if (start >= 0 && end > start) {
            try {
                return JSON.parse(stripped.slice(start, end + 1));
            } catch {
                return null;
            }
        }
        return null;
    }
}

export async function explainRepo({ apiKey, model = 'auto', repoInfo, readmeText, forceRefresh = false }) {
    const fullName = repoInfo.fullName || `${repoInfo.author}/${repoInfo.repo || repoInfo.name}`;
    const cacheKey = fullName.toLowerCase();

    if (!forceRefresh) {
        const cached = getCached(explainCache, cacheKey, EXPLAIN_TTL_MS);
        if (cached) return { explanation: cached, modelUsed: cached.modelUsed, cached: true };
    }

    const systemInstruction = `你是「开源小红书」的中文科技解读助手，专门帮看不懂英文 README 的普通用户把 GitHub 开源项目讲成人话。
要求：
1. 必须用自然、接地气、通俗易懂的简体中文，像小红书博主给朋友种草一样好读，不要堆砌晦涩英文术语（遇到必须提到的术语用括号简单解释）。
2. 只依据提供的项目信息与 README 内容，不要胡编不存在的功能。如果 README 很短，就坦诚说明。
3. 严格输出合法 JSON 对象，字段如下：
{
  "xhsTitle": "吸睛但不浮夸的小红书风格中文标题（14-26字，可带1个emoji）",
  "oneLiner": "一句话说人话：它到底是干嘛的、能帮你省什么事（30-60字）",
  "highlights": ["核心亮点1（简短有画面感）", "核心亮点2", "核心亮点3"],
  "whoIsItFor": "最适合哪类人用（20-45字）",
  "howToUse": "普通人怎么快速上手或体验，如网页打开/下载安装包/命令行（30-80字）",
  "difficulty": "三选一：小白直接用 / 跟着教程能装 / 需要编程基础",
  "translatedDesc": "把原英文简介准确翻译成通顺的中文",
  "tags": ["3到5个简短中文标签，不带#号"]
}`;

    const userText = [
        `项目名称：${fullName}`,
        `主要语言：${repoInfo.language || '未知'}`,
        `Star 数：${repoInfo.stars || '未知'}（${repoInfo.starsToday || ''}）`,
        `英文简介：${repoInfo.description || '无'}`,
        '',
        'README 节选：',
        readmeText || '（未获取到 README 内容，请根据项目名称和英文简介给出谨慎、诚实的解读）',
    ].join('\n');

    const { text, modelUsed } = await callGemini({
        apiKey,
        model,
        systemInstruction,
        contents: [{ role: 'user', parts: [{ text: userText }] }],
        jsonMode: true,
        maxOutputTokens: 1400,
        temperature: 0.4,
    });

    const parsed = safeParseJson(text);
    const validDiff = new Set(['小白直接用', '跟着教程能装', '需要编程基础']);

    const explanation = parsed && typeof parsed === 'object'
        ? {
            xhsTitle: String(parsed.xhsTitle || fullName).slice(0, 48),
            oneLiner: String(parsed.oneLiner || parsed.translatedDesc || repoInfo.description || '').slice(0, 160),
            highlights: Array.isArray(parsed.highlights)
                ? parsed.highlights.map((x) => String(x)).filter(Boolean).slice(0, 5)
                : [],
            whoIsItFor: String(parsed.whoIsItFor || '对这个方向感兴趣的开发者与效率工具爱好者').slice(0, 120),
            howToUse: String(parsed.howToUse || '点击右上角「去 GitHub」查看 README 中的安装与使用步骤').slice(0, 220),
            difficulty: validDiff.has(parsed.difficulty) ? parsed.difficulty : '跟着教程能装',
            translatedDesc: String(parsed.translatedDesc || repoInfo.description || '').slice(0, 260),
            tags: Array.isArray(parsed.tags)
                ? parsed.tags.map((t) => String(t).replace(/^#+/, '').trim()).filter(Boolean).slice(0, 5)
                : [],
            modelUsed,
        }
        : {
            xhsTitle: `${fullName} · 项目中文速读`,
            oneLiner: text.slice(0, 160),
            highlights: [],
            whoIsItFor: '想快速了解该开源项目的中文用户',
            howToUse: '点击右上角「去 GitHub」查看原项目说明。',
            difficulty: '跟着教程能装',
            translatedDesc: text.slice(0, 300),
            tags: ['开源解读'],
            modelUsed,
        };

    setCached(explainCache, cacheKey, explanation);
    return { explanation, modelUsed, cached: false };
}

export async function translateCardsBatch({ apiKey, model = 'auto', repos = [] }) {
    const cleanRepos = Array.isArray(repos) ? repos.slice(0, 8) : [];
    const items = {};
    const toTranslate = [];

    for (const r of cleanRepos) {
        const fn = r?.fullName;
        if (!fn) continue;
        const cached = getCached(cardCache, fn.toLowerCase(), CARD_TTL_MS);
        if (cached) {
            items[fn] = cached;
        } else {
            toTranslate.push({
                fullName: fn,
                language: r.language || '',
                stars: r.stars || '',
                description: String(r.description || '').slice(0, 240),
            });
        }
    }

    if (toTranslate.length === 0) {
        return { items, modelUsed: 'cache' };
    }

    const systemInstruction = `你是「开源小红书」的卡片标题翻译官。请把下面 GitHub 英文项目批量转成手机双列瀑布流上超级好懂的中文种草卡片信息。
严格返回 JSON 对象，key 为对应的 fullName，value 为：
{
  "xhsTitle": "像小红书笔记一样的中文标题（10-20字，大白话直击功能）",
  "hook": "封面上的超短中文卖点（4-10字）",
  "tag": "一个2-4字中文分类词，如 AI神器 / 效率工具 / 开发必备 / 手机好玩",
  "difficulty": "三选一：小白可用 / 需部署 / 硬核开发"
}`;

    const prompt = JSON.stringify(toTranslate);
    const { text, modelUsed } = await callGemini({
        apiKey,
        model,
        systemInstruction,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        jsonMode: true,
        maxOutputTokens: 1600,
        temperature: 0.4,
    });

    const parsed = safeParseJson(text);
    if (parsed && typeof parsed === 'object') {
        for (const r of toTranslate) {
            const entry = parsed[r.fullName];
            if (entry && typeof entry === 'object') {
                const normalized = {
                    xhsTitle: String(entry.xhsTitle || '').slice(0, 36),
                    hook: String(entry.hook || '').slice(0, 18),
                    tag: String(entry.tag || '开源').slice(0, 8),
                    difficulty: String(entry.difficulty || '').slice(0, 8),
                };
                if (normalized.xhsTitle) {
                    items[r.fullName] = normalized;
                    setCached(cardCache, r.fullName.toLowerCase(), normalized);
                }
            }
        }
    }

    return { items, modelUsed };
}

export async function askAboutRepo({ apiKey, model = 'auto', repoInfo, readmeText, history = [], question, codeContext = null }) {
    const cleanQ = String(question || '').trim().slice(0, 500);
    if (!cleanQ) {
        const err = new Error('请输入你想问的问题');
        err.statusCode = 400;
        throw err;
    }

    const fullName = repoInfo.fullName || `${repoInfo.author}/${repoInfo.repo || repoInfo.name}`;
    const codeBlock = codeContext && codeContext.content
        ? `\n- 用户当前正在查看源码文件：${String(codeContext.path || '').slice(0, 200)}\n\`\`\`\n${String(codeContext.content).slice(0, 6000)}\n\`\`\``
        : '';

    const systemInstruction = `你是「开源小红书」评论区里的 AI 助手，正在回答中文用户关于 GitHub 项目 ${fullName} 的提问。
项目背景：
- 语言：${repoInfo.language || '未知'}
- 简介：${repoInfo.description || '无'}
- README 节选：
${(readmeText || '').slice(0, 6000)}${codeBlock}

回答要求：
- 用简短、口语化、像朋友答疑一样的简体中文（通常 80-240 字，必要时列 2-4 个短点）。
- 如果用户问的是当前源码文件，请重点用大白话讲清楚这个文件是干嘛的、核心逻辑有哪些。
- 如果 README 里没明确写（比如是否收费、是否支持手机），请诚实说“README 里没明确写到，建议去原仓库确认”，不要瞎编。`;

    const contents = [];
    const safeHistory = Array.isArray(history) ? history.slice(-6) : [];
    for (const h of safeHistory) {
        if (!h || !h.text) continue;
        contents.push({
            role: h.role === 'model' ? 'model' : 'user',
            parts: [{ text: String(h.text).slice(0, 1000) }],
        });
    }
    contents.push({ role: 'user', parts: [{ text: cleanQ }] });

    const { text, modelUsed } = await callGemini({
        apiKey,
        model,
        systemInstruction,
        contents,
        jsonMode: false,
        maxOutputTokens: 900,
        temperature: 0.4,
    });

    return { answer: text, modelUsed };
}
