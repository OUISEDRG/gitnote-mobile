import { fetchRepoDetail, getUserGithubToken, validateRepoSegment } from '../lib/github.js';

export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: '仅支持 GET 请求' });
    }
    const { owner = '', repo = '' } = req.query || {};
    if (!validateRepoSegment(owner) || !validateRepoSegment(repo)) {
        return res.status(400).json({ error: '无效的仓库参数' });
    }

    try {
        const token = getUserGithubToken(req);
        const detail = await fetchRepoDetail(owner, repo, token);
        res.setHeader('Cache-Control', token ? 'private, no-store' : 's-maxage=1800, stale-while-revalidate=3600');
        return res.status(200).json({
            owner: detail.owner,
            repo: detail.repo,
            branch: detail.branch,
            images: detail.images,
            readmePreview: detail.readmePreview,
            readmeLength: detail.readmeLength,
            cached: detail.cached,
        });
    } catch (err) {
        console.error('[api/repo]', err.message);
        return res.status(err.statusCode || 500).json({
            error: err.message || '获取仓库详情失败',
        });
    }
}
