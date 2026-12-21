import { fetchRepoDetail, getGithubToken, validateRepoSegment } from '../lib/github.js';
import { askAboutRepo, requireApiKey } from '../lib/gemini.js';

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

    const { owner = '', repo = '', description = '', language = '', question = '', history = [], model = 'auto', codeContext = null } = req.body || {};
    if (!validateRepoSegment(owner) || !validateRepoSegment(repo)) {
        return res.status(400).json({ error: '无效的仓库参数' });
    }

    try {
        const detail = await fetchRepoDetail(owner, repo, getGithubToken(req));
        const result = await askAboutRepo({
            apiKey,
            model,
            repoInfo: { author: owner, repo, fullName: `${owner}/${repo}`, description, language },
            readmeText: detail.readmeText,
            history,
            question,
            codeContext,
        });
        return res.status(200).json(result);
    } catch (err) {
        console.error('[api/ask]', err.code || '', err.message);
        return res.status(err.statusCode || 500).json({
            code: err.code || 'ASK_ERROR',
            error: err.message || 'AI 回复失败，请稍后重试',
        });
    }
}
