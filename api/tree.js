import { fetchRepoTreeOrFile, getUserGithubToken, validateRepoSegment } from '../lib/github.js';

export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: '仅支持 GET 请求' });
    }

    const { owner = '', repo = '', path = '', ref = '' } = req.query || {};
    if (!validateRepoSegment(owner) || !validateRepoSegment(repo)) {
        return res.status(400).json({ error: '无效的仓库参数' });
    }

    try {
        const token = getUserGithubToken(req);
        const result = await fetchRepoTreeOrFile(owner, repo, path, ref, token);
        res.setHeader('Cache-Control', token ? 'private, no-store' : 's-maxage=600, stale-while-revalidate=1200');
        return res.status(200).json(result);
    } catch (err) {
        console.error('[api/tree]', err.message);
        return res.status(err.statusCode || 500).json({
            error: err.message || '读取源码目录失败',
        });
    }
}
