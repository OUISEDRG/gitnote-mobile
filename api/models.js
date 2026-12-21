import { listAvailableModels, requireApiKey } from '../lib/gemini.js';

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: '仅支持 POST 请求' });
    }

    let apiKey;
    try {
        apiKey = requireApiKey(req);
    } catch (err) {
        return res.status(err.statusCode || 400).json({ code: err.code || 'NO_API_KEY', error: err.message });
    }

    try {
        const forceRefresh = Boolean(req.body?.forceRefresh);
        const info = await listAvailableModels(apiKey, forceRefresh);
        return res.status(200).json({
            ok: true,
            recommendedModel: info.recommendedModel,
            models: info.models,
        });
    } catch (err) {
        console.error('[api/models]', err.code || '', err.message);
        return res.status(err.statusCode || 500).json({
            ok: false,
            code: err.code || 'MODELS_ERROR',
            error: err.message || '检测 Gemini 模型失败',
        });
    }
}
