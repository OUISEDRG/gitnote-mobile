import { getUserGithubToken, tokenScopeTag } from '../lib/github.js';
import { requireAiConfig, translateCardsBatch } from '../lib/ai.js';

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: '仅支持 POST 请求' });
    }

    let aiConfig;
    try {
        aiConfig = requireAiConfig(req);
    } catch (err) {
        return res.status(err.statusCode || 400).json({ code: err.code || 'NO_API_KEY', error: err.message });
    }

    const { repos = [], model = 'auto' } = req.body || {};
    if (!Array.isArray(repos) || repos.length === 0) {
        return res.status(400).json({ error: '缺少待翻译的卡片列表' });
    }

    try {
        const result = await translateCardsBatch({
            aiConfig,
            model,
            repos,
            tokenScope: tokenScopeTag(getUserGithubToken(req)),
        });
        return res.status(200).json(result);
    } catch (err) {
        console.error('[api/batch-titles]', aiConfig.provider, err.code || '', err.message);
        return res.status(err.statusCode || 500).json({
            code: err.code || 'BATCH_ERROR',
            error: err.message || '批量翻译失败',
        });
    }
}
