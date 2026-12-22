import {
    fetchFollowingFeed,
    fetchUserRepos,
    fetchUserStarred,
    getUserGithubToken,
} from '../lib/github.js';

export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: '仅支持 GET 请求' });
    }

    const { type = 'starred', username = '', page = '1', refresh = '' } = req.query || {};
    const token = getUserGithubToken(req);
    const shouldRefresh = refresh === '1' || refresh === 'true';

    if (!token && !String(username || '').trim()) {
        return res.status(400).json({
            code: 'NO_GITHUB_ACCOUNT',
            error: '请先在「我的」连接你的 GitHub 账号',
        });
    }

    try {
        let result;
        if (type === 'repos') {
            result = await fetchUserRepos({ token, username, page, refresh: shouldRefresh });
        } else if (type === 'following') {
            result = await fetchFollowingFeed({ token, username, page, refresh: shouldRefresh });
        } else {
            result = await fetchUserStarred({ token, username, page, refresh: shouldRefresh });
        }
        res.setHeader('Cache-Control', 'no-store');
        return res.status(200).json(result);
    } catch (err) {
        console.error('[api/github-sync]', type, err.message);
        return res.status(err.statusCode || 500).json({
            code: err.code || 'GITHUB_SYNC_ERROR',
            error: err.message || '同步 GitHub 数据失败',
        });
    }
}
