import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';

const modelsCache = new Map();
const explainCache = new Map();
const cardCache = new Map();
const geminiBusyUntil = new Map();

const MODELS_TTL_MS = 30 * 60 * 1000;
const EXPLAIN_TTL_MS = 6 * 60 * 60 * 1000;
const CARD_TTL_MS = 6 * 60 * 60 * 1000;

const GEMINI_DEFAULT_BASE = 'https://generativelanguage.googleapis.com';
const FALLBACK_MODELS = [
    'gemini-2.5-flash-lite',
    'gemini-2.5-flash',
    'gemini-2.0-flash',
    'gemini-2.0-flash-lite',
    'gemini-3.5-flash-lite',
    'gemini-3.8-flash',
    'gemini-3-flash-preview',
];

const EXCLUDE_GEMINI_RE = /(embedding|imagen|veo|tts|audio|robotics|computer-use|aqa|bisection|learnlm|image|live|deep-research|nano-banana|exp-image|gemma-3n)/i;
const EXCLUDE_OPENAI_RE = /(embedding|whisper|tts|dall-e|moderation|rerank|bge-|speech|flux|sdxl|stable-diffusion)/i;
const PREFERRED_OPENAI_RE = /(flash|mini|deepseek|qwen|gpt-4o|gpt-4\.1|gpt-4|gpt-5|claude|gemini|glm|moonshot|kimi|llama|mistral)/i;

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

function hashText(val) {
    return crypto.createHash('sha256').update(String(val)).digest('hex').slice(0, 14);
}

function readHeader(req, lowerName) {
    const headers = req?.headers || {};
    const exact = headers[lowerName];
    if (typeof exact === 'string') return exact.trim();
    for (const [k, v] of Object.entries(headers)) {
        if (k.toLowerCase() === lowerName && typeof v === 'string') return v.trim();
    }
    return '';
}

function isLocalHostname(hostname) {
    const h = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
    return h === 'localhost' || h === '127.0.0.1' || h === '::1';
}

function isLoopbackAllowed() {
    return !process.env.VERCEL;
}

function isPrivateOrSpecialIpv4(ipv4) {
    const parts = ipv4.split('.').map((p) => Number(p));
    if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
        return true;
    }
    const [a, b, c] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10
    if (a === 127) return true; // 127.0.0.0/8
    if (a === 169 && b === 254) return true; // 169.254.0.0/16
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15
    if (a >= 224) return true; // 224.0.0.0/4 & 240.0.0.0/4
    return false;
}

function expandIpv6Groups(ip) {
    let addr = ip.toLowerCase();
    const v4Match = addr.match(/^(.*:)(\d+\.\d+\.\d+\.\d+)$/);
    if (v4Match) {
        const octets = v4Match[2].split('.').map((p) => Number(p));
        if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
            return null;
        }
        const hi = ((octets[0] << 8) | octets[1]).toString(16);
        const lo = ((octets[2] << 8) | octets[3]).toString(16);
        addr = `${v4Match[1]}${hi}:${lo}`;
    }

    const halves = addr.split('::');
    if (halves.length > 2) return null;
    const left = halves[0] ? halves[0].split(':').filter(Boolean) : [];
    const right = halves.length === 2 && halves[1] ? halves[1].split(':').filter(Boolean) : [];
    const missing = 8 - (left.length + right.length);
    if (halves.length === 1 && missing !== 0) return null;
    if (halves.length === 2 && missing < 0) return null;

    const full = halves.length === 2
        ? [...left, ...Array(missing).fill('0'), ...right]
        : left;
    if (full.length !== 8) return null;

    const groups = full.map((g) => parseInt(g, 16));
    if (groups.some((n) => Number.isNaN(n) || n < 0 || n > 0xffff)) return null;
    return groups;
}

export function isPrivateOrSpecialIp(ip) {
    const clean = String(ip || '').trim().toLowerCase().replace(/^\[|\]$/g, '').split('%')[0];
    const ver = net.isIP(clean);
    if (ver === 4) {
        return isPrivateOrSpecialIpv4(clean);
    }
    if (ver === 6) {
        const g = expandIpv6Groups(clean);
        if (!g) return true;
        // IPv4-mapped IPv6 (::ffff:0:0/96)
        if (g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0xffff) {
            const v4 = `${g[6] >> 8}.${g[6] & 0xff}.${g[7] >> 8}.${g[7] & 0xff}`;
            return isPrivateOrSpecialIpv4(v4);
        }
        // Unspecified ::
        if (g.every((x) => x === 0)) return true;
        // Loopback ::1
        if (g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0 && g[6] === 0 && g[7] === 1) {
            return true;
        }
        // fc00::/7 (unique local)
        if ((g[0] & 0xfe00) === 0xfc00) return true;
        // fe80::/10 (link-local)
        if ((g[0] & 0xffc0) === 0xfe80) return true;
        // ff00::/8 (multicast)
        if ((g[0] & 0xff00) === 0xff00) return true;
        return false;
    }
    return false;
}

function isBlockedHostname(hostname) {
    const h = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
    if (!h) return true;
    if (h === 'metadata.google.internal' || h === 'metadata.internal' || h.endsWith('.internal') || h.endsWith('.local')) {
        return true;
    }
    if (isLocalHostname(h)) {
        return !isLoopbackAllowed();
    }
    if (net.isIP(h) !== 0) {
        return isPrivateOrSpecialIp(h);
    }
    return false;
}

export function validateBaseUrl(rawUrl) {
    const clean = String(rawUrl || '').trim();
    if (!clean) return '';

    const withoutHash = clean.endsWith('#') ? clean.slice(0, -1).trim() : clean;
    let parsed;
    try {
        parsed = new URL(withoutHash);
    } catch {
        const err = new Error('API Base URL 格式不正确，请以 https:// 或 http:// 开头');
        err.statusCode = 400;
        err.code = 'INVALID_BASE_URL';
        throw err;
    }

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        const err = new Error('API Base URL 仅支持 https:// 或 http:// 协议');
        err.statusCode = 400;
        err.code = 'INVALID_BASE_URL';
        throw err;
    }

    if (parsed.username || parsed.password) {
        const err = new Error('API Base URL 不允许包含用户名或密码凭证');
        err.statusCode = 400;
        err.code = 'INVALID_BASE_URL';
        throw err;
    }

    if (isBlockedHostname(parsed.hostname)) {
        const err = new Error('出于安全限制，不允许访问该地址');
        err.statusCode = 400;
        err.code = 'INVALID_BASE_URL';
        throw err;
    }

    return clean;
}

export async function assertSafeUrl(rawUrl) {
    validateBaseUrl(rawUrl);
    const clean = String(rawUrl || '').trim();
    if (!clean) {
        const err = new Error('API Base URL 不能为空');
        err.statusCode = 400;
        err.code = 'INVALID_BASE_URL';
        throw err;
    }
    const withoutHash = clean.endsWith('#') ? clean.slice(0, -1).trim() : clean;
    const hostname = new URL(withoutHash).hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');

    if (isLocalHostname(hostname) && isLoopbackAllowed()) {
        return;
    }
    if (net.isIP(hostname) !== 0) {
        if (isPrivateOrSpecialIp(hostname)) {
            const err = new Error('出于安全限制，不允许访问内网或保留地址');
            err.statusCode = 400;
            err.code = 'INVALID_BASE_URL';
            throw err;
        }
        return;
    }

    let records;
    try {
        records = await dns.lookup(hostname, { all: true });
    } catch (dnsErr) {
        const err = new Error(`域名解析失败：${hostname}`);
        err.statusCode = 502;
        err.code = 'NETWORK_ERROR';
        err.cause = dnsErr;
        throw err;
    }

    if (!Array.isArray(records) || records.length === 0 || records.some((rec) => isPrivateOrSpecialIp(rec.address))) {
        const err = new Error('出于安全限制，不允许访问内网或保留地址');
        err.statusCode = 400;
        err.code = 'INVALID_BASE_URL';
        throw err;
    }
}

export function resolveOpenAiUrls(rawBaseUrl) {
    const valid = validateBaseUrl(rawBaseUrl);
    if (!valid) {
        const err = new Error('请先填写 API Base URL（如 https://api.deepseek.com/v1）');
        err.statusCode = 400;
        err.code = 'NO_BASE_URL';
        throw err;
    }

    if (valid.endsWith('#')) {
        const exact = valid.slice(0, -1).replace(/\/+$/, '');
        return {
            chatUrl: `${exact}/chat/completions`,
            modelsUrl: `${exact}/models`,
        };
    }

    const stripped = valid.replace(/\/+$/, '');
    if (/\/chat\/completions$/i.test(stripped)) {
        return {
            chatUrl: stripped,
            modelsUrl: stripped.replace(/\/chat\/completions$/i, '/models'),
        };
    }

    const parsed = new URL(stripped);
    const pathname = parsed.pathname.replace(/\/+$/, '');
    if (!pathname || pathname === '/') {
        return {
            chatUrl: `${stripped}/v1/chat/completions`,
            modelsUrl: `${stripped}/v1/models`,
        };
    }

    return {
        chatUrl: `${stripped}/chat/completions`,
        modelsUrl: `${stripped}/models`,
    };
}

function resolveGeminiBaseUrl(rawBaseUrl) {
    if (!rawBaseUrl) return GEMINI_DEFAULT_BASE;
    const valid = validateBaseUrl(rawBaseUrl);
    return valid
        .replace(/#$/, '')
        .replace(/\/+$/, '')
        .replace(/\/v1beta(?:\/models)?$/i, '')
        .replace(/\/v1$/i, '') || GEMINI_DEFAULT_BASE;
}

function isLocalOpenAi(aiConfig) {
    if (aiConfig?.provider !== 'openai' || !aiConfig.baseUrl) return false;
    try {
        const clean = aiConfig.baseUrl.endsWith('#') ? aiConfig.baseUrl.slice(0, -1) : aiConfig.baseUrl;
        return isLocalHostname(new URL(clean).hostname);
    } catch {
        return false;
    }
}

export function getAiConfig(req) {
    const rawProvider = (readHeader(req, 'x-ai-provider') || req?.body?.provider || 'gemini').toLowerCase();
    const provider = rawProvider === 'openai' ? 'openai' : 'gemini';

    const headerKey = readHeader(req, 'x-ai-api-key') || readHeader(req, 'x-gemini-api-key');
    const envKey = provider === 'gemini' ? (process.env.GEMINI_API_KEY || '') : (process.env.OPENAI_API_KEY || '');
    const apiKey = (headerKey || envKey).trim();

    const rawBaseUrl = readHeader(req, 'x-ai-base-url') || (typeof req?.body?.baseUrl === 'string' ? req.body.baseUrl.trim() : '');
    return { provider, apiKey, baseUrl: rawBaseUrl };
}

export function requireAiConfig(req) {
    const cfg = getAiConfig(req);
    if (cfg.baseUrl) {
        cfg.baseUrl = validateBaseUrl(cfg.baseUrl);
    }

    if (cfg.provider === 'openai') {
        if (!cfg.baseUrl) {
            const err = new Error('请先填写 OpenAI 兼容接口的 Base URL（如 https://api.deepseek.com/v1）');
            err.statusCode = 400;
            err.code = 'NO_BASE_URL';
            throw err;
        }
        resolveOpenAiUrls(cfg.baseUrl);
        if (!cfg.apiKey && !isLocalOpenAi(cfg)) {
            const err = new Error('请先在「我的 → AI 模型」配置 Gemini 或其他 AI 的 API Key');
            err.statusCode = 400;
            err.code = 'NO_API_KEY';
            throw err;
        }
        if (!cfg.apiKey && isLocalOpenAi(cfg)) {
            cfg.apiKey = 'ollama';
        }
        return cfg;
    }

    if (!cfg.apiKey) {
        const err = new Error('请先在「我的 → AI 模型」配置 Gemini 或其他 AI 的 API Key');
        err.statusCode = 400;
        err.code = 'NO_API_KEY';
        throw err;
    }
    cfg.baseUrl = resolveGeminiBaseUrl(cfg.baseUrl);
    return cfg;
}

export function getApiKey(req) {
    return getAiConfig(req).apiKey;
}

export function requireApiKey(req) {
    return requireAiConfig(req).apiKey;
}

function parseVersionNumber(id) {
    const m = String(id).match(/gemini-(\d+(?:\.\d+)?)/i);
    return m ? parseFloat(m[1]) : 0;
}

function geminiModelTier(id) {
    const lower = String(id).toLowerCase();
    if (lower.includes('flash-lite')) return 0;
    if (lower.includes('flash')) return 1;
    if (lower.includes('gemini')) return 2;
    return 3;
}

function normalizeGeminiModelId(name) {
    return String(name || '').replace(/^models\//, '').trim();
}

function mapGeminiError(status, bodyText) {
    let msg = '上游接口返回异常';
    let apiStatus = '';
    try {
        const parsed = JSON.parse(bodyText);
        const extracted = parsed?.error?.message || parsed?.message || parsed?.msg;
        if (typeof extracted === 'string' && extracted.trim()) {
            msg = extracted.trim().slice(0, 100);
        }
        apiStatus = parsed?.error?.status || '';
    } catch {
        // Non-JSON response body: do not echo raw upstream text
    }

    if (status === 400 && /API_KEY_INVALID|API key not valid/i.test(msg)) {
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
        const err = new Error('免费额度触发每分钟限流了，等几秒再试或在「我的 → AI 模型」切到 Flash-Lite / 其他模型');
        err.statusCode = 429;
        err.code = 'RATE_LIMIT';
        return err;
    }
    if (status === 404 || (status === 400 && /model.*not found|deprecated|not supported/i.test(msg))) {
        const err = new Error(`当前模型不可用：${msg.slice(0, 100)}`);
        err.statusCode = 404;
        err.code = 'MODEL_NOT_FOUND';
        return err;
    }

    if (status === 503 || apiStatus === 'UNAVAILABLE' || /high demand|overloaded|temporarily unavailable/i.test(msg)) {
        const err = new Error('Google 免费模型临时拥堵 (503)，已自动尝试备用模型仍较忙，稍等几秒点重试或在「我的 → AI 模型」切换其他模型');
        err.statusCode = 503;
        err.code = 'OVERLOADED';
        return err;
    }

    const err = new Error(`Gemini 调用失败 (${status})：${msg.slice(0, 100)}`);
    err.statusCode = status >= 400 && status < 600 ? status : 502;
    err.code = 'GEMINI_ERROR';
    return err;
}

function mapOpenAiError(status, bodyText) {
    let msg = '上游接口返回异常';
    try {
        const parsed = JSON.parse(bodyText);
        const extracted = parsed?.error?.message || parsed?.message || parsed?.msg;
        if (typeof extracted === 'string' && extracted.trim()) {
            msg = extracted.trim().slice(0, 100);
        }
    } catch {
        // Non-JSON response body: do not echo raw upstream text
    }

    if (status === 401) {
        const err = new Error('API Key 无效或未授权，请检查密钥是否完整粘贴');
        err.statusCode = 401;
        err.code = 'INVALID_KEY';
        return err;
    }
    if (status === 402) {
        const err = new Error('当前 AI 账号余额不足或需要充值');
        err.statusCode = 402;
        err.code = 'INSUFFICIENT_QUOTA';
        return err;
    }
    if (status === 403) {
        const err = new Error(`无权访问该模型或接口：${msg.slice(0, 100)}`);
        err.statusCode = 403;
        err.code = 'PERMISSION_DENIED';
        return err;
    }
    if (status === 404) {
        const err = new Error(`接口地址或模型不存在，请检查 Base URL 与模型 ID（${msg.slice(0, 100)}）`);
        err.statusCode = 404;
        err.code = 'MODEL_NOT_FOUND';
        return err;
    }
    if (status === 429) {
        const err = new Error('请求太快触发限流，等几秒再试或切换其他 AI 配置');
        err.statusCode = 429;
        err.code = 'RATE_LIMIT';
        return err;
    }

    const err = new Error(`AI 接口调用失败 (${status})：${msg.slice(0, 100)}`);
    err.statusCode = status >= 400 && status < 600 ? status : 502;
    err.code = 'OPENAI_ERROR';
    return err;
}

async function fetchWithRetry(url, options, timeoutMs, networkErrMsg) {
    await assertSafeUrl(url);
    for (let attempt = 0; attempt <= 1; attempt++) {
        try {
            return await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(timeoutMs) });
        } catch {
            if (attempt === 0) {
                await new Promise((r) => setTimeout(r, 500));
                continue;
            }
            const err = new Error(networkErrMsg);
            err.statusCode = 502;
            err.code = 'NETWORK_ERROR';
            throw err;
        }
    }
}

async function listGeminiModels(aiConfig, forceRefresh = false) {
    const base = resolveGeminiBaseUrl(aiConfig.baseUrl);
    const cacheKey = hashText(`gemini:${base}:${aiConfig.apiKey}`);
    if (!forceRefresh) {
        const cached = getCached(modelsCache, cacheKey, MODELS_TTL_MS);
        if (cached) return cached;
    }

    const url = `${base}/v1beta/models?key=${encodeURIComponent(aiConfig.apiKey)}`;
    const res = await fetchWithRetry(
        url,
        { method: 'GET' },
        15000,
        '无法连接到 Gemini 接口，请检查网络或代理节点'
    );

    const text = await res.text();
    if (!res.ok) throw mapGeminiError(res.status, text);

    const data = JSON.parse(text);
    const rawModels = Array.isArray(data.models) ? data.models : [];

    const filtered = rawModels
        .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => ({
            id: normalizeGeminiModelId(m.name),
            displayName: m.displayName || normalizeGeminiModelId(m.name),
            description: m.description || '',
        }))
        .filter((m) => m.id.startsWith('gemini') && !EXCLUDE_GEMINI_RE.test(m.id));

    filtered.sort((a, b) => {
        const tierDiff = geminiModelTier(a.id) - geminiModelTier(b.id);
        if (tierDiff !== 0) return tierDiff;
        const verDiff = parseVersionNumber(b.id) - parseVersionNumber(a.id);
        if (verDiff !== 0) return verDiff;
        const aPreview = /preview|exp/i.test(a.id) ? 1 : 0;
        const bPreview = /preview|exp/i.test(b.id) ? 1 : 0;
        return aPreview - bPreview;
    });

    const models = filtered.slice(0, 16);
    const recommendedModel = models[0]?.id || FALLBACK_MODELS[0];
    const result = { recommendedModel, models };
    setCached(modelsCache, cacheKey, result, 50);
    return result;
}

function buildOpenAiAuthHeaders(aiConfig) {
    const h = {
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://gitnote.local',
        'X-Title': 'GitNote',
    };
    const isLocal = isLocalOpenAi(aiConfig);
    if (aiConfig.apiKey && !(isLocal && aiConfig.apiKey === 'ollama')) {
        h.Authorization = `Bearer ${aiConfig.apiKey}`;
    }
    return h;
}

async function listOpenAiModels(aiConfig, { forceRefresh = false, testModel = '' } = {}) {
    const { chatUrl, modelsUrl } = resolveOpenAiUrls(aiConfig.baseUrl);
    const cacheKey = hashText(`openai:${modelsUrl}:${aiConfig.apiKey}`);
    if (!forceRefresh) {
        const cached = getCached(modelsCache, cacheKey, MODELS_TTL_MS);
        if (cached) return cached;
    }

    const headers = buildOpenAiAuthHeaders(aiConfig);
    const res = await fetchWithRetry(
        modelsUrl,
        { method: 'GET', headers },
        15000,
        '无法连接到该 AI 接口，请检查 Base URL 或网络/代理设置'
    );

    if ((res.status === 404 || res.status === 405 || res.status === 501) && testModel) {
        const pingRes = await fetchWithRetry(
            chatUrl,
            {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    model: testModel,
                    messages: [{ role: 'user', content: 'hi' }],
                    max_tokens: 8,
                    temperature: 0,
                }),
            },
            20000,
            '连接测试超时，请检查 Base URL 或网络'
        );
        const pingText = await pingRes.text();
        if (!pingRes.ok) throw mapOpenAiError(pingRes.status, pingText);
        return {
            recommendedModel: testModel,
            models: [{ id: testModel, displayName: testModel }],
            verifiedByPing: true,
        };
    }

    const text = await res.text();
    if (!res.ok) throw mapOpenAiError(res.status, text);

    let data;
    try {
        data = JSON.parse(text);
    } catch {
        const err = new Error('模型列表返回非 JSON 格式，请检查 Base URL 是否正确');
        err.statusCode = 502;
        err.code = 'INVALID_RESPONSE';
        throw err;
    }

    const raw = Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data?.models)
            ? data.models
            : [];

    const mapped = raw
        .map((m) => {
            const id = String(m?.id || m?.name || '').trim();
            return id ? { id, displayName: String(m?.display_name || m?.name || id) } : null;
        })
        .filter(Boolean);

    const chatOnly = mapped.filter((m) => !EXCLUDE_OPENAI_RE.test(m.id));
    const list = chatOnly.length > 0 ? chatOnly : mapped;

    list.sort((a, b) => {
        const aPref = PREFERRED_OPENAI_RE.test(a.id) ? 0 : 1;
        const bPref = PREFERRED_OPENAI_RE.test(b.id) ? 0 : 1;
        if (aPref !== bPref) return aPref - bPref;
        return a.id.localeCompare(b.id);
    });

    const models = list.slice(0, 80);
    const recommendedModel = (testModel && models.some((m) => m.id === testModel))
        ? testModel
        : (models[0]?.id || testModel || '');

    const result = { recommendedModel, models };
    setCached(modelsCache, cacheKey, result, 50);
    return result;
}

export async function listAvailableModels(configOrKey, optsOrForce = false) {
    const aiConfig = typeof configOrKey === 'string'
        ? { provider: 'gemini', apiKey: configOrKey, baseUrl: GEMINI_DEFAULT_BASE }
        : (configOrKey || { provider: 'gemini', apiKey: '', baseUrl: GEMINI_DEFAULT_BASE });
    const opts = typeof optsOrForce === 'boolean' ? { forceRefresh: optsOrForce } : (optsOrForce || {});

    if (aiConfig.provider === 'openai') {
        return listOpenAiModels(aiConfig, opts);
    }
    return listGeminiModels(aiConfig, Boolean(opts.forceRefresh));
}

function extractGeminiText(data) {
    const parts = data?.candidates?.[0]?.content?.parts;
    if (!Array.isArray(parts)) return '';
    const visible = parts.filter((p) => !p.thought && typeof p.text === 'string');
    if (visible.length > 0) return visible.map((p) => p.text).join('\n').trim();
    return parts.filter((p) => typeof p.text === 'string').map((p) => p.text).join('\n').trim();
}

function stripThinkBlocks(text) {
    return String(text || '').replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

function extractOpenAiText(data) {
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content === 'string') return stripThinkBlocks(content);
    if (Array.isArray(content)) {
        const joined = content
            .map((part) => (typeof part === 'string' ? part : (part?.text || '')))
            .join('\n');
        return stripThinkBlocks(joined);
    }
    return '';
}

async function resolveGeminiModelName(aiConfig, requestedModel, forceRefresh = false) {
    const clean = normalizeGeminiModelId(requestedModel);
    if (clean && clean !== 'auto') return clean;
    try {
        const info = await listGeminiModels(aiConfig, forceRefresh);
        if (info.recommendedModel) return info.recommendedModel;
    } catch (err) {
        if (err.code === 'INVALID_KEY' || err.code === 'PERMISSION_DENIED') throw err;
    }
    return FALLBACK_MODELS[0];
}

export async function callGemini({
    apiKey,
    baseUrl = GEMINI_DEFAULT_BASE,
    model = 'auto',
    contents,
    systemInstruction = '',
    jsonMode = false,
    maxOutputTokens = 1200,
    temperature = 0.5,
}) {
    const aiConfig = { provider: 'gemini', apiKey, baseUrl: resolveGeminiBaseUrl(baseUrl) };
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
        const url = `${aiConfig.baseUrl}/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const res = await fetchWithRetry(
            url,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            },
            25000,
            '连接 Gemini 超时或代理网络波动，请稍后重试'
        );
        const text = await res.text();
        if (!res.ok) throw mapGeminiError(res.status, text);
        const data = JSON.parse(text);
        const output = extractGeminiText(data);
        if (!output) {
            const reason = data?.candidates?.[0]?.finishReason || 'EMPTY';
            const err = new Error(`Gemini 未返回内容（${reason}），请重试`);
            err.statusCode = 502;
            err.code = 'EMPTY_RESPONSE';
            throw err;
        }
        return { text: output, modelUsed: targetModel, providerUsed: 'gemini' };
    };

    const currentModel = await resolveGeminiModelName(aiConfig, model);
    const now = Date.now();

    // Build a smart multi-model fallback list prioritizing non-busy & stable GA models
    const pool = [];
    const pushUnique = (id) => {
        const clean = normalizeGeminiModelId(id);
        if (clean && !pool.includes(clean)) pool.push(clean);
    };

    let availableIds = [];
    try {
        const info = await listGeminiModels(aiConfig, false);
        availableIds = (info.models || []).map((m) => m.id);
    } catch {
        availableIds = [];
    }

    const isBusy = (id) => (geminiBusyUntil.get(id) || 0) > now;
    const isStable = (id) => !/preview|exp/i.test(id);

    // If the user's primary model isn't in 503 cooldown, try it first; otherwise prefer healthy alternatives first
    if (!isBusy(currentModel)) pushUnique(currentModel);

    // Prefer healthy stable (GA) models from account's live model list first
    for (const id of availableIds) {
        if (!isBusy(id) && isStable(id)) pushUnique(id);
    }
    // Then healthy preview models from account's live list
    for (const id of availableIds) {
        if (!isBusy(id)) pushUnique(id);
    }
    // Then built-in GA fallback models
    for (const id of FALLBACK_MODELS) {
        if (!isBusy(id)) pushUnique(id);
    }
    // Finally include primary & remaining models as last resort if everything was marked busy
    pushUnique(currentModel);
    for (const id of availableIds) pushUnique(id);

    const candidates = pool.slice(0, 4);
    let lastErr = null;
    for (let i = 0; i < candidates.length; i++) {
        const targetModel = candidates[i];
        try {
            const result = await execute(targetModel);
            geminiBusyUntil.delete(targetModel);
            return result;
        } catch (err) {
            lastErr = err;
            const retryable = err.code === 'MODEL_NOT_FOUND'
                || err.code === 'OVERLOADED'
                || err.code === 'RATE_LIMIT'
                || err.code === 'EMPTY_RESPONSE'
                || err.statusCode === 503
                || err.statusCode === 500
                || err.statusCode === 502
                || err.statusCode === 504;
            if (!retryable) throw err;

            if (err.statusCode === 503 || err.code === 'OVERLOADED') {
                geminiBusyUntil.set(targetModel, Date.now() + 45000);
            } else if (err.code === 'RATE_LIMIT') {
                geminiBusyUntil.set(targetModel, Date.now() + 15000);
            }

            if (i + 1 < candidates.length) {
                const nextModel = candidates[i + 1];
                console.log(`[gemini] ${targetModel} failed (${err.statusCode || err.code}), fallback -> ${nextModel}`);
                const delayMs = err.statusCode === 503 || err.code === 'OVERLOADED' ? 400 + i * 350 : 200;
                await new Promise((r) => setTimeout(r, delayMs));
            }
        }
    }
    throw lastErr || new Error('Gemini 暂时繁忙，请稍后重试');
}

export async function callOpenAi({
    aiConfig,
    model,
    contents,
    systemInstruction = '',
    jsonMode = false,
    maxOutputTokens = 1200,
    temperature = 0.5,
}) {
    const { chatUrl } = resolveOpenAiUrls(aiConfig.baseUrl);
    let targetModel = String(model || '').trim();
    if (!targetModel || targetModel === 'auto') {
        const info = await listOpenAiModels(aiConfig, { forceRefresh: false });
        targetModel = info.recommendedModel;
    }
    if (!targetModel) {
        const err = new Error('请填写或选择一个模型 ID（如 deepseek-chat）');
        err.statusCode = 400;
        err.code = 'NO_MODEL';
        throw err;
    }

    const messages = [];
    if (systemInstruction) {
        messages.push({ role: 'system', content: systemInstruction });
    }
    for (const c of contents || []) {
        const text = Array.isArray(c?.parts)
            ? c.parts.map((p) => (typeof p?.text === 'string' ? p.text : '')).join('\n')
            : '';
        if (!text) continue;
        messages.push({
            role: c.role === 'model' || c.role === 'assistant' ? 'assistant' : 'user',
            content: text,
        });
    }

    const headers = buildOpenAiAuthHeaders(aiConfig);
    const send = async (withJsonFormat) => {
        const payload = {
            model: targetModel,
            messages,
            temperature,
            max_tokens: maxOutputTokens,
        };
        if (withJsonFormat) {
            payload.response_format = { type: 'json_object' };
        }
        const res = await fetchWithRetry(
            chatUrl,
            {
                method: 'POST',
                headers,
                body: JSON.stringify(payload),
            },
            30000,
            '连接该 AI 接口超时或网络波动，请稍后重试'
        );
        const text = await res.text();
        return { res, text };
    };

    let { res, text } = await send(jsonMode);
    if (!res.ok && jsonMode && (res.status === 400 || res.status === 422) && /response_format|json_object|unsupported/i.test(text)) {
        ({ res, text } = await send(false));
    }
    if (!res.ok) throw mapOpenAiError(res.status, text);

    let data;
    try {
        data = JSON.parse(text);
    } catch {
        const err = new Error('AI 接口返回了非 JSON 响应，请检查 Base URL');
        err.statusCode = 502;
        err.code = 'INVALID_RESPONSE';
        throw err;
    }

    const output = extractOpenAiText(data);
    if (!output) {
        const err = new Error('AI 未返回有效文本内容，请重试');
        err.statusCode = 502;
        err.code = 'EMPTY_RESPONSE';
        throw err;
    }
    return { text: output, modelUsed: data?.model || targetModel, providerUsed: 'openai' };
}

async function callAi({ aiConfig, apiKey, model = 'auto', contents, systemInstruction = '', jsonMode = false, maxOutputTokens = 1200, temperature = 0.5 }) {
    const cfg = aiConfig || { provider: 'gemini', apiKey, baseUrl: GEMINI_DEFAULT_BASE };
    if (cfg.provider === 'openai') {
        return callOpenAi({ aiConfig: cfg, model, contents, systemInstruction, jsonMode, maxOutputTokens, temperature });
    }
    return callGemini({
        apiKey: cfg.apiKey,
        baseUrl: cfg.baseUrl,
        model,
        contents,
        systemInstruction,
        jsonMode,
        maxOutputTokens,
        temperature,
    });
}

function safeParseJson(rawText) {
    if (!rawText) return null;
    const stripped = stripThinkBlocks(rawText)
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

export function buildExplainCacheKey({ tokenScope = 'anon', baseUrl = '', fullName = '', provider = 'gemini', model = 'auto', description = '', readmeText = '' }) {
    const baseScope = hashText(baseUrl || GEMINI_DEFAULT_BASE).slice(0, 10);
    const contentScope = hashText(`${String(description || '').slice(0, 120)}|${String(readmeText || '').slice(0, 200)}`).slice(0, 10);
    return `${tokenScope}::${baseScope}::${String(fullName).toLowerCase()}::${provider}::${model || 'auto'}::${contentScope}`;
}

export function buildCardCacheKey({ tokenScope = 'anon', baseUrl = '', provider = 'gemini', model = 'auto', fullName = '', description = '' }) {
    const baseScope = hashText(baseUrl || GEMINI_DEFAULT_BASE).slice(0, 10);
    const descScope = hashText(String(description || '').slice(0, 120)).slice(0, 8);
    return `${tokenScope}::${baseScope}::${provider}::${model || 'auto'}::${String(fullName).toLowerCase()}::${descScope}`;
}

export async function explainRepo({ aiConfig, apiKey, model = 'auto', repoInfo, readmeText, forceRefresh = false, tokenScope = 'anon' }) {
    const cfg = aiConfig || { provider: 'gemini', apiKey, baseUrl: GEMINI_DEFAULT_BASE };
    const fullName = repoInfo.fullName || `${repoInfo.author}/${repoInfo.repo || repoInfo.name}`;
    const cacheKey = buildExplainCacheKey({
        tokenScope,
        baseUrl: cfg.baseUrl,
        fullName,
        provider: cfg.provider,
        model,
        description: repoInfo.description,
        readmeText,
    });

    if (!forceRefresh) {
        const cached = getCached(explainCache, cacheKey, EXPLAIN_TTL_MS);
        if (cached) {
            return {
                explanation: cached,
                modelUsed: cached.modelUsed,
                providerUsed: cached.providerUsed || cfg.provider,
                cached: true,
            };
        }
    }

    const systemInstruction = `你是「开源小红书」的中文科技解读助手，专门帮看不懂英文 README 的普通用户把 GitHub 开源项目讲成人话。
要求：
1. 必须用自然、接地气、通俗易懂的简体中文，像小红书博主给朋友种草一样好读，不要堆砌晦涩英文术语（遇到必须提到的术语用括号简单解释）。
2. 只依据提供的项目信息与 README 内容，不要胡编不存在的功能。如果 README 很短，就坦诚说明。
3. 严格输出合法 JSON 对象，不要包含额外说明文字，字段如下：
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

    const { text, modelUsed, providerUsed } = await callAi({
        aiConfig: cfg,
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
            howToUse: String(parsed.howToUse || '点击右上角「GitHub」查看 README 中的安装与使用步骤').slice(0, 220),
            difficulty: validDiff.has(parsed.difficulty) ? parsed.difficulty : '跟着教程能装',
            translatedDesc: String(parsed.translatedDesc || repoInfo.description || '').slice(0, 260),
            tags: Array.isArray(parsed.tags)
                ? parsed.tags.map((t) => String(t).replace(/^#+/, '').trim()).filter(Boolean).slice(0, 5)
                : [],
            modelUsed,
            providerUsed,
        }
        : {
            xhsTitle: `${fullName} · 项目中文速读`,
            oneLiner: text.slice(0, 160),
            highlights: [],
            whoIsItFor: '想快速了解该开源项目的中文用户',
            howToUse: '点击右上角「GitHub」查看原项目说明。',
            difficulty: '跟着教程能装',
            translatedDesc: text.slice(0, 300),
            tags: ['开源解读'],
            modelUsed,
            providerUsed,
        };

    setCached(explainCache, cacheKey, explanation);
    return { explanation, modelUsed, providerUsed, cached: false };
}

export async function translateCardsBatch({ aiConfig, apiKey, model = 'auto', repos = [], tokenScope = 'anon' }) {
    const cfg = aiConfig || { provider: 'gemini', apiKey, baseUrl: GEMINI_DEFAULT_BASE };
    const cleanRepos = Array.isArray(repos) ? repos.slice(0, 12) : [];
    const items = {};
    const toTranslate = [];
    const keyByFullName = new Map();

    for (const r of cleanRepos) {
        const fn = r?.fullName;
        if (!fn) continue;
        const desc = String(r.description || '').slice(0, 240);
        const cKey = buildCardCacheKey({
            tokenScope,
            baseUrl: cfg.baseUrl,
            provider: cfg.provider,
            model,
            fullName: fn,
            description: desc,
        });
        keyByFullName.set(fn, cKey);
        const cached = getCached(cardCache, cKey, CARD_TTL_MS);
        if (cached) {
            items[fn] = cached;
        } else {
            toTranslate.push({
                fullName: fn,
                language: r.language || '',
                stars: r.stars || '',
                description: desc,
            });
        }
    }

    if (toTranslate.length === 0) {
        return { items, modelUsed: 'cache', providerUsed: cfg.provider };
    }

    const systemInstruction = `你是「开源小红书」的卡片标题翻译官。请把下面 GitHub 英文项目批量转成手机双列瀑布流上超级好懂的中文种草卡片信息。
严格返回合法 JSON 对象，key 为对应的 fullName，value 为：
{
  "xhsTitle": "像小红书笔记一样的中文标题（10-20字，大白话直击功能）",
  "hook": "封面上的超短中文卖点（4-10字）",
  "tag": "一个2-4字中文分类词，如 AI神器 / 效率工具 / 开发必备 / 手机好玩",
  "difficulty": "三选一：小白可用 / 需部署 / 硬核开发"
}`;

    const prompt = JSON.stringify(toTranslate);
    const { text, modelUsed, providerUsed } = await callAi({
        aiConfig: cfg,
        model,
        systemInstruction,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        jsonMode: true,
        maxOutputTokens: 2400,
        temperature: 0.4,
    });

    const parsed = safeParseJson(text);
    if (parsed && typeof parsed === 'object') {
        const lowerMap = new Map();
        for (const [k, v] of Object.entries(parsed)) {
            lowerMap.set(String(k).trim().toLowerCase(), v);
        }
        for (const r of toTranslate) {
            const entry = parsed[r.fullName] || lowerMap.get(r.fullName.toLowerCase());
            if (entry && typeof entry === 'object') {
                const normalized = {
                    xhsTitle: String(entry.xhsTitle || '').slice(0, 36),
                    hook: String(entry.hook || '').slice(0, 18),
                    tag: String(entry.tag || '开源').slice(0, 8),
                    difficulty: String(entry.difficulty || '').slice(0, 8),
                };
                if (normalized.xhsTitle) {
                    items[r.fullName] = normalized;
                    const cKey = keyByFullName.get(r.fullName) || buildCardCacheKey({
                        tokenScope,
                        baseUrl: cfg.baseUrl,
                        provider: cfg.provider,
                        model,
                        fullName: r.fullName,
                        description: r.description,
                    });
                    setCached(cardCache, cKey, normalized);
                }
            }
        }
    }

    return { items, modelUsed, providerUsed };
}

export async function askAboutRepo({ aiConfig, apiKey, model = 'auto', repoInfo, readmeText, history = [], question, codeContext = null }) {
    const cfg = aiConfig || { provider: 'gemini', apiKey, baseUrl: GEMINI_DEFAULT_BASE };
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
            role: h.role === 'model' || h.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: String(h.text).slice(0, 1000) }],
        });
    }
    contents.push({ role: 'user', parts: [{ text: cleanQ }] });

    const { text, modelUsed, providerUsed } = await callAi({
        aiConfig: cfg,
        model,
        systemInstruction,
        contents,
        jsonMode: false,
        maxOutputTokens: 900,
        temperature: 0.4,
    });

    return { answer: text, modelUsed, providerUsed };
}
