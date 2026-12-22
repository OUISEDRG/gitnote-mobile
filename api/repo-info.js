import { fetchRepoMeta, getAppGithubToken, getUserGithubToken, validateRepoSegment } from '../lib/github.js';

function parseGithubInput(raw) {
    const text = String(raw || '').trim();
    if (!text) return null;

    // Match full URL like https://github.com/owner/repo/...
    const urlMatch = text.match(/github\.com\/([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)/i);
    if (urlMatch) {
        return {
            owner: urlMatch[1],
            repo: urlMatch[2].replace(/\.git$/i, ''),
        };
    }

    // Match shorthand owner/repo
    const shortMatch = text.replace(/^\/+|\/+$/g, '').match(/^([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)$/);
    if (shortMatch) {
        return {
            owner: shortMatch[1],
            repo: shortMatch[2].replace(/\.git$/i, ''),
        };
    }

    return null;
}

export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: '仅支持 GET 请求' });
    }

    let { owner = '', repo = '', url = '' } = req.query || {};
    if (url && (!owner || !repo)) {
        const parsed = parseGithubInput(url);
        if (!parsed) {
            return res.status(400).json({ error: '无法识别该地址，请输入完整 GitHub 链接或 owner/repo' });
        }
        owner = parsed.owner;
        repo = parsed.repo;
    }

    if (!validateRepoSegment(owner) || !validateRepoSegment(repo)) {
        return res.status(400).json({ error: '无效的仓库参数' });
    }

    try {
        const userToken = getUserGithubToken(req);
        const token = userToken || getAppGithubToken();
        const result = await fetchRepoMeta(owner, repo, token, { publicOnly: !userToken });
        res.setHeader('Cache-Control', userToken ? 'private, no-store' : 's-maxage=900, stale-while-revalidate=1800');
        return res.status(200).json(result);
    } catch (err) {
        console.error('[api/repo-info]', err.message);
        return res.status(err.statusCode || 500).json({
            error: err.message || '获取仓库信息失败',
        });
    }
}
