import dns from 'node:dns';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

// Avoid IPv6 hangs / resets behind Windows proxy / FlClash TUN
dns.setDefaultResultOrder('ipv4first');

import trendingHandler from './api/trending.js';
import repoHandler from './api/repo.js';
import repoInfoHandler from './api/repo-info.js';
import treeHandler from './api/tree.js';
import explainHandler from './api/explain.js';
import batchTitlesHandler from './api/batch-titles.js';
import askHandler from './api/ask.js';
import modelsHandler from './api/models.js';
import githubAuthHandler from './api/github-auth.js';
import githubSyncHandler from './api/github-sync.js';
import githubStarHandler from './api/github-star.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');

// Minimal .env loader (never overwrites existing environment variables)
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eq = trimmed.indexOf('=');
        if (eq <= 0) continue;
        const k = trimmed.slice(0, eq).trim();
        const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
        if (!(k in process.env)) process.env[k] = v;
    }
}

const PORT = parseInt(process.env.PORT || '3000', 10);

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.webmanifest': 'application/manifest+json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.ico': 'image/x-icon',
};

const API_ROUTES = {
    '/api/trending': trendingHandler,
    '/api/repo': repoHandler,
    '/api/repo-info': repoInfoHandler,
    '/api/tree': treeHandler,
    '/api/explain': explainHandler,
    '/api/batch-titles': batchTitlesHandler,
    '/api/ask': askHandler,
    '/api/models': modelsHandler,
    '/api/github-auth': githubAuthHandler,
    '/api/github-sync': githubSyncHandler,
    '/api/github-star': githubStarHandler,
};

function getNetworkUrls(port) {
    const lanUrls = [];
    const tailscaleUrls = [];
    const ifaces = os.networkInterfaces();
    for (const [name, addrs] of Object.entries(ifaces)) {
        if (!Array.isArray(addrs)) continue;
        for (const addr of addrs) {
            if (addr.family !== 'IPv4' || addr.internal) continue;
            const ip = addr.address;
            if (ip.startsWith('169.254.') || ip.startsWith('198.18.')) continue;
            const isTailscale = /tailscale/i.test(name) || /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ip);
            if (isTailscale) {
                tailscaleUrls.push({ name, url: `http://${ip}:${port}` });
            } else {
                lanUrls.push({ name, url: `http://${ip}:${port}` });
            }
        }
    }
    return {
        localUrl: `http://localhost:${port}`,
        lanUrls,
        tailscaleUrls,
    };
}

function readJsonBody(req, maxBytes = 1024 * 1024) {
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        req.on('data', (chunk) => {
            size += chunk.length;
            if (size > maxBytes) {
                reject(Object.assign(new Error('请求体过大'), { statusCode: 413 }));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => {
            if (chunks.length === 0) return resolve({});
            const raw = Buffer.concat(chunks).toString('utf8');
            try {
                resolve(JSON.parse(raw));
            } catch {
                reject(Object.assign(new Error('JSON 格式错误'), { statusCode: 400 }));
            }
        });
        req.on('error', reject);
    });
}

function enhanceResponse(res) {
    res.status = (code) => {
        res.statusCode = code;
        return res;
    };
    res.json = (obj) => {
        if (!res.headersSent) {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
        }
        res.end(JSON.stringify(obj));
        return res;
    };
    return res;
}

const server = http.createServer(async (req, res) => {
    enhanceResponse(res);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    let parsedUrl;
    try {
        parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    } catch {
        return res.status(400).json({ error: '无效的请求地址' });
    }

    const pathname = parsedUrl.pathname;

    // Local-only network helper endpoint for displaying mobile URLs
    if (pathname === '/api/network-info' && req.method === 'GET') {
        return res.status(200).json(getNetworkUrls(PORT));
    }

    const apiHandler = API_ROUTES[pathname];
    if (apiHandler) {
        req.query = Object.fromEntries(parsedUrl.searchParams.entries());
        if (['POST', 'PUT', 'PATCH'].includes(req.method || '')) {
            try {
                req.body = await readJsonBody(req);
            } catch (err) {
                return res.status(err.statusCode || 400).json({ error: err.message });
            }
        }
        try {
            await apiHandler(req, res);
        } catch (err) {
            console.error('[server]', pathname, err.message);
            if (!res.headersSent) {
                res.status(500).json({ error: '服务器内部错误' });
            }
        }
        return;
    }

    if (pathname.startsWith('/api/')) {
        return res.status(404).json({ error: '接口不存在' });
    }

    // Static file serving from public/ with path-traversal guard
    const relPath = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
    let filePath = path.resolve(PUBLIC_DIR, relPath);
    if (!filePath.startsWith(PUBLIC_DIR + path.sep) && filePath !== PUBLIC_DIR) {
        return res.status(403).end('Forbidden');
    }

    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        // SPA fallback for extensionless paths
        if (!path.extname(relPath)) {
            filePath = path.join(PUBLIC_DIR, 'index.html');
        } else {
            return res.status(404).end('Not Found');
        }
    }

    const ext = path.extname(filePath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    res.setHeader('Content-Type', mime);
    if (ext === '.html' || ext === '.css' || ext === '.js' || path.basename(filePath) === 'sw.js') {
        res.setHeader('Cache-Control', 'no-cache');
    } else {
        res.setHeader('Cache-Control', 'public, max-age=3600');
    }
    fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => {
    const info = getNetworkUrls(PORT);
    console.log('');
    console.log('==============================================');
    console.log('  开源小红书 · GitNote (手机移动端 PWA) 已启动');
    console.log('==============================================');
    console.log(`  电脑预览:        ${info.localUrl}`);
    for (const l of info.lanUrls) {
        console.log(`  同 Wi-Fi 手机:   ${l.url}  (${l.name})`);
    }
    for (const t of info.tailscaleUrls) {
        console.log(`  Tailscale 手机:  ${t.url}  (${t.name})`);
    }
    console.log('==============================================');
    console.log('');
});
