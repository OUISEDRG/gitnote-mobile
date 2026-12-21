import { fetchGithubUser, getGithubToken, pollDeviceFlow, startDeviceFlow } from '../lib/github.js';

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: '仅支持 POST 请求' });
    }

    const body = req.body || {};
    const action = body.action || 'verify';

    try {
        if (action === 'device-start') {
            const clientId = String(body.clientId || process.env.GITHUB_CLIENT_ID || '').trim();
            const flow = await startDeviceFlow(clientId);
            return res.status(200).json({ ok: true, ...flow });
        }

        if (action === 'device-poll') {
            const clientId = String(body.clientId || process.env.GITHUB_CLIENT_ID || '').trim();
            const deviceCode = String(body.deviceCode || '').trim();
            const poll = await pollDeviceFlow(clientId, deviceCode);
            if (poll.status === 'ok' && poll.accessToken) {
                const user = await fetchGithubUser({ token: poll.accessToken });
                return res.status(200).json({ ok: true, status: 'ok', token: poll.accessToken, user });
            }
            return res.status(200).json({ ok: false, ...poll });
        }

        // Default: verify token (via header) or public username
        const token = body.useUsernameOnly ? '' : (req.headers?.['x-github-token'] || req.headers?.['X-GitHub-Token'] || getGithubToken(req));
        const username = body.username || '';
        const user = await fetchGithubUser({
            token: body.username && !req.headers?.['x-github-token'] ? '' : token,
            username,
        });
        return res.status(200).json({ ok: true, user });
    } catch (err) {
        console.error('[api/github-auth]', action, err.message);
        return res.status(err.statusCode || 500).json({
            ok: false,
            code: err.code || 'GITHUB_AUTH_ERROR',
            error: err.message || 'GitHub 登录校验失败',
        });
    }
}
