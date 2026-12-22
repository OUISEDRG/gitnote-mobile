import { fetchLatestRepos, fetchTrending, getAppGithubToken, getUserGithubToken, searchRepos } from '../lib/github.js';

export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: '仅支持 GET 请求' });
    }
    const { since = 'daily', language = '', q = '', topic = '', mode = '', page = '1' } = req.query || {};
    const userToken = getUserGithubToken(req);
    const token = userToken || getAppGithubToken();
    const publicOnly = !userToken;

    try {
        let result;
        if ((q && q.trim()) || (topic && topic.trim())) {
            result = await searchRepos({ q, topic, page, token, publicOnly });
        } else if (mode === 'latest') {
            result = await fetchLatestRepos({ language, page, token, publicOnly });
        } else {
            result = await fetchTrending({ since, language, page, token, publicOnly });
        }
        res.setHeader('Cache-Control', userToken ? 'private, no-store' : 's-maxage=600, stale-while-revalidate=1200');
        return res.status(200).json(result);
    } catch (err) {
        console.error('[api/trending]', err.message);
        return res.status(err.statusCode || 500).json({
            error: err.message || '获取 GitHub 项目失败，请稍后重试',
        });
    }
}
