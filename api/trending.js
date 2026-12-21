import { fetchLatestRepos, fetchTrending, getGithubToken, searchRepos } from '../lib/github.js';

export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: '仅支持 GET 请求' });
    }
    const { since = 'daily', language = '', q = '', topic = '', mode = '', page = '1' } = req.query || {};
    const token = getGithubToken(req);

    try {
        let result;
        if ((q && q.trim()) || (topic && topic.trim())) {
            result = await searchRepos({ q, topic, page, token });
        } else if (mode === 'latest') {
            result = await fetchLatestRepos({ language, page, token });
        } else {
            result = await fetchTrending({ since, language, page, token });
        }
        res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=1200');
        return res.status(200).json(result);
    } catch (err) {
        console.error('[api/trending]', err.message);
        return res.status(err.statusCode || 500).json({
            error: err.message || '获取 GitHub 项目失败，请稍后重试',
        });
    }
}
