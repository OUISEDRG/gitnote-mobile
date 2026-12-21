import { listAvailableModels, requireAiConfig } from '../lib/ai.js';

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

    try {
        const forceRefresh = Boolean(req.body?.forceRefresh);
        const testModel = typeof req.body?.model === 'string' ? req.body.model.trim() : '';
        const info = await listAvailableModels(aiConfig, { forceRefresh, testModel });
        return res.status(200).json({
            ok: true,
            provider: aiConfig.provider,
            recommendedModel: info.recommendedModel,
            models: info.models,
            verifiedByPing: Boolean(info.verifiedByPing),
        });
    } catch (err) {
        console.error('[api/models]', aiConfig.provider, err.code || '', err.message);
        return res.status(err.statusCode || 500).json({
            ok: false,
            code: err.code || 'MODELS_ERROR',
            error: err.message || '检测模型列表失败',
        });
    }
}
