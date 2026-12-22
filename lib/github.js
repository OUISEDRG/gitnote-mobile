import crypto from 'node:crypto';
import * as cheerio from 'cheerio';

const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';
const VALID_SINCE = new Set(['daily', 'weekly', 'monthly']);
const SEGMENT_RE = /^[A-Za-z0-9._-]+$/;

const trendingCache = new Map();
const lastGoodTrendingCache = new Map();
const searchCache = new Map();
const repoDetailCache = new Map();
const repoMetaCache = new Map();
const treeCache = new Map();
const userSyncCache = new Map();

const TRENDING_TTL_MS = 30 * 60 * 1000;
const FALLBACK_TTL_MS = 2 * 60 * 1000;
const SEARCH_TTL_MS = 15 * 60 * 1000;
const LATEST_TTL_MS = 10 * 60 * 1000;
const DETAIL_TTL_MS = 60 * 60 * 1000;
const META_TTL_MS = 15 * 60 * 1000;
const TREE_TTL_MS = 10 * 60 * 1000;
const USER_SYNC_TTL_MS = 3 * 60 * 1000;

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientNetworkError(err) {
    const msg = String(err?.message || '').toLowerCase();
    const code = String(err?.cause?.code || err?.code || '').toUpperCase();
    return (
        msg.includes('fetch failed') ||
        msg.includes('timeout') ||
        msg.includes('aborted') ||
        msg.includes('socket') ||
        err?.name === 'AbortError' ||
        err?.name === 'TimeoutError' ||
        ['ECONNRESET', 'ETIMEDOUT', 'ECONNREFUSED', 'EPIPE', 'ENOTFOUND', 'EAI_AGAIN', 'UND_ERR_SOCKET', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT'].includes(code)
    );
}

async function resilientFetch(url, options = {}, { retries = 2, timeoutMs = 15000 } = {}) {
    let lastErr = null;
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const res = await fetch(url, {
                ...options,
                signal: AbortSignal.timeout(timeoutMs),
            });
            if (attempt < retries && [502, 503, 504].includes(res.status)) {
                await sleep(attempt === 0 ? 350 : 900);
                continue;
            }
            return res;
        } catch (err) {
            lastErr = err;
            if (attempt < retries && isTransientNetworkError(err)) {
                console.warn(`[net] retry ${attempt + 1}/${retries} (${err.cause?.code || err.message})`);
                await sleep(attempt === 0 ? 350 : 900);
                continue;
            }
            break;
        }
    }
    const friendly = new Error('连接 GitHub 超时或代理网络波动，请点重试（如刚切换 FlClash 节点，等 1 秒再刷即可）');
    friendly.statusCode = 502;
    friendly.code = 'GITHUB_NETWORK_ERROR';
    friendly.cause = lastErr;
    throw friendly;
}

const BINARY_EXT_RE = /\.(png|jpe?g|gif|webp|ico|pdf|zip|tar|gz|7z|rar|exe|dll|so|dylib|woff2?|ttf|otf|eot|mp4|mp3|wav|mov|avi|mkv|apk|ipa|jar|class|pyc|wasm|bin|sqlite|db)$/i;

function getCached(map, key, ttlMs) {
    const entry = map.get(key);
    if (!entry) return null;
    const effectiveTtl = entry.ttlMs ?? ttlMs;
    if (Date.now() - entry.at > effectiveTtl) {
        map.delete(key);
        return null;
    }
    return entry.value;
}

function setCached(map, key, value, maxSize = 240, ttlMs = null) {
    if (map.size >= maxSize) {
        const oldestKey = map.keys().next().value;
        map.delete(oldestKey);
    }
    map.set(key, { at: Date.now(), value, ttlMs });
}

export function tokenScopeTag(token) {
    if (!token) return 'anon';
    return crypto.createHash('sha256').update(String(token)).digest('hex').slice(0, 10);
}

export function getUserGithubToken(req) {
    const headers = req?.headers || {};
    for (const [k, v] of Object.entries(headers)) {
        if (k.toLowerCase() === 'x-github-token' && typeof v === 'string') {
            return v.trim();
        }
    }
    return '';
}

export function getAppGithubToken() {
    return String(process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '').trim();
}

export function getGithubToken(req) {
    return getUserGithubToken(req) || getAppGithubToken();
}

export function validateRepoSegment(seg) {
    return typeof seg === 'string' && seg.length > 0 && seg.length <= 100 && seg !== '.' && seg !== '..' && SEGMENT_RE.test(seg);
}

export function hashThemeIndex(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
        h = (h * 31 + str.charCodeAt(i)) | 0;
    }
    return Math.abs(h) % 10;
}

export function formatCount(num) {
    const n = Number(num) || 0;
    if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
    return String(n);
}

function parseNumber(str) {
    const cleaned = String(str || '').replace(/[^\d]/g, '');
    return cleaned ? parseInt(cleaned, 10) : 0;
}

function normalizeLanguageSlug(language) {
    if (!language) return '';
    const trimmed = String(language).trim().toLowerCase();
    if (!trimmed || trimmed === 'all' || trimmed === '全部') return '';
    const map = {
        'c++': 'c++',
        'cpp': 'c++',
        'c#': 'c#',
        'csharp': 'c#',
        'js': 'javascript',
        'ts': 'typescript',
        'py': 'python',
    };
    const slug = map[trimmed] || trimmed;
    if (!/^[a-z0-9+#._-]+$/.test(slug)) return '';
    return slug;
}

function getLanguageColor(lang) {
    const colors = {
        'JavaScript': '#f1e05a',
        'TypeScript': '#3178c6',
        'Python': '#3572A5',
        'Rust': '#dea584',
        'Go': '#00ADD8',
        'Java': '#b07219',
        'Kotlin': '#A97BFF',
        'Swift': '#F05138',
        'C++': '#f34b7d',
        'C': '#555555',
        'C#': '#178600',
        'Dart': '#00B4AB',
        'Vue': '#41b883',
        'HTML': '#e34c26',
        'CSS': '#563d7c',
        'Shell': '#89e051',
        'Ruby': '#701516',
        'PHP': '#4F5D95',
        'Jupyter Notebook': '#DA5B0B',
    };
    return colors[lang] || '#ff2442';
}

function getGithubHeaders(extra = {}, token = '') {
    const headers = {
        'User-Agent': UA,
        ...extra,
    };
    const effective = token ? String(token).trim() : '';
    if (effective) headers['Authorization'] = `Bearer ${effective}`;
    return headers;
}

function hasNextLink(linkHeader) {
    return /<[^>]+>;\s*rel="next"/i.test(String(linkHeader || ''));
}

function formatRecency(isoDate) {
    if (!isoDate) return '精选';
    const diffMs = Date.now() - new Date(isoDate).getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    if (diffHours < 24) return '今日更新';
    if (diffHours < 24 * 7) return '本周更新';
    if (diffHours < 24 * 30) return '本月活跃';
    return '高星经典';
}

function mapSearchRepo(item, badgeLabel) {
    const author = item.owner?.login || 'github';
    const name = item.name || 'repo';
    const fullName = item.full_name || `${author}/${name}`;
    const lang = item.language || '开源精选';
    return {
        author,
        name,
        fullName,
        url: item.html_url || `https://github.com/${fullName}`,
        avatar: item.owner?.avatar_url
            ? `${item.owner.avatar_url}${item.owner.avatar_url.includes('?') ? '&' : '?'}s=96`
            : `https://github.com/${author}.png?size=96`,
        description: item.description || '点击查看项目详情与 Gemini 中文白话解读',
        language: lang,
        languageColor: getLanguageColor(lang),
        stars: formatCount(item.stargazers_count || 0),
        starsCount: item.stargazers_count || 0,
        forks: formatCount(item.forks_count || 0),
        starsToday: badgeLabel || formatRecency(item.pushed_at || item.updated_at),
        pushedAt: item.pushed_at || item.updated_at || '',
        license: item.license?.spdx_id && item.license.spdx_id !== 'NOASSERTION' ? item.license.spdx_id : '',
        topics: Array.isArray(item.topics) ? item.topics.slice(0, 4) : [],
        isPrivate: Boolean(item.private),
        themeIndex: hashThemeIndex(fullName),
    };
}

function handleGithubApiError(res, fallbackMsg) {
    if (res.status === 401) {
        const err = new Error('GitHub 授权码无效或已过期，请重新生成');
        err.statusCode = 401;
        err.code = 'GITHUB_UNAUTHORIZED';
        return err;
    }
    if (res.status === 403 || res.status === 429) {
        const err = new Error('GitHub 接口请求太频繁或权限不足，可在「我的」连接 GitHub 提升到 5,000 次/小时');
        err.statusCode = 429;
        return err;
    }
    const err = new Error(`${fallbackMsg} (${res.status})`);
    err.statusCode = res.status;
    return err;
}

async function fetchDiscoverContinuation({ since, language, page, token = '', publicOnly = false }) {
    const pageNum = Math.max(2, Math.min(10, parseInt(page, 10) || 2));
    const langSlug = normalizeLanguageSlug(language);
    const cacheKey = `cont:${tokenScopeTag(token)}:${publicOnly ? 'pub' : 'any'}:${since}:${langSlug}:p=${pageNum}`;
    const cached = getCached(searchCache, cacheKey, SEARCH_TTL_MS);
    if (cached) return { ...cached, cached: true };

    const days = since === 'monthly' ? 90 : since === 'weekly' ? 30 : 14;
    const minStars = since === 'monthly' ? 150 : since === 'weekly' ? 80 : 50;
    const sinceDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const dateFilter = since === 'daily' ? `pushed:>${sinceDate}` : `created:>${sinceDate}`;
    const parts = [dateFilter, `stars:>${minStars}`];
    if (publicOnly) parts.push('is:public');
    if (langSlug) parts.push(`language:${langSlug}`);
    const q = parts.join(' ');

    const apiPage = pageNum - 1;
    const apiUrl = `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=24&page=${apiPage}`;
    const res = await resilientFetch(apiUrl, {
        headers: getGithubHeaders({ Accept: 'application/vnd.github+json' }, token),
    });
    if (!res.ok) throw handleGithubApiError(res, '加载更多热门项目失败');

    const data = await res.json();
    const items = Array.isArray(data.items) ? data.items : [];
    const totalCount = Math.min(data.total_count || 0, 240);
    const repos = items.map((item) => mapSearchRepo(item));

    const result = {
        repos,
        since,
        language: langSlug,
        page: pageNum,
        totalCount,
        hasMore: pageNum < 10 && apiPage * 24 < totalCount && items.length >= 12,
        source: 'discover-continuation',
    };
    if (repos.length > 0) setCached(searchCache, cacheKey, result);
    return { ...result, cached: false };
}

async function fallbackTrendingFromSearch(since, language, token = '', publicOnly = false) {
    const days = since === 'monthly' ? 30 : since === 'weekly' ? 7 : 3;
    const dateStr = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const parts = [`created:>${dateStr}`];
    if (publicOnly) parts.push('is:public');
    if (language) parts.push(`language:${language}`);
    const apiUrl = `https://api.github.com/search/repositories?q=${encodeURIComponent(parts.join(' '))}&sort=stars&order=desc&per_page=24`;
    const res = await resilientFetch(apiUrl, {
        headers: getGithubHeaders({ Accept: 'application/vnd.github+json' }, token),
    });
    if (!res.ok) throw handleGithubApiError(res, 'GitHub Search API 获取失败');
    const data = await res.json();
    const items = Array.isArray(data.items) ? data.items : [];
    return items.map((item) => mapSearchRepo(item, since === 'monthly' ? '月榜新星' : since === 'weekly' ? '周榜新星' : '今日新星'));
}

export async function fetchTrending({ since = 'daily', language = '', page = 1, token = '', publicOnly = false } = {}) {
    const timeRange = VALID_SINCE.has(since) ? since : 'daily';
    const langSlug = normalizeLanguageSlug(language);
    const pageNum = Math.max(1, Math.min(10, parseInt(page, 10) || 1));

    if (pageNum >= 2) {
        return fetchDiscoverContinuation({ since: timeRange, language: langSlug, page: pageNum, token, publicOnly });
    }

    const cacheKey = `${timeRange}:${langSlug}:p=1`;
    const cached = getCached(trendingCache, cacheKey, TRENDING_TTL_MS);
    if (cached) return { ...cached, cached: true };

    const langPath = langSlug ? `/${encodeURIComponent(langSlug)}` : '';
    const trendingUrl = `https://github.com/trending${langPath}?since=${timeRange}`;

    let repos = [];
    let source = 'trending';

    try {
        const res = await resilientFetch(trendingUrl, {
            headers: {
                'User-Agent': UA,
                'Accept': 'text/html,application/xhtml+xml',
                'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
            },
        }, { retries: 2, timeoutMs: 14000 });
        if (!res.ok) throw new Error(`Trending HTTP ${res.status}`);
        const html = await res.text();
        const $ = cheerio.load(html);

        $('article.Box-row').each((_, el) => {
            const row = $(el);
            const href = row.find('h2 > a').attr('href')?.trim();
            if (!href) return;
            const parts = href.split('/').filter(Boolean);
            if (parts.length < 2) return;
            const author = parts[0];
            const name = parts[1];
            const fullName = `${author}/${name}`;

            const description = row.find('p').first().text().replace(/\s+/g, ' ').trim();
            const langEl = row.find('span[itemprop="programmingLanguage"]').first();
            const lang = langEl.text().trim() || '开源精选';
            const colorStyle = row.find('.repo-language-color').first().attr('style') || '';
            const colorMatch = colorStyle.match(/background-color:\s*([^;]+)/i);
            const languageColor = colorMatch ? colorMatch[1].trim() : getLanguageColor(lang);

            const starsRaw = row.find(`a[href="${href}/stargazers"]`).first().text().trim();
            const forksRaw = row.find(`a[href="${href}/forks"]`).first().text().trim();
            const starsCount = parseNumber(starsRaw);

            const todayRaw = row.find('span.float-sm-right').first().text().replace(/\s+/g, ' ').trim();
            const todayNum = parseNumber(todayRaw);
            const suffix = timeRange === 'weekly' ? '本周' : timeRange === 'monthly' ? '本月' : '今日';
            const starsToday = todayNum > 0 ? `+${formatCount(todayNum)} ${suffix}` : suffix;

            repos.push({
                author,
                name,
                fullName,
                url: `https://github.com/${fullName}`,
                avatar: `https://github.com/${author}.png?size=96`,
                description: description || '暂无英文简介，点开让 Gemini 读取 README 帮你看懂',
                language: lang,
                languageColor,
                stars: formatCount(starsCount),
                starsCount,
                forks: formatCount(parseNumber(forksRaw)),
                starsToday,
                topics: [],
                isPrivate: false,
                themeIndex: hashThemeIndex(fullName),
            });
        });
    } catch (err) {
        console.warn('[trending] scrape failed, using search fallback:', err.message);
    }

    if (repos.length === 0) {
        try {
            source = 'search-fallback';
            repos = await fallbackTrendingFromSearch(timeRange, langSlug, token, publicOnly);
        } catch (fallbackErr) {
            const lastGood = lastGoodTrendingCache.get(cacheKey);
            if (lastGood && lastGood.repos?.length > 0) {
                console.warn('[trending] serving stale last-good cache after failure:', fallbackErr.message);
                return { ...lastGood, cached: true, stale: true };
            }
            throw fallbackErr;
        }
    }

    const result = { repos, since: timeRange, language: langSlug, page: 1, hasMore: true, source };
    if (repos.length > 0 && !(source === 'search-fallback' && !publicOnly && token)) {
        const ttl = source === 'trending' ? TRENDING_TTL_MS : FALLBACK_TTL_MS;
        setCached(trendingCache, cacheKey, result, 120, ttl);
        if (source === 'trending') {
            lastGoodTrendingCache.set(cacheKey, result);
        } else if (!lastGoodTrendingCache.has(cacheKey)) {
            lastGoodTrendingCache.set(cacheKey, result);
        }
    }
    return { ...result, cached: false };
}

export async function fetchLatestRepos({ language = '', page = 1, token = '', publicOnly = false } = {}) {
    const langSlug = normalizeLanguageSlug(language);
    const pageNum = Math.max(1, Math.min(10, parseInt(page, 10) || 1));
    const cacheKey = `latest:${tokenScopeTag(token)}:${publicOnly ? 'pub' : 'any'}:${langSlug}:p=${pageNum}`;

    const cached = getCached(searchCache, cacheKey, LATEST_TTL_MS);
    if (cached) return { ...cached, cached: true };

    const sinceDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const parts = [`created:>${sinceDate}`, 'stars:>15'];
    if (publicOnly) parts.push('is:public');
    if (langSlug) parts.push(`language:${langSlug}`);
    const q = parts.join(' ');

    const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=updated&order=desc&per_page=24&page=${pageNum}`;
    const res = await resilientFetch(url, {
        headers: getGithubHeaders({ Accept: 'application/vnd.github+json' }, token),
    });
    if (!res.ok) throw handleGithubApiError(res, '获取最新项目失败');

    const data = await res.json();
    const items = Array.isArray(data.items) ? data.items : [];
    const totalCount = Math.min(data.total_count || 0, 240);
    const repos = items.map((item) => mapSearchRepo(item));

    const result = {
        repos,
        language: langSlug,
        page: pageNum,
        totalCount,
        hasMore: pageNum < 10 && pageNum * 24 < totalCount && items.length >= 12,
        source: 'latest',
    };
    if (repos.length > 0) setCached(searchCache, cacheKey, result);
    return { ...result, cached: false };
}

export async function searchRepos({ q = '', topic = '', page = 1, token = '', publicOnly = false } = {}) {
    const cleanQ = String(q || '').trim().slice(0, 120);
    const cleanTopic = String(topic || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    const pageNum = Math.max(1, Math.min(10, parseInt(page, 10) || 1));

    const queryParts = [];
    if (cleanQ) queryParts.push(cleanQ);
    if (cleanTopic) queryParts.push(`topic:${cleanTopic}`);
    if (queryParts.length === 0) {
        return fetchTrending({ since: 'daily', page: pageNum, token, publicOnly });
    }
    if (publicOnly) queryParts.push('is:public');

    const finalQuery = queryParts.join(' ');
    const cacheKey = `search:${tokenScopeTag(token)}:${publicOnly ? 'pub' : 'any'}:${finalQuery}|p=${pageNum}`;
    const cached = getCached(searchCache, cacheKey, SEARCH_TTL_MS);
    if (cached) return { ...cached, cached: true };

    const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(finalQuery)}&sort=stars&order=desc&per_page=24&page=${pageNum}`;
    const res = await resilientFetch(url, {
        headers: getGithubHeaders({ Accept: 'application/vnd.github+json' }, token),
    });

    if (!res.ok) throw handleGithubApiError(res, 'GitHub 搜索失败');

    const data = await res.json();
    const items = Array.isArray(data.items) ? data.items : [];
    const repos = items.map((item) => mapSearchRepo(item));
    const totalCount = Math.min(data.total_count || 0, 240);

    const result = {
        repos,
        q: cleanQ,
        topic: cleanTopic,
        page: pageNum,
        totalCount,
        hasMore: pageNum < 10 && pageNum * 24 < totalCount && repos.length >= 12,
        source: 'search',
    };
    setCached(searchCache, cacheKey, result);
    return { ...result, cached: false };
}

export async function fetchRepoMeta(owner, repo, token = '', { publicOnly = false } = {}) {
    if (!validateRepoSegment(owner) || !validateRepoSegment(repo)) {
        const err = new Error('无效的仓库名称，请输入 owner/repo 或完整 GitHub 链接');
        err.statusCode = 400;
        throw err;
    }

    const cacheKey = `${tokenScopeTag(token)}:${publicOnly ? 'pub' : 'any'}:${owner}/${repo}`.toLowerCase();
    const cached = getCached(repoMetaCache, cacheKey, META_TTL_MS);
    if (cached) return { ...cached, cached: true };

    const res = await resilientFetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, {
        headers: getGithubHeaders({ Accept: 'application/vnd.github+json' }, token),
    });
    if (res.status === 404) {
        const err = new Error('未找到该 GitHub 仓库，请检查链接或名称是否正确');
        err.statusCode = 404;
        throw err;
    }
    if (!res.ok) throw handleGithubApiError(res, '获取仓库信息失败');

    const data = await res.json();
    if (publicOnly && data.private === true) {
        const err = new Error('仓库不存在或为私有仓库');
        err.statusCode = 404;
        throw err;
    }
    const mapped = {
        ...mapSearchRepo(data),
        defaultBranch: data.default_branch || 'main',
        license: data.license?.spdx_id || '',
        homepage: data.homepage || '',
        updatedAt: data.pushed_at || data.updated_at || '',
    };

    const result = { repo: mapped };
    setCached(repoMetaCache, cacheKey, result);
    return { ...result, cached: false };
}

export async function fetchRepoTreeOrFile(owner, repo, targetPath = '', ref = '', token = '') {
    if (!validateRepoSegment(owner) || !validateRepoSegment(repo)) {
        const err = new Error('无效的仓库参数');
        err.statusCode = 400;
        throw err;
    }

    const rawPath = String(targetPath || '').trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    if (rawPath && (rawPath.includes('..') || /[\x00-\x1f]/.test(rawPath))) {
        const err = new Error('无效的文件路径');
        err.statusCode = 400;
        throw err;
    }
    const cleanRef = String(ref || '').trim().slice(0, 80);

    const cacheKey = `${tokenScopeTag(token)}:${owner}/${repo}|${cleanRef}|${rawPath}`.toLowerCase();
    const cached = getCached(treeCache, cacheKey, TREE_TTL_MS);
    if (cached) return { ...cached, cached: true };

    const encodedPath = rawPath ? '/' + rawPath.split('/').filter(Boolean).map(encodeURIComponent).join('/') : '';
    const refQuery = cleanRef ? `?ref=${encodeURIComponent(cleanRef)}` : '';
    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents${encodedPath}${refQuery}`;

    const res = await resilientFetch(apiUrl, {
        headers: getGithubHeaders({ Accept: 'application/vnd.github+json' }, token),
    });
    if (res.status === 404) {
        const err = new Error('未找到该目录或文件');
        err.statusCode = 404;
        throw err;
    }
    if (!res.ok) throw handleGithubApiError(res, '读取源码失败');

    const data = await res.json();
    let result;

    if (Array.isArray(data)) {
        const entries = data
            .map((item) => ({
                name: item.name,
                path: item.path,
                type: item.type === 'dir' ? 'dir' : 'file',
                size: item.size || 0,
                htmlUrl: item.html_url || '',
            }))
            .sort((a, b) => {
                if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
                return a.name.localeCompare(b.name);
            });
        result = { type: 'dir', owner, repo, path: rawPath, entries };
    } else if (data && data.type === 'file') {
        const size = data.size || 0;
        const isBinary = BINARY_EXT_RE.test(data.name || '');
        const tooLarge = size > 200 * 1024;
        let content = '';

        if (!isBinary && !tooLarge) {
            if (data.content && data.encoding === 'base64') {
                content = Buffer.from(data.content, 'base64').toString('utf8');
            } else if (data.download_url) {
                const rawRes = await resilientFetch(data.download_url, {
                    headers: { 'User-Agent': UA },
                }, { retries: 1, timeoutMs: 12000 });
                if (rawRes.ok) content = await rawRes.text();
            }
            if (content.length > 80000) {
                content = `${content.slice(0, 80000)}\n\n...（文件较长，已截断前 80,000 字符，可点「去 GitHub」看全文）`;
            }
        }

        result = {
            type: 'file',
            owner,
            repo,
            path: data.path || rawPath,
            name: data.name || rawPath.split('/').pop(),
            size,
            binary: isBinary,
            tooLarge,
            htmlUrl: data.html_url || `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/blob/HEAD/${rawPath}`,
            downloadUrl: data.download_url || '',
            content,
        };
    } else {
        result = { type: 'dir', owner, repo, path: rawPath, entries: [] };
    }

    setCached(treeCache, cacheKey, result);
    return { ...result, cached: false };
}

/* ========= GitHub 账号登录、同步与双向 Star ========= */
export async function fetchGithubUser({ token = '', username = '' } = {}) {
    const cleanToken = String(token || '').trim();
    const cleanUser = String(username || '').trim().replace(/^@/, '');

    if (!cleanToken && !cleanUser) {
        const err = new Error('请输入 GitHub 授权码或用户名');
        err.statusCode = 400;
        throw err;
    }
    if (!cleanToken && !validateRepoSegment(cleanUser)) {
        const err = new Error('无效的 GitHub 用户名');
        err.statusCode = 400;
        throw err;
    }

    const url = cleanToken
        ? 'https://api.github.com/user'
        : `https://api.github.com/users/${encodeURIComponent(cleanUser)}`;
    const res = await resilientFetch(url, {
        headers: getGithubHeaders({ Accept: 'application/vnd.github+json' }, cleanToken),
    });

    if (res.status === 401) {
        const err = new Error('GitHub 授权码（Token）无效或已过期，请重新生成');
        err.statusCode = 401;
        throw err;
    }
    if (res.status === 404) {
        const err = new Error('未找到该 GitHub 用户名，请检查拼写');
        err.statusCode = 404;
        throw err;
    }
    if (!res.ok) throw handleGithubApiError(res, '验证 GitHub 账号失败');

    const d = await res.json();
    return {
        mode: cleanToken ? 'token' : 'username',
        login: d.login,
        name: d.name || d.login,
        avatar: d.avatar_url || `https://github.com/${d.login}.png?size=96`,
        bio: d.bio || '',
        publicRepos: d.public_repos || 0,
        ownedPrivateRepos: d.total_private_repos || 0,
        followers: d.followers || 0,
        following: d.following || 0,
        htmlUrl: d.html_url || `https://github.com/${d.login}`,
        scopes: res.headers.get('x-oauth-scopes') || '',
        rateLimitRemaining: res.headers.get('x-ratelimit-remaining') || '',
        rateLimitLimit: res.headers.get('x-ratelimit-limit') || '',
    };
}

export async function fetchUserStarred({ token = '', username = '', page = 1, refresh = false } = {}) {
    const cleanToken = String(token || '').trim();
    const cleanUser = String(username || '').trim().replace(/^@/, '');
    const pageNum = Math.max(1, Math.min(20, parseInt(page, 10) || 1));

    if (!cleanToken && !validateRepoSegment(cleanUser)) {
        const err = new Error('请先连接 GitHub 账号');
        err.statusCode = 400;
        err.code = 'NO_GITHUB_ACCOUNT';
        throw err;
    }

    const cacheKey = `starred:${tokenScopeTag(cleanToken)}:${cleanUser.toLowerCase()}:p=${pageNum}`;
    if (!refresh) {
        const cached = getCached(userSyncCache, cacheKey, USER_SYNC_TTL_MS);
        if (cached) return { ...cached, cached: true };
    }

    const url = cleanToken
        ? `https://api.github.com/user/starred?per_page=24&page=${pageNum}&sort=created&direction=desc`
        : `https://api.github.com/users/${encodeURIComponent(cleanUser)}/starred?per_page=24&page=${pageNum}&sort=created&direction=desc`;

    const res = await resilientFetch(url, {
        headers: getGithubHeaders({ Accept: 'application/vnd.github+json' }, cleanToken),
    });
    if (!res.ok) throw handleGithubApiError(res, '同步 GitHub Stars 失败');

    const data = await res.json();
    const items = Array.isArray(data) ? data : [];
    const repos = items.map((item) => mapSearchRepo(item, '已 Star'));
    const result = {
        repos,
        page: pageNum,
        hasMore: hasNextLink(res.headers.get('link')) && repos.length > 0,
        source: 'github-starred',
    };
    setCached(userSyncCache, cacheKey, result);
    return { ...result, cached: false };
}

export async function fetchUserRepos({ token = '', username = '', page = 1, refresh = false } = {}) {
    const cleanToken = String(token || '').trim();
    const cleanUser = String(username || '').trim().replace(/^@/, '');
    const pageNum = Math.max(1, Math.min(20, parseInt(page, 10) || 1));

    if (!cleanToken && !validateRepoSegment(cleanUser)) {
        const err = new Error('请先连接 GitHub 账号');
        err.statusCode = 400;
        err.code = 'NO_GITHUB_ACCOUNT';
        throw err;
    }

    const cacheKey = `repos:${tokenScopeTag(cleanToken)}:${cleanUser.toLowerCase()}:p=${pageNum}`;
    if (!refresh) {
        const cached = getCached(userSyncCache, cacheKey, USER_SYNC_TTL_MS);
        if (cached) return { ...cached, cached: true };
    }

    const url = cleanToken
        ? `https://api.github.com/user/repos?sort=updated&direction=desc&per_page=24&page=${pageNum}&affiliation=owner,collaborator`
        : `https://api.github.com/users/${encodeURIComponent(cleanUser)}/repos?sort=updated&direction=desc&per_page=24&page=${pageNum}&type=owner`;

    const res = await resilientFetch(url, {
        headers: getGithubHeaders({ Accept: 'application/vnd.github+json' }, cleanToken),
    });
    if (!res.ok) throw handleGithubApiError(res, '同步 GitHub 仓库失败');

    const data = await res.json();
    const items = Array.isArray(data) ? data : [];
    const repos = items.map((item) => mapSearchRepo(item, item.private ? '🔒 私有' : '我的仓库'));
    const result = {
        repos,
        page: pageNum,
        hasMore: hasNextLink(res.headers.get('link')) && repos.length > 0,
        source: 'github-repos',
    };
    setCached(userSyncCache, cacheKey, result);
    return { ...result, cached: false };
}

export async function fetchFollowingFeed({ token = '', username = '', page = 1, refresh = false } = {}) {
    const cleanToken = String(token || '').trim();
    const cleanUser = String(username || '').trim().replace(/^@/, '');
    const pageNum = Math.max(1, Math.min(10, parseInt(page, 10) || 1));

    if (!cleanToken && !validateRepoSegment(cleanUser)) {
        const err = new Error('请先连接 GitHub 账号');
        err.statusCode = 400;
        err.code = 'NO_GITHUB_ACCOUNT';
        throw err;
    }

    const cacheKey = `following:${tokenScopeTag(cleanToken)}:${cleanUser.toLowerCase()}:p=${pageNum}`;
    if (!refresh) {
        const cached = getCached(userSyncCache, cacheKey, USER_SYNC_TTL_MS);
        if (cached) return { ...cached, cached: true };
    }

    const fUrl = cleanToken
        ? 'https://api.github.com/user/following?per_page=15'
        : `https://api.github.com/users/${encodeURIComponent(cleanUser)}/following?per_page=15`;
    const fRes = await resilientFetch(fUrl, {
        headers: getGithubHeaders({ Accept: 'application/vnd.github+json' }, cleanToken),
    });
    if (!fRes.ok) throw handleGithubApiError(fRes, '获取关注列表失败');

    const fList = await fRes.json();
    const logins = (Array.isArray(fList) ? fList : []).map((u) => u?.login).filter(Boolean);
    if (logins.length === 0) {
        return { repos: [], followingCount: 0, page: pageNum, hasMore: false, source: 'github-following', cached: false };
    }

    const q = logins.map((u) => `user:${u}`).join(' ');
    const sUrl = `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=updated&order=desc&per_page=24&page=${pageNum}`;
    const sRes = await resilientFetch(sUrl, {
        headers: getGithubHeaders({ Accept: 'application/vnd.github+json' }, cleanToken),
    });
    if (!sRes.ok) throw handleGithubApiError(sRes, '获取关注者动态失败');

    const sData = await sRes.json();
    const items = Array.isArray(sData.items) ? sData.items : [];
    const repos = items.map((item) => mapSearchRepo(item));

    const result = {
        repos,
        followingCount: logins.length,
        page: pageNum,
        hasMore: pageNum < 10 && repos.length >= 12,
        source: 'github-following',
    };
    setCached(userSyncCache, cacheKey, result);
    return { ...result, cached: false };
}

export async function checkGithubStar({ token, owner, repo }) {
    const cleanToken = String(token || '').trim();
    if (!cleanToken) {
        const err = new Error('请先在「我的」用 GitHub 授权登录，才能双向同步 Star');
        err.statusCode = 401;
        err.code = 'NO_GITHUB_TOKEN';
        throw err;
    }
    if (!validateRepoSegment(owner) || !validateRepoSegment(repo)) {
        const err = new Error('无效的仓库参数');
        err.statusCode = 400;
        throw err;
    }

    const res = await resilientFetch(`https://api.github.com/user/starred/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, {
        headers: getGithubHeaders({ Accept: 'application/vnd.github+json' }, cleanToken),
    }, { retries: 1, timeoutMs: 10000 });
    if (res.status === 204) return { starred: true };
    if (res.status === 404) return { starred: false };
    throw handleGithubApiError(res, '检查 Star 状态失败');
}

export async function setGithubStar({ token, owner, repo, starred }) {
    const cleanToken = String(token || '').trim();
    if (!cleanToken) {
        const err = new Error('请先在「我的」用 GitHub 授权登录，才能双向同步 Star');
        err.statusCode = 401;
        err.code = 'NO_GITHUB_TOKEN';
        throw err;
    }
    if (!validateRepoSegment(owner) || !validateRepoSegment(repo)) {
        const err = new Error('无效的仓库参数');
        err.statusCode = 400;
        throw err;
    }

    const method = starred ? 'PUT' : 'DELETE';
    const extra = starred ? { Accept: 'application/vnd.github+json', 'Content-Length': '0' } : { Accept: 'application/vnd.github+json' };
    const res = await resilientFetch(`https://api.github.com/user/starred/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, {
        method,
        headers: getGithubHeaders(extra, cleanToken),
    }, { retries: 1, timeoutMs: 10000 });

    if (res.status === 403) {
        const err = new Error('当前授权码缺少 public_repo 权限，请勾选 public_repo 后重新生成');
        err.statusCode = 403;
        throw err;
    }
    if (!res.ok && res.status !== 204 && res.status !== 304) {
        throw handleGithubApiError(res, starred ? '添加 Star 失败' : '取消 Star 失败');
    }

    // Clear user starred cache so next sync reflects immediately
    for (const key of userSyncCache.keys()) {
        if (key.startsWith(`starred:${tokenScopeTag(cleanToken)}:`)) {
            userSyncCache.delete(key);
        }
    }
    return { ok: true, starred: Boolean(starred) };
}

export async function startDeviceFlow(clientId) {
    const cleanId = String(clientId || '').trim();
    if (!cleanId) {
        const err = new Error('请先填入你的 GitHub OAuth App Client ID（或在「快捷授权」里直接 1 键生成授权码更简单）');
        err.statusCode = 400;
        throw err;
    }

    const res = await fetch('https://github.com/login/device/code', {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `client_id=${encodeURIComponent(cleanId)}&scope=${encodeURIComponent('public_repo read:user')}`,
        signal: AbortSignal.timeout(12000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.device_code) {
        const err = new Error(data.error_description || data.error || '无法发起 GitHub 设备授权，请检查 Client ID 是否正确并已开启 Device Flow');
        err.statusCode = 400;
        throw err;
    }
    return {
        deviceCode: data.device_code,
        userCode: data.user_code,
        verificationUri: data.verification_uri || 'https://github.com/login/device',
        expiresIn: data.expires_in || 900,
        interval: Math.max(5, data.interval || 5),
    };
}

export async function pollDeviceFlow(clientId, deviceCode) {
    const cleanId = String(clientId || '').trim();
    const cleanCode = String(deviceCode || '').trim();
    if (!cleanId || !cleanCode) {
        const err = new Error('缺少 Client ID 或设备码');
        err.statusCode = 400;
        throw err;
    }

    const res = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `client_id=${encodeURIComponent(cleanId)}&device_code=${encodeURIComponent(cleanCode)}&grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:device_code')}`,
        signal: AbortSignal.timeout(12000),
    });
    const data = await res.json().catch(() => ({}));

    if (data.access_token) {
        return { status: 'ok', accessToken: data.access_token };
    }
    if (data.error === 'authorization_pending' || data.error === 'slow_down') {
        return { status: data.error };
    }
    if (data.error === 'expired_token') {
        return { status: 'expired', error: '设备码已过期，请重新获取' };
    }
    if (data.error === 'access_denied') {
        return { status: 'denied', error: '你取消了 GitHub 授权' };
    }
    return { status: 'error', error: data.error_description || data.error || '授权轮询失败' };
}

/* ========= README & 展示图提取 ========= */
const BADGE_PATTERNS = [
    /shields\.io/i,
    /badgen\.net/i,
    /badge\.fury\.io/i,
    /badge/i,
    /codecov\.io/i,
    /coveralls\.io/i,
    /travis-ci/i,
    /circleci\.com/i,
    /github\.com\/.*\/workflows\//i,
    /github\.com\/.*\/actions\//i,
    /star-history\.com/i,
    /api\.star-history/i,
    /contrib\.rocks/i,
    /buymeacoffee\.com/i,
    /ko-fi\.com/i,
    /opencollective\.com/i,
    /patreon\.com/i,
    /discord\.com\/api/i,
    /discordapp\.com/i,
    /komarev\.com/i,
    /visitor-badge/i,
    /trendshift\.io/i,
    /producthunt\.com\/widgets/i,
    /api\.producthunt\.com/i,
    /hits\.seeyoufarm/i,
    /vercel\.com\/button/i,
    /netlify\.com\/img\/deploy/i,
    /deepwiki\.com\/badge/i,
    /img\.youtube\.com\/vi\/[^/]+\/default/i,
    /sponsor/i,
    /replit\.com\/badge/i,
    /gitpod\.io\/button/i,
    /colab\.research\.google\.com\/assets\/colab-badge/i,
    /huggingface\.co\/datasets\/huggingface\/badges/i,
    /codacy\.com/i,
    /sonarcloud\.io/i,
    /snyk\.io/i,
    /npmjs\.com\/package/i,
    /pypi\.org/i,
    /coveralls/i,
    /license/i,
];

function resolveImageUrl(rawUrl, owner, repo, branch) {
    if (!rawUrl) return null;
    let url = String(rawUrl).trim().replace(/^<|>$/g, '').split(/\s+/)[0];
    if (!url || url.startsWith('data:') || url.startsWith('#') || url.startsWith('mailto:')) return null;

    if (url.startsWith('//')) {
        url = `https:${url}`;
    } else if (/^https?:\/\//i.test(url)) {
        const blobMatch = url.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+)$/i);
        if (blobMatch) {
            url = `https://raw.githubusercontent.com/${blobMatch[1]}/${blobMatch[2]}/${blobMatch[3]}/${blobMatch[4]}`;
        } else {
            url = url.replace(/\?raw=true$/i, '');
            const rawMatch = url.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/raw\/([^/]+)\/(.+)$/i);
            if (rawMatch) {
                url = `https://raw.githubusercontent.com/${rawMatch[1]}/${rawMatch[2]}/${rawMatch[3]}/${rawMatch[4]}`;
            }
        }
    } else {
        const cleaned = url.replace(/^\.\//, '').replace(/^\//, '');
        url = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${branch}/${cleaned}`;
    }

    if (!/^https:\/\//i.test(url)) return null;
    const lowerPath = url.split('?')[0].toLowerCase();
    if (lowerPath.endsWith('.svg')) return null;
    if (BADGE_PATTERNS.some((re) => re.test(url))) return null;

    return url;
}

export function extractShowcaseImages(markdown, owner, repo, branch = 'main') {
    if (!markdown) return [];
    const seen = new Set();
    const candidates = [];

    const mdRe = /!\[([^\]]*)\]\(([^)\s]+(?:\s+"[^"]*")?)\)/g;
    let m;
    while ((m = mdRe.exec(markdown)) !== null) {
        const alt = (m[1] || '').toLowerCase();
        if (alt.includes('badge') || alt.includes('shield') || alt.includes('sponsor') || alt.includes('star history')) {
            continue;
        }
        const resolved = resolveImageUrl(m[2], owner, repo, branch);
        if (resolved && !seen.has(resolved)) {
            seen.add(resolved);
            candidates.push(resolved);
        }
    }

    const imgRe = /<img\s+[^>]*>/gi;
    while ((m = imgRe.exec(markdown)) !== null) {
        const tag = m[0];
        const widthMatch = tag.match(/\bwidth\s*=\s*["']?(\d+)(?:px)?["']?/i);
        const heightMatch = tag.match(/\bheight\s*=\s*["']?(\d+)(?:px)?["']?/i);
        if ((widthMatch && parseInt(widthMatch[1], 10) < 120) || (heightMatch && parseInt(heightMatch[1], 10) < 80)) {
            continue;
        }
        const srcMatch = tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
        if (!srcMatch) continue;
        const resolved = resolveImageUrl(srcMatch[1], owner, repo, branch);
        if (resolved && !seen.has(resolved)) {
            seen.add(resolved);
            candidates.push(resolved);
        }
    }

    candidates.sort((a, b) => {
        const score = (u) => {
            const lu = u.toLowerCase();
            let s = 0;
            if (/screenshot|demo|preview|banner|cover|showcase|hero|ui/.test(lu)) s += 3;
            if (/\.gif(\?|$)/.test(lu)) s += 2;
            if (/\.png|\.webp|\.jpg|\.jpeg/.test(lu)) s += 1;
            if (/logo|icon|avatar/.test(lu)) s -= 2;
            return s;
        };
        return score(b) - score(a);
    });

    return candidates.slice(0, 5);
}

export function cleanReadmeForAI(raw) {
    if (!raw) return '';
    return raw
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/data:image\/[a-zA-Z+.-]+;base64,[A-Za-z0-9+/=]+/g, '[image]')
        .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, '')
        .replace(/<img[^>]*shields\.io[^>]*>/gi, '')
        .replace(/<picture>[\s\S]*?<\/picture>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\r\n/g, '\n')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
        .slice(0, 12000);
}

export async function fetchRepoDetail(owner, repo, token = '') {
    if (!validateRepoSegment(owner) || !validateRepoSegment(repo)) {
        const err = new Error('无效的仓库名称');
        err.statusCode = 400;
        throw err;
    }

    const cacheKey = `${tokenScopeTag(token)}:${owner}/${repo}`.toLowerCase();
    const cached = getCached(repoDetailCache, cacheKey, DETAIL_TTL_MS);
    if (cached) return { ...cached, cached: true };

    let rawReadme = '';
    let branch = 'main';

    // Try fast raw path first (public repos)
    if (!token) {
        for (const candidateBranch of ['main', 'master']) {
            const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${candidateBranch}/README.md`;
            try {
                const res = await resilientFetch(rawUrl, {
                    headers: { 'User-Agent': UA },
                }, { retries: 1, timeoutMs: 10000 });
                if (res.ok) {
                    rawReadme = await res.text();
                    branch = candidateBranch;
                    break;
                }
            } catch {
                // Try next branch
            }
        }
    }

    if (!rawReadme) {
        try {
            const res = await resilientFetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/readme`, {
                headers: getGithubHeaders({ Accept: 'application/vnd.github.v3.raw' }, token),
            }, { retries: 1, timeoutMs: 10000 });
            if (res.ok) {
                const ct = res.headers.get('content-type') || '';
                if (ct.includes('application/json')) {
                    const data = await res.json();
                    if (data.content) {
                        rawReadme = Buffer.from(data.content, 'base64').toString('utf8');
                    }
                    if (data.download_url) {
                        const bm = data.download_url.match(/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/([^/]+)\//);
                        if (bm) branch = bm[1];
                    }
                } else {
                    rawReadme = await res.text();
                }
            }
        } catch (err) {
            console.warn(`[repo] API readme fallback failed for ${owner}/${repo}:`, err.message);
        }
    }

    const images = extractShowcaseImages(rawReadme, owner, repo, branch);
    const cleaned = cleanReadmeForAI(rawReadme);

    const result = {
        owner,
        repo,
        branch,
        images,
        readmeText: cleaned,
        readmePreview: cleaned.slice(0, 6000),
        readmeLength: rawReadme.length,
    };

    setCached(repoDetailCache, cacheKey, result);
    return { ...result, cached: false };
}
