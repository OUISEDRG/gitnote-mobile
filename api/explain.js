import { fetchRepoDetail, getUserGithubToken, tokenScopeTag, validateRepoSegment } from '../lib/github.js';
import { explainRepo, requireAiConfig } from '../lib/ai.js';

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

    const body = req.body || {};
    const { owner = '', repo = '', description = '', language = '', stars = '', starsToday = '', model = 'auto', forceRefresh = false } = body;

    if (!validateRepoSegment(owner) || !validateRepoSegment(repo)) {
        return res.status(400).json({ error: '无效的仓库参数' });
    }

    try {
        const userToken = getUserGithubToken(req);
        const detail = await fetchRepoDetail(owner, repo, userToken);
        const repoInfo = {
            author: owner,
            repo,
            fullName: `${owner}/${repo}`,
            description,
            language,
            stars,
            starsToday,
        };
        const { explanation, modelUsed, providerUsed, cached } = await explainRepo({
            aiConfig,
            model,
            repoInfo,
            readmeText: detail.readmeText,
            forceRefresh: Boolean(forceRefresh),
            tokenScope: tokenScopeTag(userToken),
        });

        return res.status(200).json({
            explanation,
            images: detail.images,
            readmePreview: detail.readmePreview,
            modelUsed,
            providerUsed: providerUsed || aiConfig.provider,
            cached,
        });
    } catch (err) {
        console.error('[api/explain]', aiConfig.provider, err.code || '', err.message);
        return res.status(err.statusCode || 500).json({
            code: err.code || 'EXPLAIN_ERROR',
            error: err.message || 'AI 解读失败，请稍后重试',
        });
    }
}
