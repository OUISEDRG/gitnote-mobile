import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
    getUserGithubToken,
    tokenScopeTag,
    validateRepoSegment,
} from '../lib/github.js';
import {
    assertSafeUrl,
    buildCardCacheKey,
    buildExplainCacheKey,
    isPrivateOrSpecialIp,
    validateBaseUrl,
} from '../lib/ai.js';
import githubStarHandler from '../api/github-star.js';
import githubSyncHandler from '../api/github-sync.js';
import githubAuthHandler from '../api/github-auth.js';
import trendingHandler from '../api/trending.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

function createMockRes() {
    const res = {
        statusCode: 200,
        headers: {},
        body: null,
        setHeader(k, v) {
            this.headers[k.toLowerCase()] = v;
            return this;
        },
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.body = payload;
            return this;
        },
    };
    return res;
}

async function withEnv(overrides, fn) {
    const saved = {};
    for (const key of Object.keys(overrides)) {
        saved[key] = Object.prototype.hasOwnProperty.call(process.env, key) ? process.env[key] : undefined;
        if (overrides[key] === undefined) {
            delete process.env[key];
        } else {
            process.env[key] = overrides[key];
        }
    }
    try {
        return await fn();
    } finally {
        for (const key of Object.keys(overrides)) {
            if (saved[key] === undefined) {
                delete process.env[key];
            } else {
                process.env[key] = saved[key];
            }
        }
    }
}

test('1. getUserGithubToken 仅读取 x-github-token 请求头，完全忽略环境变量', async () => {
    await withEnv({ GITHUB_TOKEN: 'ghp_server_secret', GH_TOKEN: 'ghp_server_secret_2' }, () => {
        assert.equal(getUserGithubToken({ headers: {} }), '');
        assert.equal(getUserGithubToken({}), '');
        assert.equal(getUserGithubToken({ headers: { 'x-github-token': '  ghp_user_1  ' } }), 'ghp_user_1');
        assert.equal(getUserGithubToken({ headers: { 'X-GitHub-Token': 'ghp_user_2' } }), 'ghp_user_2');
        assert.equal(tokenScopeTag(''), 'anon');
        assert.notEqual(tokenScopeTag('ghp_user_1'), tokenScopeTag('ghp_user_2'));
    });
});

test('2. api/github-star.js 在未传 x-github-token 时 GET 与 POST 均返回 401，不借用 env GITHUB_TOKEN', async () => {
    await withEnv({ GITHUB_TOKEN: 'ghp_server_secret', GH_TOKEN: 'ghp_server_secret_2' }, async () => {
        const resGet = createMockRes();
        await githubStarHandler(
            { method: 'GET', headers: {}, query: { owner: 'octocat', repo: 'hello-world' } },
            resGet
        );
        assert.equal(resGet.statusCode, 401);
        assert.equal(resGet.body?.code, 'NO_GITHUB_TOKEN');

        const resPost = createMockRes();
        await githubStarHandler(
            { method: 'POST', headers: {}, body: { owner: 'octocat', repo: 'hello-world', starred: true } },
            resPost
        );
        assert.equal(resPost.statusCode, 401);
        assert.equal(resPost.body?.code, 'NO_GITHUB_TOKEN');
    });
});

test('3. api/github-sync.js 在未传 x-github-token 且未传 username 时返回 400，不借用 env GITHUB_TOKEN', async () => {
    await withEnv({ GITHUB_TOKEN: 'ghp_server_secret', GH_TOKEN: 'ghp_server_secret_2' }, async () => {
        const res = createMockRes();
        await githubSyncHandler(
            { method: 'GET', headers: {}, query: { type: 'starred' } },
            res
        );
        assert.equal(res.statusCode, 400);
        assert.equal(res.body?.code, 'NO_GITHUB_ACCOUNT');
    });
});

test('4. api/github-auth.js 在无 username 且无 x-github-token 时返回 400，不借用 env GITHUB_TOKEN', async () => {
    await withEnv({ GITHUB_TOKEN: 'ghp_server_secret', GH_TOKEN: 'ghp_server_secret_2' }, async () => {
        const res = createMockRes();
        await githubAuthHandler(
            { method: 'POST', headers: {}, body: { action: 'verify' } },
            res
        );
        assert.equal(res.statusCode, 400);
        assert.equal(res.body?.ok, false);
    });
});

test('5. validateRepoSegment 拦截路径穿越段，且 api/trending.js 启用 publicOnly 隔离', async () => {
    for (const invalid of ['.', '..', '', 'a/b', 'a\\b', '../secret', null, undefined]) {
        assert.equal(validateRepoSegment(invalid), false, `should reject ${String(invalid)}`);
    }
    for (const valid of ['owner', 'my-repo_1.0', 'A.B']) {
        assert.equal(validateRepoSegment(valid), true, `should accept ${valid}`);
    }

    const res405 = createMockRes();
    await trendingHandler({ method: 'POST', headers: {}, query: {} }, res405);
    assert.equal(res405.statusCode, 405);

    const trendingSrc = await fs.readFile(path.join(projectRoot, 'api', 'trending.js'), 'utf8');
    assert.match(trendingSrc, /getUserGithubToken/);
    assert.match(trendingSrc, /publicOnly/);
});

test('6. SSRF 防护：isPrivateOrSpecialIp / validateBaseUrl / assertSafeUrl 与 Vercel loopback 策略', async () => {
    const privateIps = [
        '127.0.0.1',
        '10.0.0.1',
        '172.16.0.1',
        '192.168.1.1',
        '169.254.169.254',
        '100.64.0.1',
        '0.0.0.0',
        '::1',
        '[::1]',
        'fc00::1',
        'fe80::1',
        '::ffff:127.0.0.1',
        '::ffff:7f00:1',
    ];
    for (const ip of privateIps) {
        assert.equal(isPrivateOrSpecialIp(ip), true, `expected private/special: ${ip}`);
    }
    for (const publicIp of ['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111']) {
        assert.equal(isPrivateOrSpecialIp(publicIp), false, `expected public: ${publicIp}`);
    }

    const alwaysBlockedUrls = [
        'http://10.0.0.1/v1',
        'http://172.16.0.1/v1',
        'http://192.168.1.1/v1',
        'http://169.254.169.254/latest/meta-data/',
        'http://100.64.0.1/v1',
        'http://0.0.0.0/v1',
        'http://[fc00::1]/v1',
        'http://[fe80::1]/v1',
        'http://[::ffff:127.0.0.1]/v1',
        'http://[::ffff:7f00:1]/v1',
        'http://user:pass@api.openai.com/v1',
        'http://metadata.google.internal/',
        'http://foo.internal/',
        'ftp://api.openai.com/v1',
    ];

    for (const badUrl of alwaysBlockedUrls) {
        assert.throws(
            () => validateBaseUrl(badUrl),
            (err) => err?.statusCode === 400 && err?.code === 'INVALID_BASE_URL',
            `validateBaseUrl should block ${badUrl}`
        );
        await assert.rejects(
            () => assertSafeUrl(badUrl),
            (err) => err?.statusCode === 400 && err?.code === 'INVALID_BASE_URL',
            `assertSafeUrl should block ${badUrl}`
        );
    }

    // Vercel 环境下禁止 loopback
    await withEnv({ VERCEL: '1' }, async () => {
        for (const localUrl of ['http://localhost:11434/v1', 'http://127.0.0.1:11434/v1', 'http://[::1]:11434/v1']) {
            assert.throws(
                () => validateBaseUrl(localUrl),
                (err) => err?.statusCode === 400 && err?.code === 'INVALID_BASE_URL',
                `Vercel should block ${localUrl}`
            );
            await assert.rejects(
                () => assertSafeUrl(localUrl),
                (err) => err?.statusCode === 400 && err?.code === 'INVALID_BASE_URL',
                `Vercel assertSafeUrl should block ${localUrl}`
            );
        }
    });

    // 非 Vercel 本地开发环境放行 loopback
    await withEnv({ VERCEL: undefined }, async () => {
        assert.equal(validateBaseUrl('http://localhost:11434/v1'), 'http://localhost:11434/v1');
        await assert.doesNotReject(() => assertSafeUrl('http://localhost:11434/v1'));
    });
});

test('7. AI 多租户缓存 Key 隔离：buildExplainCacheKey 与 buildCardCacheKey', () => {
    const baseExplain = {
        tokenScope: 'scope_a',
        baseUrl: 'https://api.openai.com/v1',
        fullName: 'Owner/Repo',
        provider: 'openai',
        model: 'gpt-4o-mini',
        description: 'desc A',
        readmeText: 'readme A',
    };
    assert.equal(buildExplainCacheKey(baseExplain), buildExplainCacheKey({ ...baseExplain }));
    assert.notEqual(buildExplainCacheKey(baseExplain), buildExplainCacheKey({ ...baseExplain, tokenScope: 'scope_b' }));
    assert.notEqual(buildExplainCacheKey(baseExplain), buildExplainCacheKey({ ...baseExplain, baseUrl: 'https://api.deepseek.com/v1' }));
    assert.notEqual(buildExplainCacheKey(baseExplain), buildExplainCacheKey({ ...baseExplain, description: 'desc B' }));
    assert.notEqual(buildExplainCacheKey(baseExplain), buildExplainCacheKey({ ...baseExplain, readmeText: 'readme B' }));

    const baseCard = {
        tokenScope: 'scope_a',
        baseUrl: 'https://api.openai.com/v1',
        provider: 'openai',
        model: 'gpt-4o-mini',
        fullName: 'Owner/Repo',
        description: 'desc A',
    };
    assert.equal(buildCardCacheKey(baseCard), buildCardCacheKey({ ...baseCard }));
    assert.notEqual(buildCardCacheKey(baseCard), buildCardCacheKey({ ...baseCard, tokenScope: 'scope_b' }));
    assert.notEqual(buildCardCacheKey(baseCard), buildCardCacheKey({ ...baseCard, baseUrl: 'https://api.deepseek.com/v1' }));
    assert.notEqual(buildCardCacheKey(baseCard), buildCardCacheKey({ ...baseCard, description: 'desc B' }));
});
