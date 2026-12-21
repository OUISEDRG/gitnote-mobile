import { checkGithubStar, getGithubToken, setGithubStar } from '../lib/github.js';

export default async function handler(req, res) {
    const token = req.headers?.['x-github-token'] || req.headers?.['X-GitHub-Token'] || getGithubToken(req);

    try {
        if (req.method === 'GET') {
            const { owner = '', repo = '' } = req.query || {};
            const result = await checkGithubStar({ token, owner, repo });
            res.setHeader('Cache-Control', 'no-store');
            return res.status(200).json(result);
        }

        if (req.method === 'POST') {
            const { owner = '', repo = '', starred = true } = req.body || {};
            const result = await setGithubStar({ token, owner, repo, starred: Boolean(starred) });
            return res.status(200).json(result);
        }

        return res.status(405).json({ error: '不支持的请求方式' });
    } catch (err) {
        console.error('[api/github-star]', err.message);
        return res.status(err.statusCode || 500).json({
            code: err.code || 'GITHUB_STAR_ERROR',
            error: err.message || '同步 Star 失败',
        });
    }
}
