import { checkGithubStar, getUserGithubToken, setGithubStar } from '../lib/github.js';

export default async function handler(req, res) {
    if (req.method !== 'GET' && req.method !== 'POST') {
        return res.status(405).json({ error: '不支持的请求方式' });
    }

    const token = getUserGithubToken(req);
    if (!token) {
        return res.status(401).json({
            code: 'NO_GITHUB_TOKEN',
            error: '请先连接你的 GitHub 账号',
        });
    }

    try {
        if (req.method === 'GET') {
            const { owner = '', repo = '' } = req.query || {};
            const result = await checkGithubStar({ token, owner, repo });
            res.setHeader('Cache-Control', 'no-store');
            return res.status(200).json(result);
        }

        const { owner = '', repo = '', starred = true } = req.body || {};
        const result = await setGithubStar({ token, owner, repo, starred: Boolean(starred) });
        return res.status(200).json(result);
    } catch (err) {
        console.error('[api/github-star]', err.message);
        return res.status(err.statusCode || 500).json({
            code: err.code || 'GITHUB_STAR_ERROR',
            error: err.message || '同步 Star 失败',
        });
    }
}
