(() => {
    'use strict';

    const KEYS = {
        apiKey: 'gitnote_api_key',
        model: 'gitnote_model',
        aiProfiles: 'gitnote_ai_profiles_v1',
        aiActiveId: 'gitnote_ai_active_id',
        autoTranslate: 'gitnote_auto_translate',
        bookmarks: 'gitnote_bookmarks_v1',
        notes: 'gitnote_notes_v1',
        tags: 'gitnote_tags_v1',
        seen: 'gitnote_seen_v1',
        hideSeen: 'gitnote_hide_seen_v1',
        cardCache: 'gitnote_card_cache_v1',
        explainCache: 'gitnote_explain_cache_v1',
        bannerDismissed: 'gitnote_banner_dismissed',
        ghToken: 'gitnote_gh_token',
        ghUser: 'gitnote_gh_user_v1',
        ghClientId: 'gitnote_gh_client_id',
        ghStarredSet: 'gitnote_gh_starred_set_v1',
        themeMode: 'gitnote_theme_mode',
        accent: 'gitnote_accent',
        customAccent: 'gitnote_custom_accent',
        colorStyle: 'gitnote_color_style',
        pureBlack: 'gitnote_pure_black',
        glass: 'gitnote_glass',
        dockStyle: 'gitnote_dock_style',
        tabAnim: 'gitnote_tab_anim',
    };

    const PAGES = ['discover', 'search', 'saved', 'profile'];
    const ACCENTS = ['coral', 'blue', 'purple', 'pink', 'orange', 'yellow', 'green', 'graphite', 'custom'];
    const COLOR_STYLE_LABELS = { vivid: '鲜明', tinted: '着色', soft: '柔和', monochrome: '单色' };
    const COLOR_STYLE_OPTIONS = [
        { value: 'vivid', title: '鲜明', subtitle: '清爽白底搭配高饱和主题色，层次最清晰', badge: '默认', badgeType: 'rec', prose: true },
        { value: 'tinted', title: '着色', subtitle: '背景与卡片柔和染入当前主题色调', prose: true },
        { value: 'soft', title: '柔和', subtitle: '低饱和护眼质感，久刷不刺眼', prose: true },
        { value: 'monochrome', title: '单色', subtitle: '极简黑白灰高对比，专注阅读内容', prose: true },
    ];
    const XHS_COVER_PATTERN = ['cover-editorial', 'cover-terminal', 'cover-bold', 'cover-split', 'cover-terminal', 'cover-bold', 'cover-split', 'cover-editorial'];
    const XHS_BOLD_PALETTES = [
        ['#ff3b5c', '#d81b45'],
        ['#2f6bff', '#1d4ed8'],
        ['#0d9488', '#0f766e'],
        ['#7c3aed', '#5b21b6'],
        ['#ea580c', '#c2410c'],
        ['#2563eb', '#0891b2'],
    ];
    const NOTE_ICON_SVG = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
    const FOLDER_ICON_SVG = '<svg aria-hidden="true" class="code-entry-icon dir" viewBox="0 0 24 24" fill="currentColor"><path d="M3.5 6.5A2.5 2.5 0 0 1 6 4h3.6c.7 0 1.3.3 1.8.8l1.2 1.2H18a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5v-11z"/></svg>';
    const FILE_ICON_SVG = '<svg aria-hidden="true" class="code-entry-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>';
    const CHEVRON_ICON_SVG = '<svg aria-hidden="true" class="row-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9.5 6l6 6-6 6"/></svg>';

    const AI_PRESETS = [
        { id: 'gemini', label: 'Gemini 免费', name: 'Gemini 免费版', provider: 'gemini', baseUrl: '', model: 'auto' },
        { id: 'agnes', label: 'Agnes 免费', name: 'Agnes AI', provider: 'openai', baseUrl: 'https://apihub.agnes-ai.com/v1', model: 'agnes-3.0-flash' },
        { id: 'deepseek', label: 'DeepSeek', name: 'DeepSeek', provider: 'openai', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
        { id: 'siliconflow', label: '硅基流动', name: '硅基流动', provider: 'openai', baseUrl: 'https://api.siliconflow.cn/v1', model: 'Qwen/Qwen2.5-7B-Instruct' },
        { id: 'openrouter', label: 'OpenRouter', name: 'OpenRouter', provider: 'openai', baseUrl: 'https://openrouter.ai/api/v1', model: 'google/gemini-2.5-flash' },
        { id: 'kimi', label: 'Kimi', name: 'Kimi (Moonshot)', provider: 'openai', baseUrl: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k' },
        { id: 'qwen', label: '通义千问', name: '通义千问', provider: 'openai', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus' },
        { id: 'zhipu', label: '智谱 GLM', name: '智谱 GLM', provider: 'openai', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash' },
        { id: 'ollama', label: 'Ollama 本地', name: 'Ollama 本地', provider: 'openai', baseUrl: 'http://127.0.0.1:11434/v1', model: 'qwen2.5:7b' },
        { id: 'custom', label: '自定义', name: '自定义 AI', provider: 'openai', baseUrl: '', model: '' },
    ];

    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => Array.from(document.querySelectorAll(sel));

    function loadJson(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch {
            return fallback;
        }
    }

    function saveJson(key, val) {
        try {
            localStorage.setItem(key, JSON.stringify(val));
        } catch {
            // Quota full
        }
    }

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function safeUrl(url) {
        try {
            const u = new URL(String(url));
            if (u.protocol === 'https:' || u.protocol === 'http:') return u.href;
            return '#';
        } catch {
            return '#';
        }
    }

    function formatBytes(bytes) {
        const n = Number(bytes) || 0;
        if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
        if (n >= 1024) return `${(n / 1024).toFixed(1)} KB`;
        return `${n} B`;
    }

    function genId() {
        return `ai_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    }

    function isLocalBaseUrl(urlStr) {
        try {
            const clean = String(urlStr || '').trim().replace(/#$/, '');
            if (!clean) return false;
            const host = new URL(clean).hostname.toLowerCase().replace(/^\[|\]$/g, '');
            return host === 'localhost' || host === '127.0.0.1' || host === '::1';
        } catch {
            return false;
        }
    }

    function hexLuminance(hex) {
        const clean = String(hex || '').replace('#', '');
        if (clean.length !== 6) return 0.4;
        const r = parseInt(clean.slice(0, 2), 16) / 255;
        const g = parseInt(clean.slice(2, 4), 16) / 255;
        const b = parseInt(clean.slice(4, 6), 16) / 255;
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }

    function darkenHex(hex, factor = 0.72) {
        const clean = String(hex || '').replace('#', '');
        if (clean.length !== 6) return hex;
        const ch = (s) => Math.max(0, Math.min(255, Math.round(parseInt(s, 16) * factor))).toString(16).padStart(2, '0');
        return `#${ch(clean.slice(0, 2))}${ch(clean.slice(2, 4))}${ch(clean.slice(4, 6))}`;
    }

    function hashString(str) {
        let h = 2166136261;
        const s = String(str || '');
        for (let i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return Math.abs(h);
    }

    function prefersReducedMotion() {
        return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    /* ========= Real RK4 Interruptible Spring Engine (prism_ui motion.dart) ========= */
    function createSpring({ stiffness = 300, damping = 32, precision = 0.25 } = {}) {
        let rafId = 0;
        let value = 0;
        let velocity = 0;
        let target = 0;
        let lastTs = 0;
        let onUpdate = null;
        let onDone = null;

        function step(ts) {
            const rawDt = lastTs ? (ts - lastTs) / 1000 : 1 / 60;
            lastTs = ts;
            const dt = Math.min(rawDt, 0.032);

            // 2 sub-steps RK4 for rock-solid numerical stability at 60/120Hz
            const sub = 2;
            const h = dt / sub;
            for (let i = 0; i < sub; i++) {
                const a1 = -stiffness * (value - target) - damping * velocity;
                const v2 = velocity + a1 * h * 0.5;
                const x2 = value + velocity * h * 0.5;
                const a2 = -stiffness * (x2 - target) - damping * v2;
                const v3 = velocity + a2 * h * 0.5;
                const x3 = value + v2 * h * 0.5;
                const a3 = -stiffness * (x3 - target) - damping * v3;
                const v4 = velocity + a3 * h;
                const x4 = value + v3 * h;
                const a4 = -stiffness * (x4 - target) - damping * v4;

                value += (h / 6) * (velocity + 2 * v2 + 2 * v3 + v4);
                velocity += (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
            }

            if (Math.abs(value - target) < precision && Math.abs(velocity) < precision * 4) {
                value = target;
                velocity = 0;
                rafId = 0;
                onUpdate?.(value, 0);
                const cb = onDone;
                onDone = null;
                cb?.();
                return;
            }
            onUpdate?.(value, velocity);
            rafId = requestAnimationFrame(step);
        }

        return {
            get value() { return value; },
            get velocity() { return velocity; },
            get running() { return rafId !== 0; },
            set(v) {
                if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
                value = v;
                target = v;
                velocity = 0;
                onDone = null;
            },
            to(nextTarget, { v0 = null, update = null, done = null } = {}) {
                if (update) onUpdate = update;
                onDone = done;
                target = nextTarget;
                if (prefersReducedMotion()) {
                    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
                    value = target;
                    velocity = 0;
                    onUpdate?.(value, 0);
                    const cb = onDone;
                    onDone = null;
                    cb?.();
                    return;
                }
                if (v0 !== null) velocity = v0;
                if (!rafId) {
                    lastTs = 0;
                    rafId = requestAnimationFrame(step);
                }
            },
            stop() {
                if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
                velocity = 0;
                onDone = null;
            },
        };
    }

    function initAiProfiles() {
        const existing = loadJson(KEYS.aiProfiles, null);
        if (Array.isArray(existing) && existing.length > 0) {
            const activeId = localStorage.getItem(KEYS.aiActiveId) || existing[0].id;
            return {
                profiles: existing,
                activeId: existing.some((p) => p.id === activeId) ? activeId : existing[0].id,
            };
        }
        const legacyKey = (localStorage.getItem(KEYS.apiKey) || '').trim();
        const legacyModel = (localStorage.getItem(KEYS.model) || 'auto').trim() || 'auto';
        const defaultProfile = {
            id: 'default-gemini',
            name: 'Gemini 免费版',
            provider: 'gemini',
            baseUrl: '',
            apiKey: legacyKey,
            model: legacyModel,
            cachedModels: [],
        };
        const profiles = [defaultProfile];
        saveJson(KEYS.aiProfiles, profiles);
        localStorage.setItem(KEYS.aiActiveId, defaultProfile.id);
        return { profiles, activeId: defaultProfile.id };
    }

    const DEFAULT_TAGS = ['AI工具', '效率', '前端', '系统与后端', '移动端', '影音', '网络工具'];

    function loadTagsStore() {
        const raw = loadJson(KEYS.tags, null);
        const map = {};
        if (raw && typeof raw.map === 'object' && raw.map) {
            for (const [k, arr] of Object.entries(raw.map)) {
                if (!Array.isArray(arr)) continue;
                const clean = [...new Set(arr.map((t) => String(t || '').trim().slice(0, 12)).filter(Boolean))].slice(0, 5);
                if (clean.length) map[k] = clean;
            }
        }
        const customSrc = Array.isArray(raw?.custom) && raw.custom.length > 0 ? raw.custom : DEFAULT_TAGS;
        const custom = [...new Set(customSrc.map((t) => String(t || '').trim().slice(0, 12)).filter(Boolean))].slice(0, 30);
        return { version: 1, map, custom };
    }

    function saveTagsStore() {
        try {
            saveJson(KEYS.tags, state.tags);
        } catch {
            // ignore quota errors
        }
    }

    const aiBoot = initAiProfiles();
    const storedGhUser = loadJson(KEYS.ghUser, null);
    const savedAccentRaw = localStorage.getItem(KEYS.accent) || 'coral';
    const savedStyleRaw = localStorage.getItem(KEYS.colorStyle) || 'vivid';
    const savedGlassRaw = localStorage.getItem(KEYS.glass) || 'standard';
    const savedDockRaw = localStorage.getItem(KEYS.dockStyle) || 'floating';
    const savedTabAnimRaw = localStorage.getItem(KEYS.tabAnim) || 'slide';

    const state = {
        pageIndex: 0,
        channel: 'discover',
        since: 'daily',
        language: '',
        latestLang: '',
        topicQuery: { label: 'AI Agent', q: 'ai agent', topic: '' },
        discover: { repos: [], page: 1, hasMore: true, loading: false, loadingMore: false, lastLoadAt: 0 },
        search: { query: '', loaded: false, repos: [], page: 1, hasMore: true, loading: false, loadingMore: false, lastLoadAt: 0 },
        savedTab: storedGhUser ? 'starred' : 'local',
        savedLoaded: false,
        saved: { repos: [], page: 1, hasMore: false, loading: false, loadingMore: false, lastLoadAt: 0, loadedKey: '' },
        savedSearchQuery: '',
        savedActiveTag: 'all',
        aiProfiles: aiBoot.profiles,
        aiActiveId: aiBoot.activeId,
        aiEditingId: aiBoot.activeId,
        aiEditorProvider: 'gemini',
        aiEditorPreset: '',
        aiEditorModels: [],
        pickerConfig: null,
        autoTranslate: localStorage.getItem(KEYS.autoTranslate) !== 'false',
        bookmarks: loadJson(KEYS.bookmarks, {}),
        notes: loadJson(KEYS.notes, {}),
        tags: loadTagsStore(),
        seen: loadJson(KEYS.seen, {}),
        hideSeen: localStorage.getItem(KEYS.hideSeen) === '1',
        cardCache: loadJson(KEYS.cardCache, {}),
        explainCache: loadJson(KEYS.explainCache, {}),
        bannerDismissed: localStorage.getItem(KEYS.bannerDismissed) === '1',
        ghToken: localStorage.getItem(KEYS.ghToken) || '',
        ghUser: storedGhUser,
        ghClientId: localStorage.getItem(KEYS.ghClientId) || '',
        ghStarredCache: loadJson(KEYS.ghStarredSet, {}),
        themeMode: localStorage.getItem(KEYS.themeMode) || 'system',
        accent: ACCENTS.includes(savedAccentRaw) ? savedAccentRaw : 'coral',
        customAccent: localStorage.getItem(KEYS.customAccent) || '#FF2442',
        colorStyle: COLOR_STYLE_LABELS[savedStyleRaw] ? savedStyleRaw : 'vivid',
        pureBlack: localStorage.getItem(KEYS.pureBlack) === '1',
        glass: ['none', 'standard', 'ultra'].includes(savedGlassRaw) ? savedGlassRaw : 'standard',
        dockStyle: ['floating', 'fixed'].includes(savedDockRaw) ? savedDockRaw : 'floating',
        tabAnim: ['slide', 'fade'].includes(savedTabAnimRaw) ? savedTabAnimRaw : 'slide',
        activeRepo: null,
        activeQaHistory: [],
        activeDetailTab: 'ai',
        codeState: { loadedRepo: '', currentPath: '', entries: [], currentFile: null, wrap: false },
        translating: false,
    };

    const REPO_CACHE_MAX = 30;
    const REPO_CACHE_TTL = 5 * 60 * 1000;
    const repoMemCache = new Map();
    const repoInFlight = new Map();
    let repoPrefetchActive = 0;

    let toastTimer = null;
    let noteSaveTimer = null;
    let savedSearchTimer = null;
    let detailSeenTimer = null;
    let detailProgressRaf = 0;
    let devicePollTimer = null;
    let discoverAbort = null;
    let discoverSeq = 0;
    let searchAbort = null;
    let searchSeq = 0;
    let savedAbort = null;
    let savedSeq = 0;
    let detailClosing = false;
    let lastFocusBeforeDetail = null;
    const sheetOpeners = new Map();

    // Viewport-driven continuous auto-translation queue
    const txQueue = {
        pending: new Map(), // fullName -> repo
        inFlight: new Set(),
        cooldown: new Map(), // fullName -> timestamp ms
        running: false,
        drainTimer: null,
        scrollTimer: null,
        observers: new Map(), // rootSel -> IntersectionObserver
    };

    const pagerSpring = createSpring({ stiffness: 295, damping: 33, precision: 0.3 });
    const detailSpring = createSpring({ stiffness: 360, damping: 37, precision: 0.3 });
    const sheetSprings = new Map();

    function getActiveAiProfile() {
        return state.aiProfiles.find((p) => p.id === state.aiActiveId) || state.aiProfiles[0] || null;
    }

    function isProfileReady(profile) {
        if (!profile) return false;
        if (profile.provider === 'openai') {
            if (!profile.baseUrl) return false;
            return Boolean(profile.apiKey || (isLocalBaseUrl(profile.baseUrl) && profile.model));
        }
        return Boolean(profile.apiKey);
    }

    function isAiReady() { return isProfileReady(getActiveAiProfile()); }
    function getActiveAiModel() { return (getActiveAiProfile()?.model || '').trim() || 'auto'; }
    function getActiveAiLabel() {
        const p = getActiveAiProfile();
        return p ? (p.name || (p.provider === 'openai' ? 'OpenAI' : 'Gemini')) : 'AI';
    }

    function persistAiProfiles() {
        saveJson(KEYS.aiProfiles, state.aiProfiles);
        localStorage.setItem(KEYS.aiActiveId, state.aiActiveId);
        const active = getActiveAiProfile();
        if (active?.provider === 'gemini') {
            if (active.apiKey) localStorage.setItem(KEYS.apiKey, active.apiKey);
            else localStorage.removeItem(KEYS.apiKey);
            localStorage.setItem(KEYS.model, active.model || 'auto');
        }
    }

    function apiHeaders(extra = {}) {
        const h = { 'Content-Type': 'application/json', ...extra };
        const p = getActiveAiProfile();
        if (p) {
            h['X-AI-Provider'] = p.provider || 'gemini';
            if (p.apiKey) {
                h['X-AI-Api-Key'] = p.apiKey;
                if (p.provider === 'gemini') h['X-Gemini-Api-Key'] = p.apiKey;
            }
            if (p.baseUrl) h['X-AI-Base-Url'] = p.baseUrl;
        }
        if (state.ghToken) h['X-GitHub-Token'] = state.ghToken;
        return h;
    }

    function ghReadHeaders() {
        return state.ghToken ? { 'X-GitHub-Token': state.ghToken } : {};
    }

    function showToast(msg, optsOrMs = 2200) {
        const el = $('#toast');
        if (!el) return;
        const opts = typeof optsOrMs === 'object' && optsOrMs !== null
            ? optsOrMs
            : { duration: Number(optsOrMs) || 2200 };
        const duration = Number(opts.duration) || 2200;
        const type = opts.type || 'info';
        const icoSvg = type === 'ok'
            ? '<svg class="toast-ico ok" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.3 2.3 4.7-5.1"/></svg>'
            : type === 'err'
                ? '<svg class="toast-ico err" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4.5"/><path d="M12 16h.01"/></svg>'
                : '<svg class="toast-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/></svg>';
        const actionHtml = opts.actionLabel && typeof opts.onAction === 'function'
            ? `<button class="toast-action" type="button">${escapeHtml(opts.actionLabel)}</button>`
            : '';
        el.innerHTML = `${icoSvg}<span class="toast-msg">${escapeHtml(String(msg || ''))}</span>${actionHtml}`;
        if (actionHtml) {
            const actBtn = el.querySelector('.toast-action');
            actBtn?.addEventListener('click', (e) => {
                e.stopPropagation();
                clearTimeout(toastTimer);
                el.classList.add('hidden');
                try { opts.onAction(); } catch { /* noop */ }
            }, { once: true });
        }
        el.classList.remove('hidden');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.add('hidden'), duration);
    }

    function getCoverHeight(repo, orderIdx = 0) {
        const heights = [156, 188, 172, 206, 164, 194, 178, 152];
        const idx = Math.abs(orderIdx + (repo.name?.length || 0)) % heights.length;
        return heights[idx];
    }

    function isGithubConnected() {
        return Boolean(state.ghUser && state.ghUser.login);
    }

    /* ========= Segmented & Xiaohongshu Underline Indicator Helpers ========= */
    function syncSegmentedThumb(containerSel, thumbSel, activeSel, { animate = true } = {}) {
        const container = $(containerSel);
        const thumb = $(thumbSel);
        const active = container?.querySelector(activeSel);
        if (!container || !thumb || !active || active.offsetWidth === 0) return;

        if (!animate) thumb.style.transition = 'none';
        thumb.style.width = `${active.offsetWidth}px`;
        thumb.style.transform = `translate3d(${active.offsetLeft}px, 0, 0)`;
        if (!animate) {
            void thumb.offsetWidth;
            thumb.style.transition = '';
        }
    }

    function syncUnderlineIndicator(containerSel, thumbSel, activeSel, { width = 22, animate = true } = {}) {
        const container = $(containerSel);
        const thumb = $(thumbSel);
        const active = container?.querySelector(activeSel);
        if (!container || !thumb || !active || active.offsetWidth === 0) return;

        const barW = Math.min(width, Math.max(16, Math.round(active.offsetWidth * 0.48)));
        const x = active.offsetLeft + (active.offsetWidth - barW) / 2;
        if (!animate) thumb.style.transition = 'none';
        thumb.style.width = `${barW}px`;
        thumb.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
        if (!animate) {
            void thumb.offsetWidth;
            thumb.style.transition = '';
        }
    }

    function syncAllThumbs(animate = true) {
        syncUnderlineIndicator('#channel-tabs', '#channel-tabs-thumb', '.xhs-nav-tab.active', { width: 22, animate });
        syncUnderlineIndicator('#saved-tabs', '#saved-tabs-thumb', '.xhs-nav-tab.active', { width: 20, animate });
        syncUnderlineIndicator('#detail-tabs', '#detail-tabs-thumb', '.xhs-detail-tab.active', { width: 24, animate });
        syncSegmentedThumb('#ai-provider-group', '#ai-provider-thumb', '.seg-btn.active', { animate });
    }

    /* ========= GPU 4-Page Horizontal Pager + Synchronized Liquid Glass Dock Lens ========= */
    function getPagerWidth() {
        return $('#pager')?.clientWidth || window.innerWidth || 390;
    }

    function applyPagerX(xPx, velPx = 0) {
        const track = $('#pager-track');
        if (track) track.style.transform = `translate3d(${xPx.toFixed(2)}px, 0, 0)`;

        const pageW = Math.max(1, getPagerWidth());
        const progress = Math.max(0, Math.min(PAGES.length - 1, -xPx / pageW));
        applyDockLensProgress(progress, velPx / pageW);
    }

    function applyDockLensProgress(progress, velPagesPerSec = 0) {
        const dock = $('#dock');
        const lens = $('#dock-lens');
        const items = $$('#dock .dock-item');
        if (!dock || !lens || items.length === 0) return;

        const first = items[0];
        const cellW = first.offsetWidth;
        if (!cellW) return;

        const startX = first.offsetLeft;
        const clamped = Math.max(0, Math.min(items.length - 1, progress));
        const x = startX + clamped * cellW;

        // prism_ui navigation_dock.dart jelly stretch proportional to instantaneous velocity
        const speed = Math.min(1, Math.abs(velPagesPerSec) / 5.5);
        const sx = 1 + 0.11 * speed;
        const sy = 1 - 0.055 * speed;

        lens.style.width = `${cellW}px`;
        lens.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;

        const nearestIdx = Math.round(clamped);
        items.forEach((b, i) => b.classList.toggle('active', i === nearestIdx));
    }

    function onEnterPage(idx) {
        const name = PAGES[idx];
        if (name === 'search' && !state.search.loaded) {
            fetchSearchFeed({ append: false });
        } else if (name === 'saved' && !state.savedLoaded) {
            state.savedLoaded = true;
            switchSavedTab(state.savedTab);
        }
        requestAnimationFrame(() => {
            syncAllThumbs(false);
            syncFloatingTranslatePill();
            if (isAiReady() && state.autoTranslate) scanVisibleCardsForTranslation();
        });
    }

    function goToPage(idx, { animate = true, v0 = null } = {}) {
        const clamped = Math.max(0, Math.min(PAGES.length - 1, idx));
        const prevIdx = state.pageIndex;
        const pageW = getPagerWidth();
        const targetX = -clamped * pageW;

        if (clamped === prevIdx && animate && !pagerSpring.running) {
            const scroller = $(`#${PAGES[clamped]}-scroll`);
            scroller?.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        state.pageIndex = clamped;
        $$('#dock .dock-item').forEach((b, i) => b.classList.toggle('active', i === clamped));
        onEnterPage(clamped);

        if (!animate || state.tabAnim === 'fade') {
            pagerSpring.stop();
            pagerSpring.set(targetX);
            applyPagerX(targetX, 0);
            if (animate && state.tabAnim === 'fade' && clamped !== prevIdx && !prefersReducedMotion()) {
                const targetPage = $(`#page-${PAGES[clamped]}`);
                if (targetPage) {
                    targetPage.animate(
                        [{ opacity: 0.25, transform: 'scale(0.988)' }, { opacity: 1, transform: 'scale(1)' }],
                        { duration: 220, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)' }
                    );
                }
            }
            return;
        }

        pagerSpring.to(targetX, {
            v0,
            update: (x, v) => applyPagerX(x, v),
        });
    }

    function setupPagerSwipe() {
        const pager = $('#pager');
        if (!pager) return;

        let pointerId = null;
        let locked = false;
        let startX = 0;
        let startY = 0;
        let baseTrackX = 0;
        let lastX = 0;
        let lastTs = 0;
        let vx = 0;

        pager.addEventListener('pointerdown', (e) => {
            if (state.tabAnim !== 'slide') return;
            if (state.activeRepo || isAnySheetOpen()) return;
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            const target = e.target;
            if (target instanceof Element && target.closest('.pill-scroll, .gn-tag-strip, .carousel, input, textarea, select, .switch')) return;

            pointerId = e.pointerId;
            locked = false;
            startX = e.clientX;
            startY = e.clientY;
            lastX = e.clientX;
            lastTs = performance.now();
            vx = 0;
            baseTrackX = pagerSpring.value;
        });

        pager.addEventListener('pointermove', (e) => {
            if (e.pointerId !== pointerId) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;

            if (!locked) {
                if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.25) {
                    locked = true;
                    pagerSpring.stop();
                    baseTrackX = pagerSpring.value;
                    startX = e.clientX;
                    lastX = e.clientX;
                    lastTs = performance.now();
                    document.body.classList.add('is-dragging');
                    pager.setPointerCapture?.(e.pointerId);
                } else if (Math.abs(dy) > 10) {
                    pointerId = null;
                    return;
                }
            }
            if (!locked) return;

            const now = performance.now();
            const dt = Math.max(4, now - lastTs);
            const instVx = ((e.clientX - lastX) / dt) * 1000;
            vx = vx * 0.45 + instVx * 0.55;
            lastX = e.clientX;
            lastTs = now;

            const pageW = getPagerWidth();
            const minX = -(PAGES.length - 1) * pageW;
            let nextX = baseTrackX + (e.clientX - startX);
            if (nextX > 0) nextX *= 0.28;
            else if (nextX < minX) nextX = minX + (nextX - minX) * 0.28;

            pagerSpring.set(nextX);
            applyPagerX(nextX, vx);
        });

        const finish = (e) => {
            if (e.pointerId !== pointerId) return;
            const wasLocked = locked;
            pointerId = null;
            locked = false;
            document.body.classList.remove('is-dragging');
            if (!wasLocked) return;

            const pageW = getPagerWidth();
            const curProgress = -pagerSpring.value / pageW;
            let dest = Math.round(curProgress);
            if (vx < -360) dest = Math.min(PAGES.length - 1, Math.floor(curProgress) + 1);
            else if (vx > 360) dest = Math.max(0, Math.ceil(curProgress) - 1);
            dest = Math.max(0, Math.min(PAGES.length - 1, dest));

            state.pageIndex = dest;
            onEnterPage(dest);
            pagerSpring.to(-dest * pageW, {
                v0: vx,
                update: (x, v) => applyPagerX(x, v),
            });
        };

        pager.addEventListener('pointerup', finish);
        pager.addEventListener('pointercancel', finish);
    }

    function setupDockScrubbing() {
        const dock = $('#dock');
        if (!dock) return;

        let pointerId = null;
        let startX = 0;
        let dragging = false;
        let lastX = 0;
        let lastTs = 0;
        let vx = 0;

        dock.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            pointerId = e.pointerId;
            startX = e.clientX;
            lastX = e.clientX;
            lastTs = performance.now();
            vx = 0;
            dragging = false;
        });

        dock.addEventListener('pointermove', (e) => {
            if (e.pointerId !== pointerId) return;
            if (!dragging && Math.abs(e.clientX - startX) > 6) {
                dragging = true;
                pagerSpring.stop();
                dock.setPointerCapture?.(e.pointerId);
            }
            if (!dragging) return;

            const rect = dock.getBoundingClientRect();
            const items = $$('#dock .dock-item');
            const cellW = items[0]?.offsetWidth || (rect.width - 8) / PAGES.length;
            const firstLeft = items[0]?.offsetLeft || 4;
            const rawProgress = (e.clientX - rect.left - firstLeft - cellW / 2) / Math.max(1, cellW);
            const progress = Math.max(0, Math.min(PAGES.length - 1, rawProgress));

            const now = performance.now();
            const dt = Math.max(4, now - lastTs);
            vx = ((e.clientX - lastX) / dt) * 1000;
            lastX = e.clientX;
            lastTs = now;

            const pageW = getPagerWidth();
            const nextX = -progress * pageW;
            pagerSpring.set(nextX);
            if (state.tabAnim === 'slide') {
                applyPagerX(nextX, -vx * 2);
            } else {
                applyDockLensProgress(progress, vx / Math.max(1, cellW));
            }
        });

        const end = (e) => {
            if (e.pointerId !== pointerId) return;
            const wasDragging = dragging;
            pointerId = null;
            dragging = false;
            if (!wasDragging) return;

            const pageW = getPagerWidth();
            const dest = Math.max(0, Math.min(PAGES.length - 1, Math.round(-pagerSpring.value / pageW)));
            goToPage(dest, { animate: true });
        };
        dock.addEventListener('pointerup', end);
        dock.addEventListener('pointercancel', end);
    }

    /* ========= PressSurface Delayed Ripple (cancels on scroll) ========= */
    function setupPressSurface() {
        let timer = null;
        let activeHost = null;
        let startX = 0;
        let startY = 0;

        const cancel = () => {
            clearTimeout(timer);
            timer = null;
            activeHost = null;
        };

        document.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            const target = e.target instanceof Element ? e.target : null;
            if (!target || target.closest('.card-like-btn')) return;
            const host = target.closest('.press-host, .note-card, .code-entry, .ai-profile-row, .preset-chip');
            if (!host || host.disabled) return;

            cancel();
            activeHost = host;
            startX = e.clientX;
            startY = e.clientY;
            const delay = e.pointerType === 'touch' ? 75 : 0;

            const spawn = () => {
                if (!activeHost) return;
                activeHost.classList.add('press-host');
                const rect = activeHost.getBoundingClientRect();
                const size = Math.max(rect.width, rect.height) * 2.1;
                const el = document.createElement('span');
                el.className = 'press-ripple';
                el.style.width = `${size}px`;
                el.style.height = `${size}px`;
                el.style.left = `${startX - rect.left}px`;
                el.style.top = `${startY - rect.top}px`;
                activeHost.appendChild(el);
                el.addEventListener('animationend', () => el.remove(), { once: true });
                setTimeout(() => el.remove(), 520);
                activeHost = null;
            };

            if (delay === 0) spawn();
            else timer = setTimeout(spawn, delay);
        }, { passive: true });

        document.addEventListener('pointermove', (e) => {
            if (!timer) return;
            if (Math.hypot(e.clientX - startX, e.clientY - startY) > 7) cancel();
        }, { passive: true });
        document.addEventListener('pointerup', cancel, { passive: true });
        document.addEventListener('pointercancel', cancel, { passive: true });
    }

    /* ========= CardPageRoute Push & Follow-Finger Swipe-Back (prism_ui page_transition.dart) ========= */
    function applyDetailProgress(xPx) {
        const surface = $('#detail-surface');
        const home = $('#home');
        const dim = $('#cover-dim');
        const w = Math.max(1, $('#app')?.clientWidth || window.innerWidth || 390);
        const progress = Math.max(0, Math.min(1, 1 - xPx / w));

        if (surface) surface.style.transform = `translate3d(${xPx.toFixed(2)}px, 0, 0)`;
        if (home) home.style.transform = `translate3d(${(-30 * progress).toFixed(2)}%, 0, 0)`;
        if (dim) dim.style.opacity = progress.toFixed(3);
    }

    function finishCloseDetail() {
        clearTimeout(detailSeenTimer);
        const overlay = $('#detail-overlay');
        const home = $('#home');
        const dim = $('#cover-dim');
        overlay?.classList.add('hidden');
        if (home) home.style.transform = '';
        if (dim) dim.style.opacity = '0';
        state.activeRepo = null;
        detailClosing = false;
        if (lastFocusBeforeDetail?.isConnected) {
            lastFocusBeforeDetail.focus({ preventScroll: true });
        }
        lastFocusBeforeDetail = null;
        syncFloatingTranslatePill();
    }

    function setupDetailDragBack() {
        const surface = $('#detail-surface');
        if (!surface) return;

        let pointerId = null;
        let locked = false;
        let startX = 0;
        let startY = 0;
        let baseX = 0;
        let lastX = 0;
        let lastTs = 0;
        let vx = 0;

        surface.addEventListener('pointerdown', (e) => {
            if (detailClosing || !state.activeRepo) return;
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            const target = e.target instanceof Element ? e.target : null;
            if (!target) return;
            if (target.closest('input, textarea, select, button, a, .carousel')) return;
            const rect = surface.getBoundingClientRect();
            const codePre = target.closest('.code-content');
            if (codePre && codePre.scrollWidth > codePre.clientWidth && e.clientX - rect.left > 34) return;
            if (e.pointerType === 'mouse' && e.clientX - rect.left > 48 && target.closest('.detail-body')) return;

            pointerId = e.pointerId;
            locked = false;
            startX = e.clientX;
            startY = e.clientY;
            lastX = e.clientX;
            lastTs = performance.now();
            vx = 0;
            baseX = detailSpring.value;
        });

        surface.addEventListener('pointermove', (e) => {
            if (e.pointerId !== pointerId) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;

            if (!locked) {
                if (dx > 10 && dx > Math.abs(dy) * 1.3) {
                    locked = true;
                    detailSpring.stop();
                    baseX = detailSpring.value;
                    startX = e.clientX;
                    lastX = e.clientX;
                    lastTs = performance.now();
                    document.body.classList.add('is-dragging');
                    surface.setPointerCapture?.(e.pointerId);
                } else if (Math.abs(dy) > 10 || dx < -8) {
                    pointerId = null;
                    return;
                }
            }
            if (!locked) return;

            const now = performance.now();
            const dt = Math.max(4, now - lastTs);
            const instVx = ((e.clientX - lastX) / dt) * 1000;
            vx = vx * 0.45 + instVx * 0.55;
            lastX = e.clientX;
            lastTs = now;

            const nextX = Math.max(0, baseX + (e.clientX - startX));
            detailSpring.set(nextX);
            applyDetailProgress(nextX);
        });

        const end = (e) => {
            if (e.pointerId !== pointerId) return;
            const wasLocked = locked;
            pointerId = null;
            locked = false;
            document.body.classList.remove('is-dragging');
            if (!wasLocked) return;

            const w = surface.offsetWidth || 390;
            if (detailSpring.value > w * 0.28 || vx > 520) {
                detailClosing = true;
                detailSpring.to(w, {
                    v0: Math.max(vx, 450),
                    update: (x) => applyDetailProgress(x),
                    done: finishCloseDetail,
                });
            } else {
                detailSpring.to(0, {
                    v0: vx,
                    update: (x) => applyDetailProgress(x),
                });
            }
        };

        surface.addEventListener('pointerup', end);
        surface.addEventListener('pointercancel', end);
    }

    /* ========= Spring-Driven Bottom Sheets + Pull-Down Dismiss ========= */
    function isAnySheetOpen() {
        return $$('.modal-backdrop').some((b) => !b.classList.contains('hidden'));
    }

    function getSheetSpring(id) {
        if (!sheetSprings.has(id)) {
            sheetSprings.set(id, createSpring({ stiffness: 330, damping: 34, precision: 0.4 }));
        }
        return sheetSprings.get(id);
    }

    function applySheetOffset(backdrop, sheet, yPx) {
        const h = Math.max(240, sheet.offsetHeight || 420);
        const clamped = Math.max(0, yPx);
        const openRatio = Math.max(0, Math.min(1, 1 - clamped / h));
        sheet.style.transform = `translate3d(0, ${clamped.toFixed(1)}px, 0)`;
        backdrop.style.opacity = openRatio.toFixed(3);
    }

    function openSheet(id) {
        const backdrop = $(`#${id}`);
        const sheet = backdrop?.querySelector('.modal-sheet');
        if (!backdrop || !sheet) return;

        if (document.activeElement instanceof HTMLElement && !backdrop.contains(document.activeElement)) {
            sheetOpeners.set(id, document.activeElement);
        }
        backdrop.classList.remove('hidden');
        if (id === 'mobile-sheet') loadNetworkInfo();
        if (id === 'gh-sheet') {
            $('#gh-auth-result').classList.add('hidden');
            $('#gh-client-id-input').value = state.ghClientId;
        }
        if (id === 'gemini-sheet') {
            renderAiPresets();
            loadProfileIntoEditor(state.aiActiveId || state.aiProfiles[0]?.id);
            requestAnimationFrame(() => syncSegmentedThumb('#ai-provider-group', '#ai-provider-thumb', '.seg-btn.active', { animate: false }));
        }

        const sp = getSheetSpring(id);
        const h = Math.max(300, sheet.offsetHeight || 460);
        sp.set(h);
        applySheetOffset(backdrop, sheet, h);
        requestAnimationFrame(() => {
            sp.to(0, { update: (y) => applySheetOffset(backdrop, sheet, y) });
            if (id !== 'add-modal') backdrop.querySelector('.modal-close')?.focus({ preventScroll: true });
        });
    }

    function closeSheet(id, v0 = 0) {
        const backdrop = $(`#${id}`);
        const sheet = backdrop?.querySelector('.modal-sheet');
        if (!backdrop || !sheet || backdrop.classList.contains('hidden')) return;
        if (id === 'gh-sheet') stopDevicePolling();

        const sp = getSheetSpring(id);
        const h = Math.max(300, sheet.offsetHeight || 460);
        sp.to(h, {
            v0: Math.max(v0, 420),
            update: (y) => applySheetOffset(backdrop, sheet, y),
            done: () => {
                backdrop.classList.add('hidden');
                const opener = sheetOpeners.get(id);
                sheetOpeners.delete(id);
                if (opener?.isConnected) opener.focus({ preventScroll: true });
            },
        });
    }

    function setupSheetDragDismiss() {
        $$('.modal-sheet').forEach((sheet) => {
            const backdrop = sheet.closest('.modal-backdrop');
            if (!backdrop) return;
            const id = backdrop.id;

            let pointerId = null;
            let locked = false;
            let startY = 0;
            let lastY = 0;
            let lastTs = 0;
            let vy = 0;

            sheet.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                const target = e.target instanceof Element ? e.target : null;
                if (!target || target.closest('button, a, input, select, textarea')) return;
                const onHandle = Boolean(target.closest('.modal-handle, .modal-head'));
                if (!onHandle && sheet.scrollTop > 0) return;
                if (!onHandle && sheet.scrollHeight > sheet.clientHeight + 4) return;

                pointerId = e.pointerId;
                locked = false;
                startY = e.clientY;
                lastY = startY;
                lastTs = performance.now();
                vy = 0;
            });

            sheet.addEventListener('pointermove', (e) => {
                if (e.pointerId !== pointerId) return;
                const dy = e.clientY - startY;
                if (!locked) {
                    if (dy > 8) {
                        locked = true;
                        getSheetSpring(id).stop();
                        startY = e.clientY;
                        lastY = e.clientY;
                        lastTs = performance.now();
                        sheet.setPointerCapture?.(e.pointerId);
                    } else if (dy < -8) {
                        pointerId = null;
                        return;
                    }
                }
                if (!locked) return;
                const now = performance.now();
                const dt = Math.max(4, now - lastTs);
                vy = vy * 0.45 + (((e.clientY - lastY) / dt) * 1000) * 0.55;
                lastY = e.clientY;
                lastTs = now;

                const nextY = Math.max(0, e.clientY - startY);
                getSheetSpring(id).set(nextY);
                applySheetOffset(backdrop, sheet, nextY);
            });

            const end = (e) => {
                if (e.pointerId !== pointerId) return;
                const wasLocked = locked;
                pointerId = null;
                locked = false;
                if (!wasLocked) return;

                const sp = getSheetSpring(id);
                if (sp.value > 92 || vy > 520) {
                    closeSheet(id, vy);
                } else {
                    sp.to(0, { v0: vy, update: (y) => applySheetOffset(backdrop, sheet, y) });
                }
            };
            sheet.addEventListener('pointerup', end);
            sheet.addEventListener('pointercancel', end);
        });
    }

    /* ========= Theme Engine (FlClash full settings) ========= */
    function applyTheme() {
        const mode = ['light', 'dark', 'system'].includes(state.themeMode) ? state.themeMode : 'system';
        const accent = ACCENTS.includes(state.accent) ? state.accent : 'coral';
        const colorStyle = COLOR_STYLE_LABELS[state.colorStyle] ? state.colorStyle : 'vivid';
        const prefersDark = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
        const isDark = mode === 'dark' || (mode === 'system' && prefersDark);

        const html = document.documentElement;
        html.setAttribute('data-theme', isDark ? 'dark' : 'light');
        html.setAttribute('data-accent', accent);
        html.setAttribute('data-color-style', colorStyle);
        html.setAttribute('data-pure-black', state.pureBlack ? 'true' : 'false');
        html.setAttribute('data-glass', state.glass);
        html.setAttribute('data-dock', state.dockStyle);
        html.setAttribute('data-tab-anim', state.tabAnim);

        if (accent === 'custom' && /^#[0-9a-f]{6}$/i.test(state.customAccent)) {
            const hex = state.customAccent;
            const lum = hexLuminance(hex);
            html.style.setProperty('--p-seed', !isDark && lum > 0.68 ? darkenHex(hex, 0.72) : hex);
            html.style.setProperty('--p-accent-text', !isDark ? darkenHex(hex, lum > 0.55 ? 0.58 : 0.82) : hex);
            html.style.setProperty('--p-on-accent', isDark && lum > 0.55 ? '#181816' : '#ffffff');
        } else {
            html.style.removeProperty('--p-seed');
            html.style.removeProperty('--p-accent-text');
            html.style.removeProperty('--p-on-accent');
        }

        const customBtn = $('#swatch-custom');
        if (customBtn) {
            const showCustom = accent === 'custom' || Boolean(localStorage.getItem(KEYS.customAccent));
            customBtn.classList.toggle('hidden', !showCustom);
            customBtn.style.setProperty('--sw', state.customAccent);
            customBtn.classList.toggle('swatch-light', hexLuminance(state.customAccent) > 0.68);
        }

        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', isDark ? (state.pureBlack ? '#000000' : '#121212') : '#f6f5f3');

        $$('#theme-mode-group .opt-row').forEach((r) => r.classList.toggle('selected', r.dataset.themeMode === mode));
        $$('#pure-black-group .opt-row').forEach((r) => r.classList.toggle('selected', r.dataset.pure === (state.pureBlack ? '1' : '0')));
        $$('#accent-swatches .swatch[data-accent-pick]').forEach((b) => b.classList.toggle('active', b.dataset.accentPick === accent));
        $$('#dock-style-group .opt-row').forEach((r) => r.classList.toggle('selected', r.dataset.dockStyle === state.dockStyle));
        $$('#tab-anim-group .opt-row').forEach((r) => r.classList.toggle('selected', r.dataset.tabAnim === state.tabAnim));
        $$('#glass-group .opt-row').forEach((r) => r.classList.toggle('selected', r.dataset.glass === state.glass));

        const styleLbl = $('#color-style-label');
        if (styleLbl) styleLbl.textContent = COLOR_STYLE_LABELS[colorStyle];

        requestAnimationFrame(() => {
            applyDockLensProgress(state.pageIndex, 0);
            syncAllThumbs(false);
        });
    }

    function updateAiStatusUI() {
        const dot = $('#ai-status-dot');
        const rowVal = $('#row-ai-value');
        const banner = $('#setup-banner');
        const qaTitle = $('#qa-title');
        const qaInput = $('#qa-input');

        const active = getActiveAiProfile();
        const ready = isProfileReady(active);
        const label = getActiveAiLabel();
        const modelStr = active?.model && active.model !== 'auto' ? active.model : (active?.provider === 'openai' ? '未填模型' : '自动优选');

        dot?.classList.toggle('ready', ready);
        if (rowVal) rowVal.textContent = ready ? `${label} · ${modelStr}` : '去配置';
        banner?.classList.toggle('hidden', ready || state.bannerDismissed);
        if (qaTitle) qaTitle.textContent = ready ? `问问 ${label}` : '问问 AI';
        if (qaInput) qaInput.placeholder = ready ? `说点什么，问问 ${label}...` : '说点什么，问问 AI...';

        updateProfileUI();
        updateCacheStats();
        syncFloatingTranslatePill();
    }

    function updateProfileUI() {
        const avatarImg = $('#profile-avatar-img');
        const monogram = $('#profile-avatar-monogram');
        const nameEl = $('#profile-display-name');
        const subEl = $('#profile-subtitle');
        const rowGhVal = $('#row-gh-value');
        const statRepos = $('#stat-gh-repos');
        const statLabel = $('#stat-gh-label');
        const connectedBox = $('#gh-connected-box');
        const loginBox = $('#gh-login-box');

        if (isGithubConnected()) {
            const u = state.ghUser;
            avatarImg.src = safeUrl(u.avatar);
            avatarImg.classList.remove('hidden');
            monogram.classList.add('hidden');
            nameEl.textContent = u.name || u.login;
            subEl.textContent = u.bio || `@${u.login}${state.ghToken ? ' · 完整授权' : ' · 公开只读'}`;
            if (rowGhVal) rowGhVal.textContent = `@${u.login}`;
            statRepos.textContent = String((u.publicRepos || 0) + (u.ownedPrivateRepos || 0));
            statLabel.textContent = 'GitHub 仓库';

            connectedBox.classList.remove('hidden');
            loginBox.classList.add('hidden');
            $('#gh-connected-avatar').src = safeUrl(u.avatar);
            $('#gh-connected-name').textContent = `${u.name || u.login} (@${u.login})`;
            $('#gh-connected-mode').textContent = state.ghToken
                ? '完整授权 · 双向 Star · 含私有仓库'
                : '公开只读 · 同步公开 Stars 与仓库';
            $('#gh-stat-repos').textContent = String(u.publicRepos || 0);
            $('#gh-stat-following').textContent = String(u.following || 0);
            $('#gh-stat-followers').textContent = String(u.followers || 0);
            $('#gh-quota-note').textContent = u.rateLimitLimit
                ? `GitHub API 剩余额度：${u.rateLimitRemaining} / ${u.rateLimitLimit} 次每小时`
                : '';
        } else {
            avatarImg.classList.add('hidden');
            monogram.classList.remove('hidden');
            nameEl.textContent = '开源小红书';
            subEl.textContent = 'GitHub 发现与多模型 AI 解读';
            if (rowGhVal) rowGhVal.textContent = '未连接';
            statRepos.textContent = '—';
            statLabel.textContent = '仓库';
            connectedBox.classList.add('hidden');
            loginBox.classList.remove('hidden');
        }
    }

    function updateCacheStats() {
        const cardsCount = Object.keys(state.cardCache).length;
        const expCount = Object.keys(state.explainCache).length;
        const notesCount = Object.values(state.notes).filter((n) => n && n.text && n.text.trim()).length;
        const savedCount = Object.keys(state.bookmarks).length;

        const el = $('#cache-stats');
        if (el) el.textContent = `${cardsCount + expCount} 项`;
        const sb = $('#stat-bookmarks');
        if (sb) sb.textContent = String(savedCount);
        const sn = $('#stat-notes');
        if (sn) sn.textContent = String(notesCount);
        const sc = $('#saved-count');
        if (sc) {
            const count = state.savedTab === 'local' ? savedCount : state.saved.repos.length;
            sc.textContent = `${count} 项`;
        }
    }

    /* ========= Multi-AI Profile Manager ========= */
    function renderAiPresets() {
        const container = $('#ai-presets');
        if (!container) return;
        container.innerHTML = AI_PRESETS.map((p) => (
            `<button type="button" class="preset-chip ${state.aiEditorPreset === p.id ? 'selected' : ''}" data-preset-id="${escapeHtml(p.id)}">${escapeHtml(p.label)}</button>`
        )).join('');
    }

    function renderAiProfileList() {
        const listEl = $('#ai-profile-list');
        if (!listEl) return;
        listEl.innerHTML = state.aiProfiles.map((p) => {
            const isActive = p.id === state.aiActiveId;
            const isEditing = p.id === state.aiEditingId;
            const ready = isProfileReady(p);
            const proto = p.provider === 'openai' ? 'OpenAI 兼容' : 'Gemini';
            const modelText = p.model && p.model !== 'auto' ? p.model : (p.provider === 'gemini' ? '自动优选' : '未设模型');
            return `
                <div class="ai-profile-row ${isActive ? 'active' : ''} ${isEditing ? 'editing' : ''}" data-profile-id="${escapeHtml(p.id)}">
                    <span class="ai-profile-dot ${isActive ? 'active' : (ready ? 'ready' : '')}"></span>
                    <div class="ai-profile-info">
                        <strong>${escapeHtml(p.name || proto)}</strong>
                        <span>${escapeHtml(proto)} · ${escapeHtml(modelText)}${ready ? '' : ' · 待填 Key'}</span>
                    </div>
                    <div class="ai-profile-actions">
                        ${isActive ? '<span class="ai-use-badge">使用中</span>' : ''}
                        <button type="button" class="ai-edit-btn" data-edit-profile="${escapeHtml(p.id)}">编辑</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    function syncProviderEditorUI(provider) {
        const normalized = provider === 'openai' ? 'openai' : 'gemini';
        state.aiEditorProvider = normalized;
        $$('#ai-provider-group .seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.aiProvider === normalized));
        requestAnimationFrame(() => syncSegmentedThumb('#ai-provider-group', '#ai-provider-thumb', '.seg-btn.active'));

        const tip = $('#ai-provider-tip');
        const baseLabel = $('#ai-baseurl-label');
        const baseInput = $('#ai-baseurl-input');
        const baseHint = $('#ai-baseurl-hint');
        const keyInput = $('#api-key-input');
        const modelInput = $('#ai-model-input');

        if (normalized === 'gemini') {
            tip.innerHTML = '网页版会员额度不与 API 互通，可前往 <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Google AI Studio 领免费 Key ↗</a>（无需绑卡）。';
            baseLabel.textContent = '中转地址（可选，留空直连官方）';
            baseInput.placeholder = '留空默认 generativelanguage.googleapis.com';
            baseHint.textContent = '一般留空即可；若使用自建 Gemini 反代请填根域名。';
            keyInput.placeholder = '粘贴 AIza... 开头的 Key';
            modelInput.placeholder = '留空或 auto 自动优选最新 Flash-Lite / Flash';
        } else {
            tip.innerHTML = '兼容 <strong>OpenAI 接口格式</strong>：Agnes (<code>agnes-3.0-flash</code> 免费)、DeepSeek、硅基流动、OpenRouter、Kimi、通义、智谱、Ollama 均可直接填入，密钥仅存本机。';
            baseLabel.textContent = 'API 地址 (Base URL)';
            baseInput.placeholder = 'https://apihub.agnes-ai.com/v1';
            baseHint.textContent = '自动补全 /chat/completions 与 /models（地址末尾加 # 可强制按原样拼接）。';
            keyInput.placeholder = '粘贴 sk-... 开头的 Key（本地 Ollama 可留空）';
            modelInput.placeholder = '输入模型 ID，如 agnes-3.0-flash / deepseek-chat';
        }
    }

    function updateModelPickerLabel(currentModel, provider, models = state.aiEditorModels) {
        const lbl = $('#model-picker-label');
        if (!lbl) return;
        const list = Array.isArray(models) ? models : [];
        const clean = String(currentModel || '').trim();
        if (clean && clean !== 'auto') {
            const hit = list.find((m) => m.id === clean);
            lbl.textContent = hit?.displayName && hit.displayName !== hit.id
                ? `${hit.displayName} (${hit.id})`
                : clean;
            return;
        }
        if (provider === 'gemini') {
            lbl.textContent = list.length > 0
                ? `自动优选（已检测 ${list.length} 个模型，点此挑选）`
                : '自动优选（推荐：最新 Flash-Lite / Flash）';
        } else {
            lbl.textContent = list.length > 0
                ? `从已拉取的 ${list.length} 个模型中选择...`
                : '点下方「测试并保存」拉取模型列表';
        }
    }

    function populateModelSelect(models, currentModel, provider) {
        state.aiEditorModels = Array.isArray(models) ? models : [];
        updateModelPickerLabel(currentModel, provider, state.aiEditorModels);
    }

    function renderPickerList(filterText = '') {
        const cfg = state.pickerConfig;
        const listEl = $('#picker-options');
        if (!cfg || !listEl) return;
        const rawTrim = String(filterText || '').trim();
        const q = rawTrim.toLowerCase();
        const items = cfg.options.filter((o) => !q
            || o.title.toLowerCase().includes(q)
            || (o.subtitle || '').toLowerCase().includes(q)
            || String(o.value || '').toLowerCase().includes(q));

        const createItems = [];
        if (cfg.allowCreate && rawTrim.length >= 1 && rawTrim.length <= 12) {
            const exists = cfg.options.some((o) => String(o.value || '').toLowerCase() === q || o.title.toLowerCase() === q);
            if (!exists) {
                createItems.push({
                    value: `__create__:${rawTrim}`,
                    title: `+ 新建并添加「${rawTrim}」`,
                    subtitle: '加入标签词典并立即绑定',
                    badge: '新建',
                    badgeType: 'rec',
                    prose: true,
                });
            }
        }
        const finalItems = createItems.concat(items);

        if (finalItems.length === 0) {
            listEl.innerHTML = '<div class="picker-empty">没有找到匹配的选项</div>';
            return;
        }

        const selectedSet = cfg.selectedValues instanceof Set
            ? cfg.selectedValues
            : Array.isArray(cfg.selectedValues) ? new Set(cfg.selectedValues) : null;
        const checkSvg = '<svg aria-hidden="true" class="opt-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
        listEl.innerHTML = finalItems.map((o) => {
            const selected = selectedSet ? selectedSet.has(o.value) : (o.value === cfg.selectedValue);
            const badgeHtml = o.badge
                ? `<span class="picker-badge ${o.badgeType || ''}">${escapeHtml(o.badge)}</span>`
                : '';
            const subHtml = o.subtitle
                ? `<span class="picker-opt-sub ${o.prose ? 'prose' : ''}">${escapeHtml(o.subtitle)}</span>`
                : '';
            return `
                <button type="button" class="picker-opt press-host ${selected ? 'selected' : ''}" role="option" aria-selected="${selected}" data-picker-val="${escapeHtml(o.value)}">
                    <div class="picker-opt-body">
                        <div class="picker-opt-top">
                            <span class="picker-opt-title">${escapeHtml(o.title)}</span>
                            ${badgeHtml}
                        </div>
                        ${subHtml}
                    </div>
                    ${checkSvg}
                </button>
            `;
        }).join('');
    }

    function openCustomPicker({
        title,
        options,
        selectedValue = '',
        selectedValues = null,
        searchable = false,
        alwaysShowSearch = false,
        allowCreate = false,
        keepOpen = false,
        searchPlaceholder = '搜索...',
        onSelect,
    }) {
        state.pickerConfig = { title, options, selectedValue, selectedValues, allowCreate, keepOpen, onSelect };
        $('#picker-title').textContent = title;
        const searchWrap = $('#picker-search-wrap');
        const searchInput = $('#picker-search-input');
        const showSearch = Boolean(alwaysShowSearch || (searchable && options.length > 6));
        searchWrap.classList.toggle('hidden', !showSearch);
        searchInput.value = '';
        searchInput.placeholder = searchPlaceholder;
        renderPickerList('');
        openSheet('picker-sheet');
        requestAnimationFrame(() => {
            const selectedEl = $('#picker-options .picker-opt.selected');
            selectedEl?.scrollIntoView({ block: 'center', behavior: 'instant' });
        });
    }

    /* ========= v13: Tags, Recommendations & Safe Backup ========= */
    function getRepoTags(fullName) {
        return Array.isArray(state.tags.map[fullName]) ? state.tags.map[fullName] : [];
    }

    function recommendTagsForRepo(repo) {
        if (!repo) return [];
        const fullName = repo.fullName || `${repo.author || ''}/${repo.name || ''}`;
        const out = [];
        const pushTag = (t) => {
            const clean = String(t || '').trim().slice(0, 12);
            if (clean && !out.includes(clean)) out.push(clean);
        };
        const aiTag = state.cardCache[fullName]?.tag;
        if (aiTag && aiTag.trim().length <= 8) pushTag(aiTag);

        const text = `${fullName} ${repo.description || ''} ${(repo.topics || []).join(' ')}`.toLowerCase();
        const lang = String(repo.language || '').toLowerCase();
        if (['typescript', 'javascript', 'vue', 'svelte', 'html', 'css'].includes(lang)) {
            pushTag('前端');
        } else if (lang === 'python' || lang === 'jupyter notebook') {
            pushTag(/\b(llm|agent|ai|gpt|rag|mcp|diffusion)\b/.test(text) ? 'AI工具' : '效率');
        } else if (['go', 'rust', 'c++', 'c', 'java', 'zig'].includes(lang)) {
            pushTag('系统与后端');
        } else if (['swift', 'kotlin', 'dart', 'objective-c'].includes(lang)) {
            pushTag('移动端');
        } else if (['shell', 'dockerfile', 'hcl'].includes(lang)) {
            pushTag('效率');
        }

        if (/(video|music|player|tv|media)/.test(text)) pushTag('影音');
        if (/(proxy|clash|vpn|network)/.test(text)) pushTag('网络工具');
        if (/(crawler|spider|scrape)/.test(text)) pushTag('爬虫');
        if (/(note|markdown|doc|wiki)/.test(text)) pushTag('知识管理');

        return out.slice(0, 3);
    }

    function buildTagPickerOptions(repo) {
        const fullName = repo.fullName || `${repo.author}/${repo.name}`;
        const bound = getRepoTags(fullName);
        const boundSet = new Set(bound);
        const recs = recommendTagsForRepo(repo);
        const recSet = new Set(recs);
        const ordered = [];
        const seenNames = new Set();
        const addOpt = (name, badge = '', badgeType = '') => {
            if (!name || seenNames.has(name)) return;
            seenNames.add(name);
            ordered.push({ value: name, title: name, badge, badgeType, prose: true });
        };
        for (const t of bound) addOpt(t, '已绑定', 'stable');
        for (const t of recs) if (!boundSet.has(t)) addOpt(t, '推荐', 'rec');
        for (const t of state.tags.custom) if (!boundSet.has(t) && !recSet.has(t)) addOpt(t);
        return { ordered, boundSet };
    }

    function openTagPickerForRepo(repo) {
        if (!repo) return;
        const fullName = repo.fullName || `${repo.author}/${repo.name}`;
        const syncPickerState = () => {
            const { ordered, boundSet } = buildTagPickerOptions(repo);
            if (state.pickerConfig) {
                state.pickerConfig.options = ordered;
                state.pickerConfig.selectedValues = boundSet;
            }
            return { ordered, boundSet };
        };
        const { ordered, boundSet } = buildTagPickerOptions(repo);
        openCustomPicker({
            title: `给 ${repo.name || fullName} 打标签`,
            options: ordered,
            selectedValues: boundSet,
            alwaysShowSearch: true,
            allowCreate: true,
            keepOpen: true,
            searchPlaceholder: '搜索或输入新标签（1~12 字）',
            onSelect: (val) => {
                let tagName = val;
                const isCreate = val.startsWith('__create__:');
                if (isCreate) {
                    tagName = val.slice('__create__:'.length).trim().slice(0, 12);
                    if (!tagName) return;
                    if (!state.tags.custom.includes(tagName)) {
                        if (state.tags.custom.length >= 30) {
                            showToast('全局标签已达 30 个上限', { type: 'err' });
                            return;
                        }
                        state.tags.custom.push(tagName);
                    }
                }
                const list = [...getRepoTags(fullName)];
                const idx = list.indexOf(tagName);
                if (idx >= 0 && !isCreate) {
                    list.splice(idx, 1);
                } else if (idx < 0) {
                    if (list.length >= 5) {
                        showToast('单个项目最多绑定 5 个标签', { type: 'err' });
                        return;
                    }
                    list.push(tagName);
                    if (!state.tags.custom.includes(tagName) && state.tags.custom.length < 30) {
                        state.tags.custom.push(tagName);
                    }
                }
                if (list.length > 0) state.tags.map[fullName] = list;
                else delete state.tags.map[fullName];
                saveTagsStore();
                syncPickerState();
                const searchInput = $('#picker-search-input');
                if (isCreate && searchInput) searchInput.value = '';
                renderPickerList(searchInput?.value || '');
                renderSavedTagBar();
                if (state.savedTab !== 'following' && state.pageIndex === 2) applySavedFiltersAndRender();
                if (state.activeRepo?.fullName === fullName) renderDetailHealthStrip(state.activeRepo);
                showToast(idx >= 0 && !isCreate ? `已移除标签「${tagName}」` : `已打标签「${tagName}」`, { type: 'ok', duration: 1800 });
            },
        });
    }

    function openCreateGlobalTagPicker() {
        const options = state.tags.custom.map((t) => ({ value: t, title: t, subtitle: '点击即可筛选该标签', prose: true }));
        openCustomPicker({
            title: '新建或切换标签',
            options,
            selectedValue: state.savedActiveTag,
            alwaysShowSearch: true,
            allowCreate: true,
            searchPlaceholder: '输入新标签名（1~12 字）',
            onSelect: (val) => {
                let tagName = val;
                if (val.startsWith('__create__:')) {
                    tagName = val.slice('__create__:'.length).trim().slice(0, 12);
                    if (!tagName) return;
                    if (!state.tags.custom.includes(tagName)) {
                        if (state.tags.custom.length >= 30) {
                            showToast('全局标签已达 30 个上限', { type: 'err' });
                            return;
                        }
                        state.tags.custom.push(tagName);
                        saveTagsStore();
                        showToast(`已新建标签「${tagName}」`, { type: 'ok' });
                    }
                }
                state.savedActiveTag = tagName;
                renderSavedTagBar();
                applySavedFiltersAndRender();
            },
        });
    }

    function exportBackupJson() {
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const dateStr = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
        // 严格白名单：仅导出收藏、标签、笔记，绝不含 API Key / GitHub PAT
        const payload = {
            app: 'gitnote-mobile',
            schemaVersion: 1,
            exportedAt: now.toISOString(),
            data: {
                bookmarks: state.bookmarks || {},
                notes: state.notes || {},
                tags: state.tags || { version: 1, map: {}, custom: DEFAULT_TAGS },
            },
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `gitnote-backup-${dateStr}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast(`已导出 ${Object.keys(payload.data.bookmarks).length} 条收藏与笔记`, { type: 'ok' });
    }

    async function handleBackupImportFile(file) {
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
            showToast('备份文件超过 2MB 上限', { type: 'err' });
            return;
        }
        try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            if (!parsed || parsed.app !== 'gitnote-mobile' || parsed.schemaVersion !== 1 || typeof parsed.data !== 'object' || !parsed.data) {
                showToast('无效的 GitNote 备份文件格式', { type: 'err' });
                return;
            }
            let bmMerged = 0;
            let noteMerged = 0;
            let tagMerged = 0;

            const inBm = parsed.data.bookmarks;
            if (inBm && typeof inBm === 'object') {
                for (const [k, item] of Object.entries(inBm)) {
                    if (!item || typeof item !== 'object') continue;
                    const cur = state.bookmarks[k];
                    if (!cur || (Number(item.savedAt) || 0) >= (Number(cur.savedAt) || 0)) {
                        state.bookmarks[k] = { ...item, fullName: item.fullName || k };
                        bmMerged += 1;
                    }
                }
                saveJson(KEYS.bookmarks, state.bookmarks);
            }

            const inNotes = parsed.data.notes;
            if (inNotes && typeof inNotes === 'object') {
                for (const [k, item] of Object.entries(inNotes)) {
                    if (!item || typeof item !== 'object' || typeof item.text !== 'string') continue;
                    const cur = state.notes[k];
                    if (!cur || (Number(item.updatedAt) || 0) >= (Number(cur.updatedAt) || 0)) {
                        state.notes[k] = { text: item.text, updatedAt: Number(item.updatedAt) || Date.now() };
                        noteMerged += 1;
                    }
                }
                saveJson(KEYS.notes, state.notes);
            }

            const inTags = parsed.data.tags;
            if (inTags && typeof inTags === 'object') {
                if (Array.isArray(inTags.custom)) {
                    for (const t of inTags.custom) {
                        const clean = String(t || '').trim().slice(0, 12);
                        if (clean && !state.tags.custom.includes(clean) && state.tags.custom.length < 30) {
                            state.tags.custom.push(clean);
                        }
                    }
                }
                if (inTags.map && typeof inTags.map === 'object') {
                    for (const [k, arr] of Object.entries(inTags.map)) {
                        if (!Array.isArray(arr)) continue;
                        const cur = getRepoTags(k);
                        const merged = [...new Set([...cur, ...arr.map((t) => String(t || '').trim().slice(0, 12)).filter(Boolean)])].slice(0, 5);
                        if (merged.length > 0) {
                            state.tags.map[k] = merged;
                            tagMerged += 1;
                        }
                    }
                }
                saveTagsStore();
            }

            renderSavedTagBar();
            if (state.savedTab !== 'following') applySavedFiltersAndRender();
            updateCacheStats();
            showToast(`已安全合并：${bmMerged} 收藏 · ${noteMerged} 笔记 · ${tagMerged} 标签`, { type: 'ok', duration: 3200 });
        } catch {
            showToast('解析备份 JSON 失败，请检查文件', { type: 'err' });
        }
    }

    function openBackupPicker() {
        openCustomPicker({
            title: '数据备份与恢复',
            options: [
                {
                    value: 'export',
                    title: '导出备份 JSON',
                    subtitle: '仅含收藏 / 标签 / 笔记，严格不含 API Key 与 GitHub 凭证',
                    badge: '安全',
                    badgeType: 'stable',
                    prose: true,
                },
                {
                    value: 'import',
                    title: '导入并安全合并 JSON',
                    subtitle: '保留较新时间戳的收藏与笔记，标签自动去重合并（<= 2MB）',
                    prose: true,
                },
            ],
            onSelect: (val) => {
                if (val === 'export') {
                    exportBackupJson();
                } else if (val === 'import') {
                    const input = $('#backup-import-input');
                    if (input) {
                        input.value = '';
                        input.click();
                    }
                }
            },
        });
    }

    function openModelPicker() {
        const provider = state.aiEditorProvider === 'openai' ? 'openai' : 'gemini';
        const models = Array.isArray(state.aiEditorModels) && state.aiEditorModels.length > 0
            ? state.aiEditorModels
            : (provider === 'gemini' ? [
                { id: 'gemini-2.5-flash-lite', displayName: 'Gemini 2.5 Flash-Lite' },
                { id: 'gemini-3.1-flash-lite', displayName: 'Gemini 3.1 Flash Lite' },
                { id: 'gemini-2.5-flash', displayName: 'Gemini 2.5 Flash' },
                { id: 'gemini-3.5-flash-lite', displayName: 'Gemini 3.5 Flash Lite' },
                { id: 'gemini-3.5-flash', displayName: 'Gemini 3.5 Flash' },
            ] : []);
        if (provider !== 'gemini' && models.length === 0) {
            showToast('先点下方「测试并保存」拉取模型列表');
            return;
        }
        const currentRaw = $('#ai-model-input').value.trim();
        const selectedValue = currentRaw || (provider === 'gemini' ? 'auto' : '');

        const options = [];
        if (provider === 'gemini') {
            options.push({
                value: 'auto',
                title: '自动优选（智能回退防 503）',
                subtitle: '自动挑最稳 Flash-Lite / Flash，拥堵时自动切换',
                badge: '推荐',
                badgeType: 'rec',
                prose: true,
            });
        }
        for (const m of models) {
            const id = m.id;
            const lower = id.toLowerCase();
            let badge = '';
            let badgeType = '';
            if (/preview|exp/i.test(lower)) {
                badge = '预览';
            } else if (/2\.5-flash-lite|3\.1-flash-lite|flash-lite/.test(lower)) {
                badge = '稳且快';
                badgeType = 'stable';
            } else if (/2\.5-flash|3\.5-flash|deepseek-chat|agnes-3\.0-flash/.test(lower)) {
                badge = '均衡';
                badgeType = 'rec';
            }
            options.push({
                value: id,
                title: m.displayName && m.displayName !== id ? m.displayName : id,
                subtitle: id,
                badge,
                badgeType,
                prose: false,
            });
        }

        openCustomPicker({
            title: provider === 'gemini' ? '选择 Gemini 模型' : '选择 AI 模型',
            options,
            selectedValue,
            searchable: true,
            searchPlaceholder: '搜索模型名，如 2.5 / flash / lite...',
            onSelect: (val) => {
                if (val === 'auto') $('#ai-model-input').value = '';
                else $('#ai-model-input').value = val;
                updateModelPickerLabel(val, provider, models);
            },
        });
    }

    function loadProfileIntoEditor(profileId) {
        const profile = state.aiProfiles.find((p) => p.id === profileId);
        if (!profile) {
            state.aiEditingId = '';
            state.aiEditorPreset = 'custom';
            $('#ai-name-input').value = '';
            $('#ai-baseurl-input').value = '';
            $('#api-key-input').value = '';
            $('#ai-model-input').value = '';
            syncProviderEditorUI('openai');
            populateModelSelect([], '', 'openai');
            $('#btn-delete-ai').classList.add('hidden');
            $('#key-test-result').classList.add('hidden');
            renderAiProfileList();
            renderAiPresets();
            return;
        }
        state.aiEditingId = profile.id;
        state.aiEditorPreset = '';
        $('#ai-name-input').value = profile.name || '';
        $('#ai-baseurl-input').value = profile.baseUrl || '';
        $('#api-key-input').value = profile.apiKey || '';
        $('#ai-model-input').value = profile.provider === 'gemini' && profile.model === 'auto' ? '' : (profile.model || '');
        syncProviderEditorUI(profile.provider || 'gemini');
        populateModelSelect(profile.cachedModels || [], profile.model || '', profile.provider || 'gemini');
        $('#btn-delete-ai').classList.toggle('hidden', state.aiProfiles.length <= 1);
        $('#key-test-result').classList.add('hidden');
        renderAiProfileList();
        renderAiPresets();
    }

    function applyAiPreset(presetId) {
        const preset = AI_PRESETS.find((p) => p.id === presetId);
        if (!preset) return;
        state.aiEditingId = '';
        state.aiEditorPreset = preset.id;
        $('#ai-name-input').value = preset.name;
        $('#ai-baseurl-input').value = preset.baseUrl;
        $('#api-key-input').value = '';
        $('#ai-model-input').value = preset.provider === 'gemini' ? '' : preset.model;
        syncProviderEditorUI(preset.provider);
        populateModelSelect([], preset.model, preset.provider);
        $('#btn-delete-ai').classList.add('hidden');
        $('#key-test-result').classList.add('hidden');
        renderAiProfileList();
        renderAiPresets();
        if (preset.provider === 'openai' && preset.id !== 'ollama') $('#api-key-input').focus();
    }

    function switchActiveAiProfile(profileId) {
        const profile = state.aiProfiles.find((p) => p.id === profileId);
        if (!profile) return;
        state.aiActiveId = profile.id;
        persistAiProfiles();
        updateAiStatusUI();
        renderAiProfileList();
        showToast(`已切换至 ${profile.name}`);
        if (state.autoTranslate) scanVisibleCardsForTranslation();
    }

    function showAiResult(type, msg) {
        const el = $('#key-test-result');
        el.className = `status-banner ${type}`;
        el.textContent = msg;
        el.classList.remove('hidden');
    }

    function collectEditorProfile() {
        const provider = state.aiEditorProvider === 'openai' ? 'openai' : 'gemini';
        const baseUrl = $('#ai-baseurl-input').value.trim();
        const apiKey = $('#api-key-input').value.trim();
        const rawModel = $('#ai-model-input').value.trim();
        const model = provider === 'gemini' ? (rawModel || 'auto') : rawModel;
        const name = $('#ai-name-input').value.trim() || (provider === 'gemini' ? 'Gemini' : (model || '自定义 AI'));
        return { name, provider, baseUrl, apiKey, model };
    }

    function commitProfile(draft, cachedModels = null, activate = true) {
        let target = state.aiProfiles.find((p) => p.id === state.aiEditingId);
        if (target) {
            target.name = draft.name;
            target.provider = draft.provider;
            target.baseUrl = draft.baseUrl;
            target.apiKey = draft.apiKey;
            target.model = draft.model;
            if (Array.isArray(cachedModels)) target.cachedModels = cachedModels;
        } else {
            target = {
                id: genId(),
                name: draft.name,
                provider: draft.provider,
                baseUrl: draft.baseUrl,
                apiKey: draft.apiKey,
                model: draft.model,
                cachedModels: Array.isArray(cachedModels) ? cachedModels : [],
            };
            state.aiProfiles.push(target);
            state.aiEditingId = target.id;
        }
        if (activate) state.aiActiveId = target.id;
        state.aiEditorPreset = '';
        persistAiProfiles();
        updateAiStatusUI();
        renderAiProfileList();
        renderAiPresets();
        $('#btn-delete-ai').classList.toggle('hidden', state.aiProfiles.length <= 1);
        return target;
    }

    async function saveAiProfile({ testFirst = false } = {}) {
        const draft = collectEditorProfile();
        if (draft.provider === 'openai' && !draft.baseUrl) return showAiResult('err', '请先填写 OpenAI 兼容接口的 Base URL');
        if (!draft.apiKey && !(draft.provider === 'openai' && isLocalBaseUrl(draft.baseUrl))) return showAiResult('err', '请先粘贴 API Key');

        if (!testFirst) {
            if (draft.provider === 'openai' && !draft.model) return showAiResult('err', '请填写模型 ID（或点「测试并保存」自动拉取）');
            const saved = commitProfile(draft, null, true);
            showAiResult('ok', `已保存并启用「${saved.name}」`);
            showToast(`已切换至 ${saved.name}`);
            return;
        }

        const btn = $('#btn-test-key');
        btn.disabled = true;
        btn.textContent = '测试中...';
        $('#key-test-result').classList.add('hidden');
        try {
            const headers = { 'Content-Type': 'application/json', 'X-AI-Provider': draft.provider };
            if (draft.apiKey) {
                headers['X-AI-Api-Key'] = draft.apiKey;
                if (draft.provider === 'gemini') headers['X-Gemini-Api-Key'] = draft.apiKey;
            }
            if (draft.baseUrl) headers['X-AI-Base-Url'] = draft.baseUrl;

            const res = await fetch('/api/models', {
                method: 'POST',
                headers,
                body: JSON.stringify({ forceRefresh: true, model: draft.model === 'auto' ? '' : draft.model }),
            });
            const data = await res.json();
            if (!res.ok || !data.ok) throw new Error(data.error || '连接失败');

            const models = Array.isArray(data.models) ? data.models : [];
            if (draft.provider === 'openai' && !draft.model && data.recommendedModel) {
                draft.model = data.recommendedModel;
                $('#ai-model-input').value = draft.model;
            }
            const saved = commitProfile(draft, models, true);
            populateModelSelect(models, saved.model, saved.provider);
            const rec = saved.model === 'auto' ? (data.recommendedModel || 'auto') : (saved.model || data.recommendedModel);
            const note = data.verifiedByPing ? '对话连通验证成功' : `检测到 ${models.length} 个模型`;
            showAiResult('ok', `已连接「${saved.name}」· ${note} · 当前：${rec}`);
            showToast(`${saved.name} 已就绪`);
        } catch (err) {
            showAiResult('err', err.message || '连接测试失败');
        } finally {
            btn.disabled = false;
            btn.textContent = '测试并保存';
        }
    }

    function deleteEditingAiProfile() {
        if (state.aiProfiles.length <= 1) return;
        const idx = state.aiProfiles.findIndex((p) => p.id === state.aiEditingId);
        if (idx < 0) return;
        const removed = state.aiProfiles.splice(idx, 1)[0];
        if (state.aiActiveId === removed.id) state.aiActiveId = state.aiProfiles[0].id;
        persistAiProfiles();
        loadProfileIntoEditor(state.aiActiveId);
        updateAiStatusUI();
        showAiResult('ok', `已删除「${removed.name}」`);
        showToast('已删除配置');
    }

    function getRepoHealth(pushedAt) {
        if (!pushedAt) return null;
        const ts = Date.parse(pushedAt);
        if (!Number.isFinite(ts)) return null;
        const days = Math.max(0, (Date.now() - ts) / 86400000);
        if (days <= 30) return { level: 'active', label: '活跃' };
        if (days <= 180) return { level: 'mid', label: '维护中' };
        if (days > 365) return { level: 'stale', label: '长期未更' };
        return null;
    }

    /* ========= Waterfall Cards (4 Xiaohongshu Editorial Cover Variants) ========= */
    function buildCardHtml(repo, staggerIdx = 0, orderIdx = 0) {
        const fullName = repo.fullName || `${repo.author}/${repo.name}`;
        const cardAi = state.cardCache[fullName];
        const saved = Boolean(state.bookmarks[fullName]);
        const isSeen = Boolean(state.seen[fullName]);
        const hasNote = Boolean(state.notes[fullName]?.text?.trim());
        const height = getCoverHeight(repo, orderIdx);
        const langColor = repo.languageColor || '#FF2442';
        const displayTitle = cardAi?.xhsTitle || repo.description || fullName;
        const hook = cardAi?.hook || '';
        const tagHtml = cardAi?.tag ? `<span class="note-title-tag">${escapeHtml(cardAi.tag)}</span>` : '';
        const aiMiniBadge = cardAi ? '<span class="ai-mini-badge">AI</span>' : '';
        const noteDot = hasNote ? `<span class="card-note-dot" title="有私人笔记" aria-label="有私人笔记">${NOTE_ICON_SVG}</span>` : '';
        const seenTag = isSeen ? '<span class="card-seen-tag">已看</span>' : '';
        const health = getRepoHealth(repo.pushedAt);
        const healthDot = health ? `<span class="gn-card-health" title="${escapeHtml(health.label)}"><span class="gn-health-dot ${health.level}" aria-hidden="true"></span></span>` : '';
        const spikeLabel = repo.isPrivate ? '私有' : (repo.starsToday || '热门');

        const coverVariant = XHS_COVER_PATTERN[Math.abs(orderIdx) % XHS_COVER_PATTERN.length];
        let coverStyleAttr = `min-height:${height}px; --lang-color:${escapeHtml(langColor)}`;
        if (coverVariant === 'cover-bold') {
            const pal = XHS_BOLD_PALETTES[hashString(fullName) % XHS_BOLD_PALETTES.length];
            coverStyleAttr += `; --c-from:${pal[0]}; --c-to:${pal[1]}`;
        }
        const coverOrnament = coverVariant === 'cover-terminal'
            ? '<span class="term-dots" aria-hidden="true"><i></i><i></i><i></i></span>'
            : coverVariant === 'cover-split'
                ? '<span class="cover-split-rule" aria-hidden="true"></span>'
                : '';
        const coverWatermark = coverVariant === 'cover-split' && repo.stars
            ? `<span class="cover-watermark" aria-hidden="true">${escapeHtml(repo.stars)}</span>`
            : '';

        return `
            <article class="note-card ${isSeen ? 'is-seen' : ''}" tabindex="0" style="--i:${staggerIdx}" data-fullname="${escapeHtml(fullName)}">
                <div class="note-cover ${coverVariant}" style="${coverStyleAttr}">
                    ${coverWatermark}
                    <div class="cover-overlay-top">
                        <span class="lang-badge">
                            <span class="lang-dot" style="background:${escapeHtml(langColor)}"></span>
                            <span class="lang-label">${escapeHtml(repo.language || '开源')}</span>
                        </span>
                        <span class="spike-badge">${escapeHtml(spikeLabel)}</span>
                    </div>
                    <div class="cover-center">
                        ${coverOrnament}
                        <div class="cover-repo-name">${escapeHtml(repo.name)}</div>
                        ${hook ? `<div class="cover-hook">${escapeHtml(hook)}</div>` : ''}
                    </div>
                    <div class="cover-bottom">
                        <span class="cover-full-name">${escapeHtml(fullName)}</span>
                        ${aiMiniBadge}
                    </div>
                </div>
                <div class="note-info">
                    <h3 class="note-title">${tagHtml}${escapeHtml(displayTitle)}</h3>
                    <div class="note-foot">
                        <div class="note-author">
                            <img src="${escapeHtml(safeUrl(repo.avatar))}" alt="" loading="lazy" data-initial="${escapeHtml((repo.author || 'G').slice(0, 1))}" />
                            <span>${escapeHtml(repo.author)}</span>
                            ${healthDot}
                            ${seenTag}
                            ${noteDot}
                        </div>
                        <button class="card-like-btn hit-44 ${saved ? 'saved' : ''}" type="button" data-action="save" data-fullname="${escapeHtml(fullName)}" aria-label="收藏 ${escapeHtml(repo.name)}" aria-pressed="${saved}">
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20l-1.2-1.1C5.7 14.3 2.5 11.4 2.5 7.8 2.5 5 4.7 2.8 7.5 2.8c1.6 0 3.1.8 4.5 2 1.4-1.2 2.9-2 4.5-2 2.8 0 5 2.2 5 5 0 3.6-3.2 6.5-8.3 11.1L12 20z"/></svg>
                            <span>${escapeHtml(repo.stars || '0')}</span>
                        </button>
                    </div>
                </div>
            </article>
        `;
    }

    function findRepoByFullName(fullName) {
        return state.discover.repos.find((r) => r.fullName === fullName)
            || state.search.repos.find((r) => r.fullName === fullName)
            || state.saved.repos.find((r) => r.fullName === fullName)
            || state.bookmarks[fullName]
            || null;
    }

    function updateCardInPlace(fullName) {
        const repo = findRepoByFullName(fullName);
        if (!repo) return;
        const cardAi = state.cardCache[fullName];
        const saved = Boolean(state.bookmarks[fullName]);
        const isSeen = Boolean(state.seen[fullName]);
        const hasNote = Boolean(state.notes[fullName]?.text?.trim());
        const els = $$(`.note-card[data-fullname="${CSS.escape(fullName)}"]`);
        for (const el of els) {
            el.classList.toggle('is-seen', isSeen);
            const titleEl = el.querySelector('.note-title');
            if (titleEl && cardAi?.xhsTitle) {
                titleEl.innerHTML = `${cardAi.tag ? `<span class="note-title-tag">${escapeHtml(cardAi.tag)}</span>` : ''}${escapeHtml(cardAi.xhsTitle)}`;
            }
            const hookEl = el.querySelector('.cover-hook');
            if (cardAi?.hook) {
                if (hookEl) hookEl.textContent = cardAi.hook;
                else el.querySelector('.cover-center')?.insertAdjacentHTML('beforeend', `<div class="cover-hook">${escapeHtml(cardAi.hook)}</div>`);
            }
            const bottom = el.querySelector('.cover-bottom');
            if (bottom && cardAi && !bottom.querySelector('.ai-mini-badge')) {
                bottom.insertAdjacentHTML('beforeend', '<span class="ai-mini-badge">AI</span>');
            }
            const authorWrap = el.querySelector('.note-author');
            if (authorWrap) {
                const existingSeen = authorWrap.querySelector('.card-seen-tag');
                if (isSeen && !existingSeen) {
                    authorWrap.insertAdjacentHTML('beforeend', '<span class="card-seen-tag">已看</span>');
                } else if (!isSeen && existingSeen) {
                    existingSeen.remove();
                }
                const existingDot = authorWrap.querySelector('.card-note-dot');
                if (hasNote && !existingDot) {
                    authorWrap.insertAdjacentHTML('beforeend', `<span class="card-note-dot" title="有私人笔记" aria-label="有私人笔记">${NOTE_ICON_SVG}</span>`);
                } else if (!hasNote && existingDot) {
                    existingDot.remove();
                }
            }
            const likeBtn = el.querySelector('.card-like-btn');
            if (likeBtn) {
                likeBtn.classList.toggle('saved', saved);
                likeBtn.setAttribute('aria-pressed', String(saved));
            }
        }
    }

    function renderSkeletons(leftEl, rightEl) {
        const skel = (h) => `
            <div class="skeleton-card">
                <div class="shimmer skel-img" style="height:${h}px"></div>
                <div class="shimmer skel-line"></div>
                <div class="shimmer skel-line short"></div>
            </div>
        `;
        leftEl.innerHTML = skel(162) + skel(196) + skel(158);
        rightEl.innerHTML = skel(192) + skel(156) + skel(184);
    }

    function renderMasonry(repos, leftEl, rightEl, append = false) {
        if (!append) {
            leftEl.innerHTML = '';
            rightEl.innerHTML = '';
        }
        const baseCount = append ? (leftEl.children.length + rightEl.children.length) : 0;
        let leftH = leftEl.offsetHeight || 0;
        let rightH = rightEl.offsetHeight || 0;
        const fragL = document.createDocumentFragment();
        const fragR = document.createDocumentFragment();

        repos.forEach((repo, i) => {
            const orderIdx = baseCount + i;
            const estH = getCoverHeight(repo, orderIdx) + 80;
            const tpl = document.createElement('template');
            tpl.innerHTML = buildCardHtml(repo, Math.min(i, 7), orderIdx).trim();
            const cardEl = tpl.content.firstElementChild;
            if (leftH <= rightH) {
                fragL.appendChild(cardEl);
                leftH += estH;
            } else {
                fragR.appendChild(cardEl);
                rightH += estH;
            }
        });
        leftEl.appendChild(fragL);
        rightEl.appendChild(fragR);
        observeContainerCards(leftEl, rightEl);
    }

    /* ========= Discover Feed ========= */
    function getDiscoverLabel() {
        if (state.channel === 'discover') {
            const sinceText = state.since === 'weekly' ? '本周热榜' : state.since === 'monthly' ? '本月精选' : '今日飙升';
            return `${sinceText}${state.language ? ' · ' + state.language : ''}`;
        }
        if (state.channel === 'latest') return `最新活跃${state.latestLang ? ' · ' + state.latestLang : ''}`;
        return state.topicQuery.label;
    }

    async function fetchDiscoverFeed({ append = false } = {}) {
        const d = state.discover;
        if (append && (d.loading || d.loadingMore || !d.hasMore)) return;

        const leftEl = $('#discover-left');
        const rightEl = $('#discover-right');
        const errEl = $('#discover-error');
        const loadingMoreEl = $('#discover-loading-more');
        const moreErrEl = $('#discover-more-error');
        const endText = $('#discover-end');
        const metaText = $('#discover-meta');

        errEl.classList.add('hidden');
        moreErrEl.classList.add('hidden');
        endText.classList.add('hidden');

        if (append) {
            d.loadingMore = true;
            d.page += 1;
            loadingMoreEl.classList.remove('hidden');
        } else {
            d.loading = true;
            d.loadingMore = false;
            d.page = 1;
            d.hasMore = false;
            d.repos = [];
            loadingMoreEl.classList.add('hidden');
            renderSkeletons(leftEl, rightEl);
            $('#discover-scroll').scrollTop = 0;
        }

        const params = new URLSearchParams({ page: String(d.page) });
        const label = getDiscoverLabel();
        if (state.channel === 'discover') {
            params.set('since', state.since);
            if (state.language) params.set('language', state.language);
        } else if (state.channel === 'latest') {
            params.set('mode', 'latest');
            if (state.latestLang) params.set('language', state.latestLang);
        } else {
            if (state.topicQuery.topic) params.set('topic', state.topicQuery.topic);
            if (state.topicQuery.q) params.set('q', state.topicQuery.q);
        }

        if (!append) metaText.textContent = `加载 ${label}...`;
        if (!append && discoverAbort) discoverAbort.abort();
        const ctrl = new AbortController();
        if (!append) discoverAbort = ctrl;
        const mySeq = ++discoverSeq;

        try {
            const res = await fetch(`/api/trending?${params.toString()}`, { headers: ghReadHeaders(), signal: ctrl.signal });
            const data = await res.json();
            if (mySeq !== discoverSeq) return;
            if (!res.ok) throw new Error(data.error || '加载失败');

            const fetched = Array.isArray(data.repos) ? data.repos : [];
            const existing = new Set(d.repos.map((r) => r.fullName));
            const uniqueNew = fetched.filter((r) => !existing.has(r.fullName));
            d.repos = append ? d.repos.concat(uniqueNew) : uniqueNew;
            d.hasMore = Boolean(data.hasMore);
            d.lastLoadAt = Date.now();

            if (!append && d.repos.length === 0) {
                leftEl.innerHTML = '';
                rightEl.innerHTML = '';
                errEl.classList.remove('hidden');
                $('#discover-error-text').textContent = '没找到匹配的项目';
                metaText.textContent = `${label} · 0 项`;
                return;
            }

            const toRender = state.hideSeen ? uniqueNew.filter((r) => !state.seen[r.fullName]) : uniqueNew;
            if (toRender.length > 0) renderMasonry(toRender, leftEl, rightEl, append);
            const visibleCount = state.hideSeen ? d.repos.filter((r) => !state.seen[r.fullName]).length : d.repos.length;
            metaText.textContent = state.hideSeen ? `${label} · 未看 ${visibleCount}/${d.repos.length}` : `${label} · ${d.repos.length} 项`;
            if (!d.hasMore) endText.classList.remove('hidden');
            if (toRender.length > 0 && isAiReady() && state.autoTranslate) {
                enqueueTranslation(toRender.slice(0, 10));
            }
            syncFloatingTranslatePill();
            if (state.hideSeen && visibleCount < 6 && d.hasMore && !d.loadingMore) {
                setTimeout(() => {
                    if (state.hideSeen && !d.loading && !d.loadingMore && d.hasMore) {
                        fetchDiscoverFeed({ append: true });
                    }
                }, 120);
            }
        } catch (err) {
            if (err?.name === 'AbortError' || mySeq !== discoverSeq) return;
            if (append) {
                d.page = Math.max(1, d.page - 1);
                $('#discover-more-error-text').textContent = err.message || '加载失败';
                moreErrEl.classList.remove('hidden');
            } else {
                leftEl.innerHTML = '';
                rightEl.innerHTML = '';
                errEl.classList.remove('hidden');
                $('#discover-error-text').textContent = err.message || '网络异常，请重试';
                metaText.textContent = '加载失败';
            }
        } finally {
            if (mySeq === discoverSeq) {
                d.loading = false;
                d.loadingMore = false;
                loadingMoreEl.classList.add('hidden');
            }
        }
    }

    /* ========= Search Feed ========= */
    async function fetchSearchFeed({ append = false } = {}) {
        const s = state.search;
        if (append && (s.loading || s.loadingMore || !s.hasMore)) return;

        const leftEl = $('#search-left');
        const rightEl = $('#search-right');
        const errEl = $('#search-error');
        const loadingMoreEl = $('#search-loading-more');
        const moreErrEl = $('#search-more-error');
        const endText = $('#search-end');
        const metaText = $('#search-meta');

        errEl.classList.add('hidden');
        moreErrEl.classList.add('hidden');
        endText.classList.add('hidden');

        if (append) {
            s.loadingMore = true;
            s.page += 1;
            loadingMoreEl.classList.remove('hidden');
        } else {
            s.loaded = true;
            s.loading = true;
            s.loadingMore = false;
            s.page = 1;
            s.hasMore = false;
            s.repos = [];
            loadingMoreEl.classList.add('hidden');
            renderSkeletons(leftEl, rightEl);
            $('#search-scroll').scrollTop = 0;
        }

        const kw = s.query.trim();
        const params = new URLSearchParams({ page: String(s.page) });
        if (kw) params.set('q', kw);
        else params.set('since', 'daily');
        const label = kw ? `搜索 “${kw}”` : '今日热门';

        if (!append) metaText.textContent = `加载 ${label}...`;
        if (!append && searchAbort) searchAbort.abort();
        const ctrl = new AbortController();
        if (!append) searchAbort = ctrl;
        const mySeq = ++searchSeq;

        try {
            const res = await fetch(`/api/trending?${params.toString()}`, { headers: ghReadHeaders(), signal: ctrl.signal });
            const data = await res.json();
            if (mySeq !== searchSeq) return;
            if (!res.ok) throw new Error(data.error || '搜索失败');

            const fetched = Array.isArray(data.repos) ? data.repos : [];
            const existing = new Set(s.repos.map((r) => r.fullName));
            const uniqueNew = fetched.filter((r) => !existing.has(r.fullName));
            s.repos = append ? s.repos.concat(uniqueNew) : uniqueNew;
            s.hasMore = Boolean(data.hasMore);
            s.lastLoadAt = Date.now();

            if (!append && s.repos.length === 0) {
                leftEl.innerHTML = '';
                rightEl.innerHTML = '';
                errEl.classList.remove('hidden');
                $('#search-error-text').textContent = '没找到匹配的项目，换个关键词试试';
                metaText.textContent = `${label} · 0 项`;
                return;
            }

            if (uniqueNew.length > 0) renderMasonry(uniqueNew, leftEl, rightEl, append);
            metaText.textContent = `${label} · ${s.repos.length} 项`;
            if (!s.hasMore) endText.classList.remove('hidden');
            if (uniqueNew.length > 0 && isAiReady() && state.autoTranslate) {
                enqueueTranslation(uniqueNew.slice(0, 10));
            }
            syncFloatingTranslatePill();
        } catch (err) {
            if (err?.name === 'AbortError' || mySeq !== searchSeq) return;
            if (append) {
                s.page = Math.max(1, s.page - 1);
                $('#search-more-error-text').textContent = err.message || '加载失败';
                moreErrEl.classList.remove('hidden');
            } else {
                leftEl.innerHTML = '';
                rightEl.innerHTML = '';
                errEl.classList.remove('hidden');
                $('#search-error-text').textContent = err.message || '网络异常，请重试';
                metaText.textContent = '加载失败';
            }
        } finally {
            if (mySeq === searchSeq) {
                s.loading = false;
                s.loadingMore = false;
                loadingMoreEl.classList.add('hidden');
            }
        }
    }

    /* ========= Saved & GitHub Sync ========= */
    function renderDiscoverFromCache() {
        const d = state.discover;
        const leftEl = $('#discover-left');
        const rightEl = $('#discover-right');
        if (!leftEl || !rightEl || d.loading) return;
        const visible = state.hideSeen ? d.repos.filter((r) => !state.seen[r.fullName]) : d.repos;
        renderMasonry(visible, leftEl, rightEl, false);
        const metaText = $('#discover-meta');
        if (metaText) {
            const base = (metaText.textContent || '').split(' · ')[0] || '发现';
            metaText.textContent = state.hideSeen
                ? `${base} · 未看 ${visible.length}/${d.repos.length}`
                : `${base} · ${d.repos.length} 项`;
        }
        syncFloatingTranslatePill();
        if (state.hideSeen && visible.length < 6 && d.hasMore && !d.loadingMore) {
            fetchDiscoverFeed({ append: true });
        }
    }

    function syncSavedFilterBarVisibility() {
        const bar = $('#saved-filter-bar');
        if (!bar) return;
        const hide = state.savedTab === 'following';
        bar.classList.toggle('hidden', hide);
        if (hide) $('#saved-filter-empty')?.classList.add('hidden');
    }

    function getSavedSourceRepos() {
        if (state.savedTab === 'local') {
            return Object.values(state.bookmarks).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
        }
        return state.saved.repos || [];
    }

    function renderSavedTagBar() {
        const bar = $('#saved-tag-bar');
        if (!bar) return;
        const counts = new Map();
        for (const arr of Object.values(state.tags.map || {})) {
            if (!Array.isArray(arr)) continue;
            for (const t of arr) counts.set(t, (counts.get(t) || 0) + 1);
        }
        const usedTags = [...counts.entries()]
            .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
            .map(([name]) => name);
        const allTags = [...usedTags];
        for (const t of state.tags.custom) {
            if (!allTags.includes(t)) allTags.push(t);
        }

        const fixed = [
            { val: 'all', label: '全部' },
            { val: '__has_note__', label: '有笔记' },
            { val: '__untagged__', label: '未分类' },
        ];
        const plusSvg = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>';
        const chipsHtml = fixed.map((f) => `
            <button type="button" class="gn-tag-chip press-host ${state.savedActiveTag === f.val ? 'active' : ''}" data-saved-tag="${escapeHtml(f.val)}">${escapeHtml(f.label)}</button>
        `).join('') + allTags.map((t) => {
            const cnt = counts.get(t) || 0;
            const label = cnt > 0 ? `${t} ${cnt}` : t;
            return `<button type="button" class="gn-tag-chip press-host ${state.savedActiveTag === t ? 'active' : ''}" data-saved-tag="${escapeHtml(t)}">${escapeHtml(label)}</button>`;
        }).join('') + `<button type="button" class="gn-tag-chip suggest press-host" data-saved-tag="__add__">${plusSvg}<span>标签</span></button>`;

        bar.innerHTML = chipsHtml;
    }

    function filterSavedRepos(list) {
        if (state.savedTab === 'following') return list;
        const activeTag = state.savedActiveTag || 'all';
        const q = String(state.savedSearchQuery || '').trim().toLowerCase();
        const terms = q ? q.split(/\s+/).filter(Boolean) : [];
        return list.filter((repo) => {
            const fullName = repo.fullName || `${repo.author || ''}/${repo.name || ''}`;
            const repoTags = getRepoTags(fullName);
            const noteText = state.notes[fullName]?.text || '';
            if (activeTag === '__has_note__' && !noteText.trim()) return false;
            if (activeTag === '__untagged__' && repoTags.length > 0) return false;
            if (activeTag !== 'all' && activeTag !== '__has_note__' && activeTag !== '__untagged__') {
                if (!repoTags.includes(activeTag)) return false;
            }
            if (terms.length > 0) {
                const card = state.cardCache[fullName];
                const haystack = [
                    fullName,
                    repo.description || '',
                    repo.language || '',
                    card?.xhsTitle || '',
                    card?.hook || '',
                    card?.tag || '',
                    repoTags.join(' '),
                    noteText,
                ].join(' ').toLowerCase();
                for (const term of terms) {
                    if (!haystack.includes(term)) return false;
                }
            }
            return true;
        });
    }

    function applySavedFiltersAndRender() {
        const leftEl = $('#saved-left');
        const rightEl = $('#saved-right');
        const filterEmptyEl = $('#saved-filter-empty');
        const emptyEl = $('#saved-empty');
        const ctaEl = $('#saved-connect-cta');
        if (!leftEl || !rightEl) return;

        syncSavedFilterBarVisibility();
        if (state.savedTab !== 'local' && !isGithubConnected()) {
            filterEmptyEl?.classList.add('hidden');
            return;
        }
        const source = getSavedSourceRepos();
        if (source.length === 0) {
            filterEmptyEl?.classList.add('hidden');
            return;
        }
        ctaEl?.classList.add('hidden');
        emptyEl?.classList.add('hidden');

        const filtered = filterSavedRepos(source);
        const isFiltering = state.savedTab !== 'following' && (state.savedActiveTag !== 'all' || Boolean(state.savedSearchQuery.trim()));
        if (filtered.length === 0 && isFiltering) {
            leftEl.innerHTML = '';
            rightEl.innerHTML = '';
            filterEmptyEl?.classList.remove('hidden');
        } else {
            filterEmptyEl?.classList.add('hidden');
            renderMasonry(filtered, leftEl, rightEl, false);
        }
        $('#saved-count').textContent = isFiltering ? `${filtered.length}/${source.length} 项` : `${source.length} 项`;
        syncFloatingTranslatePill();
    }

    function switchSavedTab(tab, { refresh = false } = {}) {
        state.savedTab = tab;
        $$('#saved-tabs .xhs-nav-tab').forEach((b) => {
            const active = b.dataset.stab === tab;
            b.classList.toggle('active', active);
            b.setAttribute('aria-selected', String(active));
        });
        syncSavedFilterBarVisibility();
        renderSavedTagBar();
        requestAnimationFrame(() => syncUnderlineIndicator('#saved-tabs', '#saved-tabs-thumb', '.xhs-nav-tab.active', { width: 20 }));
        if (tab === 'local') renderLocalSaved();
        else fetchGithubSync({ type: tab, append: false, refresh });
    }

    function renderLocalSaved() {
        const list = Object.values(state.bookmarks).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
        const leftEl = $('#saved-left');
        const rightEl = $('#saved-right');
        $('#saved-connect-cta').classList.add('hidden');
        $('#saved-meta').classList.add('hidden');
        $('#saved-loading-more').classList.add('hidden');
        $('#saved-more-error').classList.add('hidden');
        $('#saved-end-text').classList.add('hidden');
        $('#saved-filter-empty')?.classList.add('hidden');
        $('#saved-count').textContent = `${list.length} 项`;
        state.saved.hasMore = false;
        syncSavedFilterBarVisibility();
        renderSavedTagBar();

        if (list.length === 0) {
            $('#saved-empty-title').textContent = '暂无收藏';
            $('#saved-empty-desc').textContent = '在发现页点爱心即可收藏到这里';
            $('#saved-empty').classList.remove('hidden');
            leftEl.innerHTML = '';
            rightEl.innerHTML = '';
            return;
        }
        $('#saved-empty').classList.add('hidden');
        applySavedFiltersAndRender();
        if (list.length > 0 && isAiReady() && state.autoTranslate) {
            enqueueTranslation(list.slice(0, 10));
        }
        syncFloatingTranslatePill();
    }

    async function fetchGithubSync({ type, append = false, refresh = false } = {}) {
        const sv = state.saved;
        const leftEl = $('#saved-left');
        const rightEl = $('#saved-right');
        const ctaEl = $('#saved-connect-cta');
        const emptyEl = $('#saved-empty');
        const metaEl = $('#saved-meta');
        const metaText = $('#saved-meta-text');
        const loadingMoreEl = $('#saved-loading-more');
        const moreErrEl = $('#saved-more-error');
        const endText = $('#saved-end-text');

        if (!isGithubConnected()) {
            leftEl.innerHTML = '';
            rightEl.innerHTML = '';
            emptyEl.classList.add('hidden');
            metaEl.classList.add('hidden');
            loadingMoreEl.classList.add('hidden');
            moreErrEl.classList.add('hidden');
            endText.classList.add('hidden');
            ctaEl.classList.remove('hidden');
            $('#saved-count').textContent = '未连接';
            sv.hasMore = false;
            return;
        }

        if (append && (sv.loading || sv.loadingMore || !sv.hasMore)) return;

        const targetKey = `${state.ghUser.login}:${state.ghToken ? 't' : 'u'}:${type}`;
        if (!append && !refresh && sv.loadedKey === targetKey && sv.repos.length > 0) {
            ctaEl.classList.add('hidden');
            emptyEl.classList.add('hidden');
            metaEl.classList.remove('hidden');
            applySavedFiltersAndRender();
            return;
        }

        ctaEl.classList.add('hidden');
        emptyEl.classList.add('hidden');
        moreErrEl.classList.add('hidden');
        endText.classList.add('hidden');

        if (append) {
            sv.loadingMore = true;
            sv.page += 1;
            loadingMoreEl.classList.remove('hidden');
        } else {
            sv.loading = true;
            sv.loadingMore = false;
            sv.page = 1;
            sv.hasMore = false;
            sv.repos = [];
            sv.loadedKey = targetKey;
            metaEl.classList.remove('hidden');
            metaText.textContent = '同步中...';
            loadingMoreEl.classList.add('hidden');
            renderSkeletons(leftEl, rightEl);
            $('#saved-scroll').scrollTop = 0;
        }

        const params = new URLSearchParams({ type, page: String(sv.page) });
        if (!state.ghToken) params.set('username', state.ghUser.login);
        if (refresh) params.set('refresh', '1');

        if (!append && savedAbort) savedAbort.abort();
        const ctrl = new AbortController();
        if (!append) savedAbort = ctrl;
        const mySeq = ++savedSeq;

        try {
            const res = await fetch(`/api/github-sync?${params.toString()}`, { headers: ghReadHeaders(), signal: ctrl.signal });
            const data = await res.json();
            if (mySeq !== savedSeq) return;
            if (!res.ok) throw new Error(data.error || '同步失败');

            const fetched = Array.isArray(data.repos) ? data.repos : [];
            const existing = new Set(sv.repos.map((r) => r.fullName));
            const uniqueNew = fetched.filter((r) => !existing.has(r.fullName));
            sv.repos = append ? sv.repos.concat(uniqueNew) : uniqueNew;
            sv.hasMore = Boolean(data.hasMore);
            sv.lastLoadAt = Date.now();

            if (type === 'starred') {
                for (const r of uniqueNew) state.ghStarredCache[r.fullName] = true;
                saveJson(KEYS.ghStarredSet, state.ghStarredCache);
            }

            const tabLabel = type === 'repos' ? '仓库' : type === 'following' ? '关注' : 'Stars';
            $('#saved-count').textContent = `${sv.repos.length} 项`;
            metaText.textContent = `@${state.ghUser.login} · ${tabLabel} ${sv.repos.length}`;

            if (!append && sv.repos.length === 0) {
                leftEl.innerHTML = '';
                rightEl.innerHTML = '';
                $('#saved-empty-title').textContent = `暂无${tabLabel}`;
                $('#saved-empty-desc').textContent = type === 'following'
                    ? '在 GitHub 关注作者后，这里会显示他们的最新仓库'
                    : '去发现页点「Star」就会自动同步到这里';
                emptyEl.classList.remove('hidden');
                return;
            }

            if (type !== 'following' && (state.savedActiveTag !== 'all' || state.savedSearchQuery.trim())) {
                applySavedFiltersAndRender();
            } else if (uniqueNew.length > 0) {
                $('#saved-filter-empty')?.classList.add('hidden');
                renderMasonry(uniqueNew, leftEl, rightEl, append);
            }
            if (!sv.hasMore) endText.classList.remove('hidden');
            if (uniqueNew.length > 0 && isAiReady() && state.autoTranslate) {
                enqueueTranslation(uniqueNew.slice(0, 10));
            }
            syncFloatingTranslatePill();
        } catch (err) {
            if (err?.name === 'AbortError' || mySeq !== savedSeq) return;
            if (append) {
                sv.page = Math.max(1, sv.page - 1);
                $('#saved-more-error-text').textContent = err.message || '同步失败';
                moreErrEl.classList.remove('hidden');
            } else {
                leftEl.innerHTML = '';
                rightEl.innerHTML = '';
                metaText.textContent = '同步失败';
                $('#saved-empty-title').textContent = '同步遇到问题';
                $('#saved-empty-desc').textContent = err.message || '稍后点右上角刷新重试';
                emptyEl.classList.remove('hidden');
            }
        } finally {
            if (mySeq === savedSeq) {
                sv.loading = false;
                sv.loadingMore = false;
                loadingMoreEl.classList.add('hidden');
            }
        }
    }

    function setupInfiniteScroll() {
        if (!('IntersectionObserver' in window)) return;

        const bindObs = (sentinelSel, rootSel, guard, run) => {
            const el = $(sentinelSel);
            const root = $(rootSel);
            if (!el || !root) return;
            const obs = new IntersectionObserver((entries) => {
                if (!entries.some((e) => e.isIntersecting)) return;
                if (guard()) run();
            }, { root, rootMargin: '360px 0px', threshold: 0.01 });
            obs.observe(el);
        };

        bindObs('#discover-sentinel', '#discover-scroll',
            () => state.pageIndex === 0 && !state.discover.loading && !state.discover.loadingMore && state.discover.hasMore && state.discover.repos.length > 0 && Date.now() - state.discover.lastLoadAt >= 1200,
            () => fetchDiscoverFeed({ append: true })
        );
        bindObs('#search-sentinel', '#search-scroll',
            () => state.pageIndex === 1 && !state.search.loading && !state.search.loadingMore && state.search.hasMore && state.search.repos.length > 0 && Date.now() - state.search.lastLoadAt >= 1200,
            () => fetchSearchFeed({ append: true })
        );
        bindObs('#saved-sentinel', '#saved-scroll',
            () => state.pageIndex === 2 && state.savedTab !== 'local' && !state.saved.loading && !state.saved.loadingMore && state.saved.hasMore && state.saved.repos.length > 0 && Date.now() - state.saved.lastLoadAt >= 1200,
            () => fetchGithubSync({ type: state.savedTab, append: true })
        );
    }

    /* ========= Viewport-Driven Continuous Auto-Translation Queue ========= */
    function isCardTranslated(fullName) {
        return Boolean(fullName && state.cardCache[fullName]?.xhsTitle);
    }

    function getActiveFeedContext() {
        const page = PAGES[state.pageIndex];
        if (page === 'discover') {
            return { page, scroller: $('#discover-scroll'), repos: state.discover.repos, btnSel: '#discover-translate-btn' };
        }
        if (page === 'search') {
            return { page, scroller: $('#search-scroll'), repos: state.search.repos, btnSel: '#search-translate-btn' };
        }
        if (page === 'saved') {
            const repos = state.savedTab === 'local' ? Object.values(state.bookmarks) : state.saved.repos;
            return { page, scroller: $('#saved-scroll'), repos, btnSel: '#saved-translate-btn' };
        }
        return null;
    }

    function getViewportUntranslatedRepos({ maxCount = 10, maxDistancePx = 900, includeAllIfNoneNear = false } = {}) {
        const ctx = getActiveFeedContext();
        if (!ctx?.scroller) return [];
        const scrollerRect = ctx.scroller.getBoundingClientRect();
        const viewCenter = scrollerRect.top + scrollerRect.height * 0.5;
        const near = [];
        const fallback = [];

        ctx.scroller.querySelectorAll('.note-card[data-fullname]').forEach((card) => {
            const fn = card.dataset.fullname;
            if (!fn || isCardTranslated(fn) || txQueue.inFlight.has(fn)) return;
            const repo = findRepoByFullName(fn);
            if (!repo) return;
            const rect = card.getBoundingClientRect();
            const cardCenter = rect.top + rect.height * 0.5;
            const dist = Math.abs(cardCenter - viewCenter);
            if (rect.bottom >= scrollerRect.top - maxDistancePx && rect.top <= scrollerRect.bottom + maxDistancePx) {
                near.push({ repo, dist });
            } else if (includeAllIfNoneNear) {
                fallback.push({ repo, dist });
            }
        });

        near.sort((a, b) => a.dist - b.dist);
        if (near.length > 0) return near.slice(0, maxCount).map((x) => x.repo);
        if (includeAllIfNoneNear && fallback.length > 0) {
            fallback.sort((a, b) => a.dist - b.dist);
            return fallback.slice(0, maxCount).map((x) => x.repo);
        }
        return [];
    }

    function getActivePageUntranslatedCount() {
        const ctx = getActiveFeedContext();
        if (!ctx?.repos?.length) return 0;
        let count = 0;
        for (const r of ctx.repos) {
            if (r?.fullName && !isCardTranslated(r.fullName)) count += 1;
        }
        return count;
    }

    function setTopTranslateBtnsState(busy, count = 0) {
        for (const sel of ['#discover-translate-btn', '#search-translate-btn', '#saved-translate-btn']) {
            const btn = $(sel);
            if (!btn) continue;
            const lbl = btn.querySelector('span');
            btn.disabled = busy;
            const text = busy ? `翻译中(${count})` : 'AI 译标题';
            if (lbl) lbl.textContent = text;
            else btn.textContent = text;
        }
    }

    function syncFloatingTranslatePill() {
        const pill = $('#float-translate-btn');
        if (!pill) return;
        const ctx = getActiveFeedContext();
        if (!ctx || !ctx.scroller || state.activeRepo) {
            pill.classList.add('hidden');
            return;
        }

        const scrolled = ctx.scroller.scrollTop > 110;
        const untranslated = getActivePageUntranslatedCount();
        const spark = pill.querySelector('.float-ai-spark');
        const spin = pill.querySelector('.float-ai-spin');
        const label = $('#float-translate-label');

        if (txQueue.running && (scrolled || txQueue.pending.size > 0)) {
            const totalLeft = txQueue.inFlight.size + txQueue.pending.size;
            pill.classList.remove('hidden');
            pill.classList.add('is-busy');
            spark?.classList.add('hidden');
            spin?.classList.remove('hidden');
            if (label) label.textContent = totalLeft > 0 ? `AI 翻译中 · 剩 ${totalLeft}` : 'AI 翻译中...';
            return;
        }

        if (scrolled && untranslated > 0) {
            pill.classList.remove('hidden');
            pill.classList.remove('is-busy');
            spark?.classList.remove('hidden');
            spin?.classList.add('hidden');
            if (label) label.textContent = isAiReady() ? `译本页 (${Math.min(untranslated, 99)})` : '配置 AI 翻译';
            return;
        }

        pill.classList.add('hidden');
    }

    function getOrCreateCardObserver(scroller) {
        if (!('IntersectionObserver' in window) || !scroller?.id) return null;
        if (txQueue.observers.has(scroller.id)) return txQueue.observers.get(scroller.id);

        const obs = new IntersectionObserver((entries) => {
            if (!isAiReady() || !state.autoTranslate) return;
            const hitRepos = [];
            const now = Date.now();
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                const fn = entry.target.dataset?.fullname;
                if (!fn) continue;
                if (isCardTranslated(fn)) {
                    obs.unobserve(entry.target);
                    continue;
                }
                const until = txQueue.cooldown.get(fn) || 0;
                if (now < until) continue;
                const repo = findRepoByFullName(fn);
                if (repo) hitRepos.push(repo);
            }
            if (hitRepos.length > 0) enqueueTranslation(hitRepos);
        }, {
            root: scroller,
            rootMargin: '420px 0px 680px 0px',
            threshold: 0.01,
        });

        txQueue.observers.set(scroller.id, obs);
        return obs;
    }

    function observeContainerCards(leftEl, rightEl) {
        const scroller = leftEl?.closest('.scroll-area');
        const obs = getOrCreateCardObserver(scroller);
        if (!obs) return;
        for (const col of [leftEl, rightEl]) {
            if (!col) continue;
            col.querySelectorAll('.note-card[data-fullname]').forEach((card) => {
                if (!isCardTranslated(card.dataset.fullname)) obs.observe(card);
            });
        }
    }

    function scanVisibleCardsForTranslation({ manual = false } = {}) {
        if (!isAiReady()) return;
        const near = getViewportUntranslatedRepos({ maxCount: 10, maxDistancePx: 750, includeAllIfNoneNear: manual });
        if (near.length > 0) enqueueTranslation(near, { manual });
    }

    function enqueueTranslation(repos, { manual = false } = {}) {
        if (!isAiReady()) {
            if (manual) {
                showToast('请先配置 Gemini / Agnes 或其他 AI 的 API Key');
                openSheet('gemini-sheet');
            }
            return;
        }
        const now = Date.now();
        let added = 0;
        for (const r of repos || []) {
            const fn = r?.fullName;
            if (!fn || isCardTranslated(fn) || txQueue.inFlight.has(fn)) continue;
            if (manual) txQueue.cooldown.delete(fn);
            else if ((txQueue.cooldown.get(fn) || 0) > now) continue;
            if (!txQueue.pending.has(fn)) {
                txQueue.pending.set(fn, r);
                added += 1;
            }
        }
        if (added === 0 && !txQueue.running) {
            if (manual) showToast('当前页面卡片均已翻译');
            syncFloatingTranslatePill();
            return;
        }
        syncFloatingTranslatePill();
        scheduleTranslateDrain(manual ? 0 : 180, manual);
    }

    function scheduleTranslateDrain(delayMs = 180, manual = false) {
        if (txQueue.running) return;
        clearTimeout(txQueue.drainTimer);
        txQueue.drainTimer = setTimeout(() => drainTranslateQueue({ manual }), delayMs);
    }

    function pickPriorityBatch(maxSize = 10) {
        const ctx = getActiveFeedContext();
        const scroller = ctx?.scroller;
        const viewCenter = scroller ? (scroller.getBoundingClientRect().top + scroller.getBoundingClientRect().height * 0.5) : 0;

        // Clean already-translated entries first
        for (const fn of Array.from(txQueue.pending.keys())) {
            if (isCardTranslated(fn) || txQueue.inFlight.has(fn)) txQueue.pending.delete(fn);
        }

        const candidates = Array.from(txQueue.pending.values()).map((repo, idx) => {
            let dist = 100000 + idx;
            if (scroller) {
                const card = scroller.querySelector(`.note-card[data-fullname="${CSS.escape(repo.fullName)}"]`);
                if (card) {
                    const rect = card.getBoundingClientRect();
                    dist = Math.abs((rect.top + rect.height * 0.5) - viewCenter);
                }
            }
            return { repo, dist };
        });

        candidates.sort((a, b) => a.dist - b.dist);
        const batch = candidates.slice(0, maxSize).map((c) => c.repo);
        for (const r of batch) {
            txQueue.pending.delete(r.fullName);
            txQueue.inFlight.add(r.fullName);
        }
        return batch;
    }

    async function drainTranslateQueue({ manual = false } = {}) {
        if (txQueue.running || !isAiReady()) return;
        const batch = pickPriorityBatch(10);
        if (batch.length === 0) {
            syncFloatingTranslatePill();
            return;
        }

        txQueue.running = true;
        state.translating = true;
        setTopTranslateBtnsState(true, batch.length);
        syncFloatingTranslatePill();

        let rateLimited = false;
        try {
            const res = await fetch('/api/batch-titles', {
                method: 'POST',
                headers: apiHeaders(),
                body: JSON.stringify({ repos: batch, model: getActiveAiModel() }),
            });
            const data = await res.json();
            if (!res.ok) {
                rateLimited = res.status === 429 || data.code === 'RATE_LIMIT';
                const backoff = rateLimited ? 45000 : 20000;
                const until = Date.now() + backoff;
                for (const r of batch) txQueue.cooldown.set(r.fullName, until);
                if (manual) showToast(data.error || '批量翻译失败');
            } else {
                const items = data.items || {};
                const count = Object.keys(items).length;
                if (count > 0) {
                    Object.assign(state.cardCache, items);
                    saveJson(KEYS.cardCache, state.cardCache);
                    for (const fn of Object.keys(items)) updateCardInPlace(fn);
                    updateCacheStats();
                    if (manual) showToast(`已翻译 ${count} 张卡片`);
                }
                const missUntil = Date.now() + 25000;
                for (const r of batch) {
                    if (!items[r.fullName]) txQueue.cooldown.set(r.fullName, missUntil);
                }
            }
        } catch {
            const until = Date.now() + 20000;
            for (const r of batch) txQueue.cooldown.set(r.fullName, until);
            if (manual) showToast('翻译请求失败，请检查网络');
        } finally {
            for (const r of batch) txQueue.inFlight.delete(r.fullName);
            txQueue.running = false;
            state.translating = false;
            setTopTranslateBtnsState(false);
            syncFloatingTranslatePill();

            if (!rateLimited && isAiReady() && txQueue.pending.size > 0) {
                scheduleTranslateDrain(320, false);
            } else if (!rateLimited && isAiReady() && state.autoTranslate) {
                // Check if user scrolled to more untranslated cards while this batch was running
                const moreNear = getViewportUntranslatedRepos({ maxCount: 10, maxDistancePx: 680 });
                const now = Date.now();
                const readyMore = moreNear.filter((r) => (txQueue.cooldown.get(r.fullName) || 0) <= now);
                if (readyMore.length > 0) enqueueTranslation(readyMore);
            }
        }
    }

    async function translateBatchSilently(targets, { manual = false } = {}) {
        if (!isAiReady()) {
            if (manual) {
                showToast('请先配置 Gemini / Agnes 或其他 AI 的 API Key');
                openSheet('gemini-sheet');
            }
            return;
        }
        const near = getViewportUntranslatedRepos({ maxCount: 10, maxDistancePx: 900, includeAllIfNoneNear: true });
        const pool = near.length > 0 ? near : (targets || []).filter((r) => !isCardTranslated(r.fullName)).slice(0, 10);
        if (pool.length === 0) {
            if (manual) showToast('当前卡片均已翻译');
            return;
        }
        enqueueTranslation(pool, { manual });
    }

    function switchChannel(channel, shouldFetch = true) {
        state.channel = channel;
        $$('#channel-tabs .xhs-nav-tab').forEach((t) => {
            const active = t.dataset.channel === channel;
            t.classList.toggle('active', active);
            t.setAttribute('aria-selected', String(active));
        });
        requestAnimationFrame(() => syncUnderlineIndicator('#channel-tabs', '#channel-tabs-thumb', '.xhs-nav-tab.active', { width: 22 }));
        $('#bar-discover').classList.toggle('hidden', channel !== 'discover');
        $('#bar-latest').classList.toggle('hidden', channel !== 'latest');
        $('#bar-topics').classList.toggle('hidden', channel !== 'topics');
        if (shouldFetch) fetchDiscoverFeed({ append: false });
    }

    function triggerLikePop(fullName) {
        const btns = $$(`.card-like-btn[data-fullname="${CSS.escape(fullName)}"]`);
        for (const btn of btns) {
            btn.classList.remove('pop');
            void btn.offsetWidth;
            btn.classList.add('pop');
            btn.addEventListener('animationend', () => btn.classList.remove('pop'), { once: true });
        }
    }

    function toggleBookmark(fullName, repoObj = null) {
        const existing = state.bookmarks[fullName];
        if (existing) {
            const snapshot = { ...existing };
            delete state.bookmarks[fullName];
            showToast('已取消收藏', {
                type: 'info',
                duration: 3600,
                actionLabel: '撤销',
                onAction: () => {
                    state.bookmarks[fullName] = snapshot;
                    saveJson(KEYS.bookmarks, state.bookmarks);
                    updateCardInPlace(fullName);
                    triggerLikePop(fullName);
                    if (state.activeRepo?.fullName === fullName) {
                        const saveBtn = $('#detail-save-btn');
                        saveBtn?.classList.add('saved');
                        saveBtn?.setAttribute('aria-pressed', 'true');
                    }
                    if (state.savedTab === 'local') renderLocalSaved();
                    updateCacheStats();
                    showToast('已恢复收藏', { type: 'ok', duration: 1800 });
                },
            });
        } else {
            const src = repoObj || findRepoByFullName(fullName);
            if (!src) return;
            state.bookmarks[fullName] = { ...src, savedAt: Date.now() };
            showToast('已加入收藏', { type: 'ok', duration: 2000 });
            requestAnimationFrame(() => triggerLikePop(fullName));
        }
        saveJson(KEYS.bookmarks, state.bookmarks);
        updateCardInPlace(fullName);
        if (state.activeRepo?.fullName === fullName) {
            const nowSaved = Boolean(state.bookmarks[fullName]);
            const saveBtn = $('#detail-save-btn');
            saveBtn.classList.toggle('saved', nowSaved);
            saveBtn.setAttribute('aria-pressed', String(nowSaved));
        }
        if (state.savedTab === 'local') renderLocalSaved();
        updateCacheStats();
    }

    /* ========= GitHub 登录 ========= */
    function setGhAuthResult(type, msg) {
        const el = $('#gh-auth-result');
        el.className = `status-banner ${type}`;
        el.textContent = msg;
        el.classList.remove('hidden');
    }

    function applyGithubSession({ token = '', user }) {
        state.ghToken = token || '';
        state.ghUser = user;
        if (token) localStorage.setItem(KEYS.ghToken, token);
        else localStorage.removeItem(KEYS.ghToken);
        saveJson(KEYS.ghUser, user);
        state.saved.loadedKey = '';
        state.savedTab = 'starred';
        updateProfileUI();
    }

    async function loginWithGhToken() {
        const token = $('#gh-token-input').value.trim();
        if (!token) return setGhAuthResult('err', '请先粘贴从 GitHub 生成的授权码');
        const btn = $('#btn-gh-token-login');
        btn.disabled = true;
        btn.textContent = '验证中...';
        try {
            const res = await fetch('/api/github-auth', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-GitHub-Token': token },
                body: JSON.stringify({ action: 'verify' }),
            });
            const data = await res.json();
            if (!res.ok || !data.ok) throw new Error(data.error || '验证失败');
            applyGithubSession({ token, user: data.user });
            $('#gh-token-input').value = '';
            setGhAuthResult('ok', `已登录 @${data.user.login}`);
            showToast(`欢迎 @${data.user.login}`);
        } catch (err) {
            setGhAuthResult('err', err.message);
        } finally {
            btn.disabled = false;
            btn.textContent = '登录并同步';
        }
    }

    async function loginWithGhUsername() {
        const username = $('#gh-username-input').value.trim().replace(/^@/, '');
        if (!username) return setGhAuthResult('err', '请输入 GitHub 用户名');
        const btn = $('#btn-gh-username-login');
        btn.disabled = true;
        btn.textContent = '读取中...';
        try {
            const res = await fetch('/api/github-auth', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'verify', username, useUsernameOnly: true }),
            });
            const data = await res.json();
            if (!res.ok || !data.ok) throw new Error(data.error || '未找到该用户');
            applyGithubSession({ token: '', user: data.user });
            setGhAuthResult('ok', `已连接 @${data.user.login}（公开只读）`);
            showToast(`已同步 @${data.user.login}`);
        } catch (err) {
            setGhAuthResult('err', err.message);
        } finally {
            btn.disabled = false;
            btn.textContent = '同步公开数据';
        }
    }

    function stopDevicePolling() {
        if (devicePollTimer) { clearTimeout(devicePollTimer); devicePollTimer = null; }
    }

    async function startGithubDeviceFlow() {
        stopDevicePolling();
        const clientId = $('#gh-client-id-input').value.trim();
        const btn = $('#btn-gh-device-start');
        btn.disabled = true;
        btn.textContent = '获取中...';
        $('#gh-auth-result').classList.add('hidden');
        try {
            const res = await fetch('/api/github-auth', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'device-start', clientId }),
            });
            const data = await res.json();
            if (!res.ok || !data.ok) throw new Error(data.error || '发起失败');
            if (clientId) {
                state.ghClientId = clientId;
                localStorage.setItem(KEYS.ghClientId, clientId);
            }
            $('#gh-device-code').textContent = data.userCode;
            $('#gh-device-link').href = safeUrl(data.verificationUri);
            $('#gh-device-status').textContent = '等待你在 GitHub 完成授权...';
            $('#gh-device-box').classList.remove('hidden');

            let intervalMs = Math.max(5000, (data.interval || 5) * 1000);
            const poll = async () => {
                try {
                    const pRes = await fetch('/api/github-auth', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'device-poll', clientId, deviceCode: data.deviceCode }),
                    });
                    const pData = await pRes.json();
                    if (pData.status === 'ok' && pData.token) {
                        stopDevicePolling();
                        applyGithubSession({ token: pData.token, user: pData.user });
                        $('#gh-device-box').classList.add('hidden');
                        setGhAuthResult('ok', `已授权 @${pData.user.login}`);
                        showToast(`已登录 @${pData.user.login}`);
                        return;
                    }
                    if (pData.status === 'slow_down') intervalMs += 3000;
                    if (['expired', 'denied', 'error'].includes(pData.status)) {
                        stopDevicePolling();
                        $('#gh-device-status').textContent = pData.error || '授权已中止';
                        return;
                    }
                    devicePollTimer = setTimeout(poll, intervalMs);
                } catch {
                    devicePollTimer = setTimeout(poll, intervalMs + 2000);
                }
            };
            devicePollTimer = setTimeout(poll, intervalMs);
        } catch (err) {
            setGhAuthResult('err', err.message);
        } finally {
            btn.disabled = false;
            btn.textContent = '获取 8 位设备码';
        }
    }

    function logoutGithub() {
        stopDevicePolling();
        state.ghToken = '';
        state.ghUser = null;
        state.ghStarredCache = {};
        state.saved.repos = [];
        state.saved.loadedKey = '';
        state.savedTab = 'local';
        localStorage.removeItem(KEYS.ghToken);
        localStorage.removeItem(KEYS.ghUser);
        localStorage.removeItem(KEYS.ghStarredSet);
        updateProfileUI();
        updateCacheStats();
        setGhAuthResult('ok', '已退出 GitHub');
        showToast('已退出 GitHub');
    }

    /* ========= 导入 GitHub 链接 ========= */
    async function submitAddRepo(rawText) {
        const clean = String(rawText || '').trim();
        const errEl = $('#add-repo-error');
        const submitBtn = $('#add-repo-submit');
        if (!clean) {
            errEl.textContent = '请输入 GitHub 链接或 owner/repo';
            errEl.classList.remove('hidden');
            return;
        }
        errEl.classList.add('hidden');
        submitBtn.disabled = true;
        submitBtn.textContent = '读取中...';
        try {
            const res = await fetch(`/api/repo-info?url=${encodeURIComponent(clean)}`, { headers: ghReadHeaders() });
            const data = await res.json();
            if (!res.ok || !data.repo) throw new Error(data.error || '未能读取该仓库');
            const repo = data.repo;
            if ($('#add-repo-bookmark').checked && !state.bookmarks[repo.fullName]) {
                state.bookmarks[repo.fullName] = { ...repo, savedAt: Date.now() };
                saveJson(KEYS.bookmarks, state.bookmarks);
                updateCacheStats();
            }
            $('#add-repo-input').value = '';
            closeSheet('add-modal');
            openDetail(repo);
        } catch (err) {
            errEl.textContent = err.message || '打开失败';
            errEl.classList.remove('hidden');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = '打开并解读';
        }
    }

    /* ========= Detail View ========= */
    function syncDetailStarButton(fullName) {
        const btn = $('#detail-gh-star-btn');
        const text = $('#detail-gh-star-text');
        const isStarred = Boolean(state.ghStarredCache[fullName]);
        btn.classList.toggle('starred', isStarred);
        btn.setAttribute('aria-pressed', String(isStarred));
        text.textContent = isStarred ? '已Star' : 'Star';
    }

    async function refreshRemoteStarState(repo) {
        if (!state.ghToken) return;
        try {
            const res = await fetch(`/api/github-star?owner=${encodeURIComponent(repo.author)}&repo=${encodeURIComponent(repo.name)}`, { headers: ghReadHeaders() });
            if (!res.ok) return;
            const data = await res.json();
            if (data.starred) state.ghStarredCache[repo.fullName] = true;
            else delete state.ghStarredCache[repo.fullName];
            saveJson(KEYS.ghStarredSet, state.ghStarredCache);
            if (state.activeRepo?.fullName === repo.fullName) syncDetailStarButton(repo.fullName);
        } catch {
            // Silent
        }
    }

    async function toggleRemoteGithubStar() {
        const repo = state.activeRepo;
        if (!repo) return;
        if (!state.ghToken) {
            showToast('先在「我的 → GitHub」授权即可双向 Star');
            openSheet('gh-sheet');
            return;
        }
        const nextStarred = !state.ghStarredCache[repo.fullName];
        const btn = $('#detail-gh-star-btn');
        btn.disabled = true;
        try {
            const res = await fetch('/api/github-star', {
                method: 'POST',
                headers: apiHeaders(),
                body: JSON.stringify({ owner: repo.author, repo: repo.name, starred: nextStarred }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || '操作失败');
            if (nextStarred) { state.ghStarredCache[repo.fullName] = true; showToast('已同步 Star 到 GitHub'); }
            else { delete state.ghStarredCache[repo.fullName]; showToast('已取消 GitHub Star'); }
            saveJson(KEYS.ghStarredSet, state.ghStarredCache);
            state.saved.loadedKey = '';
            syncDetailStarButton(repo.fullName);
        } catch (err) {
            showToast(err.message);
        } finally {
            btn.disabled = false;
        }
    }

    function switchDetailTab(tab, animate = true) {
        state.activeDetailTab = tab;
        $$('#detail-tabs .xhs-detail-tab').forEach((b) => {
            const active = b.dataset.dtab === tab;
            b.classList.toggle('active', active);
            b.setAttribute('aria-selected', String(active));
        });
        requestAnimationFrame(() => syncUnderlineIndicator('#detail-tabs', '#detail-tabs-thumb', '.xhs-detail-tab.active', { width: 24, animate }));
        $('#tab-panel-ai').classList.toggle('hidden', tab !== 'ai');
        $('#tab-panel-code').classList.toggle('hidden', tab !== 'code');
        $('#tab-panel-readme').classList.toggle('hidden', tab !== 'readme');
        $('#tab-panel-notes').classList.toggle('hidden', tab !== 'notes');
        if (tab === 'code' && state.activeRepo && state.codeState.loadedRepo !== state.activeRepo.fullName) {
            loadTreePath('');
        }
    }

    function renderCarousel(repo, images = []) {
        const carousel = $('#detail-carousel');
        const dots = $('#carousel-dots');
        const counter = $('#carousel-counter');
        const langColor = repo.languageColor || '#F44847';
        const cachedExp = state.explainCache[repo.fullName];
        const cardAi = state.cardCache[repo.fullName];
        const subtitle = cachedExp?.oneLiner || cardAi?.hook || repo.description || '';

        const slides = [`
            <div class="carousel-slide poster-slide" style="--lang-color:${escapeHtml(langColor)}">
                <span class="lang-badge">
                    <span class="lang-dot" style="background:${escapeHtml(langColor)}"></span>
                    <span class="lang-label">${escapeHtml(repo.language || '开源精选')}</span>
                </span>
                <div>
                    <h2>${escapeHtml(repo.name)}</h2>
                    <p>${escapeHtml(subtitle)}</p>
                </div>
                <div class="poster-stats">
                    <span class="poster-stat-pill">★ ${escapeHtml(repo.stars || '0')}</span>
                    <span class="poster-stat-pill">Fork ${escapeHtml(repo.forks || '0')}</span>
                    <span class="poster-stat-pill">${repo.isPrivate ? '私有' : escapeHtml(repo.starsToday || '热门')}</span>
                </div>
            </div>
        `];

        for (const imgUrl of images) {
            const safe = safeUrl(imgUrl);
            if (safe === '#') continue;
            slides.push(`<div class="carousel-slide" data-img-slide="1"><img src="${escapeHtml(safe)}" alt="${escapeHtml(repo.name)} 预览图" loading="lazy" /></div>`);
        }

        carousel.innerHTML = slides.join('');
        carousel.scrollLeft = 0;

        function syncIndicator() {
            const total = carousel.querySelectorAll('.carousel-slide').length || 1;
            const width = carousel.clientWidth || 1;
            const idx = Math.min(total, Math.max(1, Math.round(carousel.scrollLeft / width) + 1));
            counter.textContent = `${idx}/${total}`;
            dots.innerHTML = total <= 1 ? '' : Array.from({ length: total }, (_, i) => `<span class="carousel-dot ${i + 1 === idx ? 'active' : ''}"></span>`).join('');
        }
        carousel.querySelectorAll('img').forEach((img) => {
            img.addEventListener('error', () => { img.closest('.carousel-slide')?.remove(); syncIndicator(); });
        });
        carousel.onscroll = syncIndicator;
        syncIndicator();
    }

    function diffBadgeClass(diff) {
        if (diff === '小白直接用') return 'diff-easy';
        if (diff === '需要编程基础') return 'diff-hard';
        return 'diff-mid';
    }

    function renderExplanation(exp, repo) {
        const container = $('#detail-ai-section');
        const tags = (exp.tags || []).map((t) => `<button class="note-tag" type="button" data-search-tag="${escapeHtml(t)}">#${escapeHtml(t)}</button>`).join('');
        const highlights = (exp.highlights || []).map((h) => `<li>${escapeHtml(h)}</li>`).join('');
        const providerBadge = exp.providerUsed === 'openai' ? 'OpenAI 兼容' : 'Gemini';

        container.innerHTML = `
            <h2 class="ai-note-title">${escapeHtml(exp.xhsTitle || repo.fullName)}</h2>
            <div class="ai-badges-row">
                <span class="diff-badge ${diffBadgeClass(exp.difficulty)}">${escapeHtml(exp.difficulty || '跟着教程能装')}</span>
                <span class="diff-badge diff-hard">${escapeHtml(repo.language || '开源')}</span>
            </div>
            <div class="ai-oneliner-box">
                <strong>一句话说人话</strong>
                <p>${escapeHtml(exp.oneLiner)}</p>
            </div>
            ${highlights ? `<h3 class="ai-block-title">核心亮点</h3><ul class="ai-highlights">${highlights}</ul>` : ''}
            <div class="ai-grid-2">
                <div class="ai-mini-card"><strong>适合谁用</strong><p>${escapeHtml(exp.whoIsItFor || '')}</p></div>
                <div class="ai-mini-card"><strong>怎么上手</strong><p>${escapeHtml(exp.howToUse || '')}</p></div>
            </div>
            ${exp.translatedDesc ? `<p class="ai-translated-desc"><strong>原简介翻译：</strong>${escapeHtml(exp.translatedDesc)}</p>` : ''}
            ${tags ? `<div class="tag-row">${tags}</div>` : ''}
            <div class="ai-meta-foot">
                <span>由 ${escapeHtml(providerBadge)} (${escapeHtml(exp.modelUsed || 'auto')}) 解读</span>
                <button id="btn-re-explain" class="re-explain-btn" type="button">重新解读</button>
            </div>
        `;
        container.querySelector('#btn-re-explain')?.addEventListener('click', () => requestExplanation(repo, true));
        container.querySelectorAll('.note-tag').forEach((btn) => {
            btn.addEventListener('click', () => {
                const kw = btn.dataset.searchTag;
                closeDetail();
                goToPage(1);
                $('#search-input').value = kw;
                $('#search-clear').classList.remove('hidden');
                state.search.query = kw;
                fetchSearchFeed({ append: false });
            });
        });
    }

    function renderNoKeyDetailCard(repo) {
        $('#detail-ai-section').innerHTML = `
            <h2 class="ai-note-title">${escapeHtml(repo.fullName)}</h2>
            <div class="ai-cta-card">
                <h3>接上 AI，看懂每个英文项目</h3>
                <p>支持免费的 Google Gemini、Agnes AI（agnes-3.0-flash），或 DeepSeek / 硅基流动等任意 OpenAI 兼容接口。</p>
                <button id="detail-go-config" class="btn-primary-sm press-host" type="button">去配置 AI</button>
            </div>
            <p class="ai-translated-desc"><strong>英文原简介：</strong>${escapeHtml(repo.description || '暂无简介')}</p>
        `;
        $('#detail-go-config')?.addEventListener('click', () => openSheet('gemini-sheet'));
    }

    async function requestExplanation(repo, forceRefresh = false) {
        const aiSection = $('#detail-ai-section');
        if (!isAiReady()) return renderNoKeyDetailCard(repo);
        if (!forceRefresh && state.explainCache[repo.fullName]) {
            return renderExplanation(state.explainCache[repo.fullName], repo);
        }

        aiSection.innerHTML = `
            <div class="ai-loading-card">
                <div class="ai-loading-label">${escapeHtml(getActiveAiLabel())} 正在阅读 README...</div>
                <div class="shimmer skel-line"></div>
                <div class="shimmer skel-line"></div>
                <div class="shimmer skel-line short"></div>
            </div>
        `;

        try {
            const res = await fetch('/api/explain', {
                method: 'POST',
                headers: apiHeaders(),
                body: JSON.stringify({
                    owner: repo.author,
                    repo: repo.name,
                    description: repo.description,
                    language: repo.language,
                    stars: repo.stars,
                    starsToday: repo.starsToday,
                    model: getActiveAiModel(),
                    forceRefresh,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                if (data.code === 'NO_API_KEY' || data.code === 'NO_BASE_URL') return renderNoKeyDetailCard(repo);
                throw new Error(data.error || 'AI 解读失败');
            }
            if (state.activeRepo?.fullName !== repo.fullName) return;

            if (data.explanation) {
                state.explainCache[repo.fullName] = data.explanation;
                saveJson(KEYS.explainCache, state.explainCache);
                if (data.explanation.xhsTitle && !state.cardCache[repo.fullName]) {
                    state.cardCache[repo.fullName] = {
                        xhsTitle: data.explanation.xhsTitle,
                        hook: data.explanation.difficulty || '',
                        tag: data.explanation.tags?.[0] || '开源',
                    };
                    saveJson(KEYS.cardCache, state.cardCache);
                    updateCardInPlace(repo.fullName);
                }
                renderExplanation(data.explanation, repo);
                updateCacheStats();
            }
            if (Array.isArray(data.images) && data.images.length > 0) renderCarousel(repo, data.images);
            if (data.readmePreview) $('#detail-readme-text').textContent = data.readmePreview;
        } catch (err) {
            if (state.activeRepo?.fullName !== repo.fullName) return;
            aiSection.innerHTML = `
                <h2 class="ai-note-title">${escapeHtml(repo.fullName)}</h2>
                <div class="status-banner err">${escapeHtml(err.message)}</div>
                <div class="btn-row">
                    <button id="detail-retry-ai" class="btn-primary-sm press-host" type="button">重试</button>
                    <button id="detail-fix-key" class="btn-ghost-sm press-host" type="button">检查 AI 配置</button>
                </div>
                <p class="ai-translated-desc">${escapeHtml(repo.description || '')}</p>
            `;
            $('#detail-retry-ai')?.addEventListener('click', () => requestExplanation(repo, true));
            $('#detail-fix-key')?.addEventListener('click', () => openSheet('gemini-sheet'));
        }
    }

    function renderBreadcrumbs(pathStr) {
        const parts = pathStr ? pathStr.split('/').filter(Boolean) : [];
        let html = `<button class="crumb-btn ${parts.length === 0 ? 'current' : ''}" type="button" data-crumb-path="">根目录</button>`;
        let acc = '';
        parts.forEach((p, idx) => {
            acc = acc ? `${acc}/${p}` : p;
            html += `<span>/</span><button class="crumb-btn ${idx === parts.length - 1 ? 'current' : ''}" type="button" data-crumb-path="${escapeHtml(acc)}">${escapeHtml(p)}</button>`;
        });
        $('#code-breadcrumbs').innerHTML = html;
    }

    function renderDirEntries() {
        const filter = ($('#code-filter-input').value || '').trim().toLowerCase();
        const listEl = $('#code-dir-list');
        const entries = state.codeState.entries.filter((e) => !filter || e.name.toLowerCase().includes(filter));
        if (entries.length === 0) {
            listEl.innerHTML = '<div class="code-status">当前目录没有匹配的文件</div>';
            return;
        }
        listEl.innerHTML = entries.map((e) => `
            <button class="code-entry" type="button" data-entry-path="${escapeHtml(e.path)}" data-entry-type="${e.type}">
                <span class="code-entry-left">
                    ${e.type === 'dir' ? FOLDER_ICON_SVG : FILE_ICON_SVG}
                    <span class="code-entry-name">${escapeHtml(e.name)}</span>
                </span>
                ${e.type === 'dir' ? CHEVRON_ICON_SVG : `<span class="code-entry-size">${formatBytes(e.size)}</span>`}
            </button>
        `).join('');
    }

    async function loadTreePath(targetPath) {
        const repo = state.activeRepo;
        if (!repo) return;
        const statusEl = $('#code-status');
        const dirEl = $('#code-dir-list');
        const fileEl = $('#code-file-view');
        const filterWrap = $('#code-filter-wrap');

        statusEl.textContent = '读取源码中...';
        statusEl.classList.remove('hidden');
        dirEl.classList.add('hidden');
        fileEl.classList.add('hidden');
        $('#code-ai-explain').classList.add('hidden');
        renderBreadcrumbs(targetPath);

        try {
            const res = await fetch(`/api/tree?owner=${encodeURIComponent(repo.author)}&repo=${encodeURIComponent(repo.name)}&path=${encodeURIComponent(targetPath || '')}`, { headers: ghReadHeaders() });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || '读取失败');
            if (state.activeRepo?.fullName !== repo.fullName) return;

            state.codeState.loadedRepo = repo.fullName;
            statusEl.classList.add('hidden');
            if (data.type === 'dir') {
                state.codeState.currentPath = data.path || '';
                state.codeState.entries = Array.isArray(data.entries) ? data.entries : [];
                state.codeState.currentFile = null;
                filterWrap.classList.remove('hidden');
                $('#code-filter-input').value = '';
                dirEl.classList.remove('hidden');
                renderDirEntries();
            } else {
                state.codeState.currentFile = data;
                filterWrap.classList.add('hidden');
                $('#code-file-name').textContent = data.name || data.path;
                $('#code-gh-raw').href = safeUrl(data.htmlUrl || repo.url);
                const pre = $('#code-content');
                pre.classList.toggle('wrap', state.codeState.wrap);
                pre.textContent = data.binary
                    ? '（二进制文件，请点「原文件」去 GitHub 查看）'
                    : data.tooLarge
                        ? `（文件较大：${formatBytes(data.size)}，请去 GitHub 查看）`
                        : (data.content || '（空文件）');
                $('#code-explain-btn').classList.toggle('hidden', Boolean(data.binary || data.tooLarge || !data.content));
                fileEl.classList.remove('hidden');
            }
        } catch (err) {
            if (state.activeRepo?.fullName !== repo.fullName) return;
            statusEl.textContent = `读取失败：${err.message}`;
            statusEl.classList.remove('hidden');
        }
    }

    async function explainCurrentCodeFile() {
        const repo = state.activeRepo;
        const file = state.codeState.currentFile;
        if (!repo || !file || !file.content) return;
        if (!isAiReady()) {
            showToast('请先配置 AI API Key');
            openSheet('gemini-sheet');
            return;
        }
        const btn = $('#code-explain-btn');
        const box = $('#code-ai-explain');
        btn.disabled = true;
        btn.textContent = '分析中...';
        box.textContent = `${getActiveAiLabel()} 正在阅读代码...`;
        box.classList.remove('hidden');
        try {
            const res = await fetch('/api/ask', {
                method: 'POST',
                headers: apiHeaders(),
                body: JSON.stringify({
                    owner: repo.author,
                    repo: repo.name,
                    description: repo.description,
                    language: repo.language,
                    question: `请用大白话讲讲 ${file.path} 这个源码文件是干嘛的、里面有哪些核心函数或逻辑。`,
                    codeContext: { path: file.path, content: file.content },
                    model: getActiveAiModel(),
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || '解读失败');
            box.textContent = `${file.name} 解读：\n${data.answer || '未返回内容'}`;
        } catch (err) {
            box.textContent = `出错了：${err.message}`;
        } finally {
            btn.disabled = false;
            btn.textContent = 'AI 讲代码';
        }
    }

    /* ========= v13: /api/repo LRU Prefetch, Seen & Detail Health ========= */
    function isSaveDataOrSlowNet() {
        const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (!conn) return false;
        if (conn.saveData) return true;
        return conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g';
    }

    function fetchRepoDetailCached(owner, repoName, { isPrefetch = false } = {}) {
        if (!owner || !repoName) return Promise.resolve(null);
        const key = `${owner}/${repoName}`;
        const hit = repoMemCache.get(key);
        if (hit && Date.now() - hit.ts < REPO_CACHE_TTL) {
            repoMemCache.delete(key);
            repoMemCache.set(key, hit);
            return Promise.resolve(hit.data);
        }
        if (hit) repoMemCache.delete(key);

        if (repoInFlight.has(key)) return repoInFlight.get(key);
        if (isPrefetch && (repoPrefetchActive >= 2 || isSaveDataOrSlowNet())) {
            return Promise.resolve(null);
        }

        if (isPrefetch) repoPrefetchActive += 1;
        const p = fetch(`/api/repo?owner=${encodeURIComponent(owner)}&repo=${encodeURIComponent(repoName)}`, { headers: ghReadHeaders() })
            .then(async (r) => {
                if (!r.ok) throw new Error(`HTTP ${r.status}`);
                const data = await r.json();
                if (repoMemCache.size >= REPO_CACHE_MAX) {
                    const oldestKey = repoMemCache.keys().next().value;
                    if (oldestKey !== undefined) repoMemCache.delete(oldestKey);
                }
                repoMemCache.set(key, { data, ts: Date.now() });
                return data;
            })
            .catch((err) => {
                if (isPrefetch) return null;
                throw err;
            })
            .finally(() => {
                repoInFlight.delete(key);
                if (isPrefetch) repoPrefetchActive = Math.max(0, repoPrefetchActive - 1);
            });

        repoInFlight.set(key, p);
        return p;
    }

    function markRepoSeen(fullName) {
        if (!fullName) return;
        state.seen[fullName] = Date.now();
        const keys = Object.keys(state.seen);
        if (keys.length > 500) {
            const sorted = keys.sort((a, b) => (state.seen[a] || 0) - (state.seen[b] || 0));
            for (let i = 0; i < 50 && i < sorted.length; i += 1) {
                delete state.seen[sorted[i]];
            }
        }
        try {
            saveJson(KEYS.seen, state.seen);
        } catch {
            // ignore quota errors
        }
        updateCardInPlace(fullName);
    }

    function renderDetailHealthStrip(repo) {
        const el = $('#detail-health-strip');
        if (!el || !repo) return;
        const parts = [];
        const health = getRepoHealth(repo.pushedAt);
        if (health) {
            parts.push(`<span class="gn-health-pill ${health.level}"><span class="gn-health-dot ${health.level}" aria-hidden="true"></span><span>${escapeHtml(health.label)}</span></span>`);
        }
        if (repo.license) {
            parts.push(`<span class="gn-license-pill">${escapeHtml(repo.license)}</span>`);
        }
        const tags = getRepoTags(repo.fullName);
        for (const t of tags) {
            parts.push(`<span class="gn-health-pill">${escapeHtml(t)}</span>`);
        }
        if (parts.length === 0) {
            el.innerHTML = '';
            el.classList.add('hidden');
        } else {
            el.innerHTML = parts.join('');
            el.classList.remove('hidden');
        }
    }

    async function copyWithButtonFeedback(btn, text, fallbackToastMsg) {
        if (!btn || !text) return;
        let ok = false;
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(text);
                ok = true;
            }
        } catch {
            ok = false;
        }
        if (!ok) {
            try {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                ok = document.execCommand('copy');
                ta.remove();
            } catch {
                ok = false;
            }
        }
        if (!ok) {
            showToast('复制失败，请手动复制', { type: 'err' });
            return;
        }
        if (!btn.dataset.origHtml) btn.dataset.origHtml = btn.innerHTML;
        const checkSvg = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
        btn.classList.add('copied');
        btn.innerHTML = `${checkSvg}<span>已复制</span>`;
        clearTimeout(btn._copyTimer);
        btn._copyTimer = setTimeout(() => {
            btn.classList.remove('copied');
            if (btn.dataset.origHtml) btn.innerHTML = btn.dataset.origHtml;
        }, 1600);
        if (fallbackToastMsg) showToast(fallbackToastMsg, { type: 'ok', duration: 1600 });
    }

    function openDetail(repo) {
        if (detailClosing) return;
        lastFocusBeforeDetail = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        state.activeRepo = repo;
        state.activeQaHistory = [];
        state.codeState = { loadedRepo: '', currentPath: '', entries: [], currentFile: null, wrap: state.codeState.wrap };

        const detailAvatar = $('#detail-avatar');
        detailAvatar.classList.remove('hidden');
        if (detailAvatar.previousElementSibling?.classList.contains('avatar-fallback')) detailAvatar.previousElementSibling.remove();
        detailAvatar.dataset.initial = (repo.author || 'G').slice(0, 1);
        detailAvatar.src = safeUrl(repo.avatar);

        $('#detail-repo-name').textContent = repo.fullName;
        const metaParts = [`★ ${repo.stars || '0'}`];
        if (repo.isPrivate) metaParts.push('私有');
        else if (repo.starsToday) metaParts.push(repo.starsToday);
        else if (repo.language) metaParts.push(repo.language);
        $('#detail-author-meta').textContent = metaParts.join(' · ');
        $('#detail-github-link').href = safeUrl(repo.url);
        $('#readme-gh-link').href = safeUrl(repo.url);
        $('#detail-wiki-link').href = safeUrl(`https://deepwiki.com/${repo.fullName}`);
        const isBookmarked = Boolean(state.bookmarks[repo.fullName]);
        const detailSaveBtn = $('#detail-save-btn');
        detailSaveBtn.classList.toggle('saved', isBookmarked);
        detailSaveBtn.setAttribute('aria-pressed', String(isBookmarked));
        syncDetailStarButton(repo.fullName);
        renderDetailHealthStrip(repo);
        const progressBar = $('#detail-progress-bar');
        if (progressBar) progressBar.style.transform = 'scaleX(0)';
        $('#detail-readme-text').textContent = '加载中...';
        $('#qa-thread').innerHTML = `<p class="qa-empty">点快捷问题或在底部输入框提问，${escapeHtml(getActiveAiLabel())} 会用大白话回复。</p>`;
        $('#code-dir-list').innerHTML = '';
        $('#code-file-view').classList.add('hidden');
        $('#code-ai-explain').classList.add('hidden');
        $('#note-textarea').value = state.notes[repo.fullName]?.text || '';
        $('#note-save-status').textContent = state.notes[repo.fullName]?.text ? '已从本地恢复' : '仅保存在手机本地';
        $('#detail-scroll').scrollTop = 0;

        clearTimeout(detailSeenTimer);
        detailSeenTimer = setTimeout(() => {
            if (state.activeRepo?.fullName === repo.fullName) {
                markRepoSeen(repo.fullName);
            }
        }, 800);

        renderCarousel(repo, []);
        $('#detail-overlay').classList.remove('hidden');
        syncFloatingTranslatePill();
        switchDetailTab('ai', false);

        const w = Math.max(1, $('#app')?.clientWidth || window.innerWidth || 390);
        detailSpring.set(w);
        applyDetailProgress(w);
        requestAnimationFrame(() => {
            detailSpring.to(0, { v0: -w * 2.4, update: (x) => applyDetailProgress(x) });
            $('#detail-back')?.focus({ preventScroll: true });
        });

        fetchRepoDetailCached(repo.author, repo.name, { isPrefetch: false })
            .then((data) => {
                if (!data || state.activeRepo?.fullName !== repo.fullName) return;
                if (Array.isArray(data.images) && data.images.length > 0) renderCarousel(repo, data.images);
                $('#detail-readme-text').textContent = data.readmePreview || '（暂无 README）';
                if (!repo.pushedAt && data.pushedAt) repo.pushedAt = data.pushedAt;
                if (!repo.license && data.license) repo.license = data.license;
                renderDetailHealthStrip(repo);
            })
            .catch(() => {
                if (state.activeRepo?.fullName === repo.fullName) $('#detail-readme-text').textContent = '（README 预览加载失败）';
            });

        refreshRemoteStarState(repo);
        requestExplanation(repo, false);
    }

    function closeDetail() {
        clearTimeout(detailSeenTimer);
        if (detailClosing || !state.activeRepo) return;
        detailClosing = true;
        const w = Math.max(1, $('#app')?.clientWidth || window.innerWidth || 390);
        detailSpring.to(w, {
            v0: w * 1.4,
            update: (x) => applyDetailProgress(x),
            done: finishCloseDetail,
        });
    }

    function appendQaMessage(role, text) {
        const thread = $('#qa-thread');
        thread.querySelector('.qa-empty')?.remove();
        const el = document.createElement('div');
        el.className = `qa-msg ${role}`;
        const aiInit = (getActiveAiLabel().slice(0, 1) || 'A').toUpperCase();
        el.innerHTML = `<div class="qa-avatar ${role}">${role === 'user' ? '我' : escapeHtml(aiInit)}</div><div class="qa-bubble">${escapeHtml(text)}</div>`;
        thread.appendChild(el);
        $('#detail-scroll').scrollTop = $('#detail-scroll').scrollHeight;
        return el;
    }

    async function sendQaQuestion(question) {
        const repo = state.activeRepo;
        const cleanQ = String(question || '').trim();
        if (!repo || !cleanQ) return;
        if (!isAiReady()) {
            showToast('请先配置 AI API Key');
            openSheet('gemini-sheet');
            return;
        }
        if (state.activeDetailTab !== 'ai') switchDetailTab('ai');

        appendQaMessage('user', cleanQ);
        const loadingEl = appendQaMessage('ai', '正在翻 README...');
        const sendBtn = $('#qa-send-btn');
        sendBtn.disabled = true;
        try {
            const res = await fetch('/api/ask', {
                method: 'POST',
                headers: apiHeaders(),
                body: JSON.stringify({
                    owner: repo.author,
                    repo: repo.name,
                    description: repo.description,
                    language: repo.language,
                    question: cleanQ,
                    history: state.activeQaHistory,
                    model: getActiveAiModel(),
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || '回复失败');
            const answer = data.answer || '没有收到回答，请重试';
            loadingEl.querySelector('.qa-bubble').textContent = answer;
            state.activeQaHistory.push({ role: 'user', text: cleanQ });
            state.activeQaHistory.push({ role: 'model', text: answer });
        } catch (err) {
            loadingEl.querySelector('.qa-bubble').textContent = `出错了：${err.message}`;
        } finally {
            sendBtn.disabled = false;
        }
    }

    async function loadNetworkInfo() {
        const box = $('#network-urls-box');
        try {
            const res = await fetch('/api/network-info');
            if (!res.ok) throw new Error('cloud');
            const info = await res.json();
            const rows = [];
            for (const l of info.lanUrls || []) rows.push({ label: `同 Wi-Fi 手机（${l.name}）`, url: l.url });
            for (const t of info.tailscaleUrls || []) rows.push({ label: `Tailscale 远程（${t.name}）`, url: t.url });
            rows.push({ label: '电脑预览', url: info.localUrl });

            box.innerHTML = rows.map((r) => `
                <div class="url-copy-row">
                    <div class="url-copy-info"><span>${escapeHtml(r.label)}</span><code>${escapeHtml(r.url)}</code></div>
                    <button class="copy-btn" type="button" data-copy-url="${escapeHtml(r.url)}">复制</button>
                </div>
            `).join('');
            box.querySelectorAll('.copy-btn').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    try { await navigator.clipboard.writeText(btn.dataset.copyUrl); showToast('已复制地址'); }
                    catch { showToast(btn.dataset.copyUrl); }
                });
            });
        } catch {
            box.innerHTML = `<div class="url-copy-row"><div class="url-copy-info"><span>当前地址</span><code>${escapeHtml(location.origin)}</code></div></div>`;
        }
    }

    function bindEvents() {
        // 顶栏按钮 & 频道切换
        $('#ai-status-btn').addEventListener('click', () => openSheet('gemini-sheet'));
        $('#import-btn').addEventListener('click', () => {
            $('#add-repo-error').classList.add('hidden');
            openSheet('add-modal');
            setTimeout(() => $('#add-repo-input').focus(), 140);
        });
        $('#channel-tabs').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-channel]');
            if (btn) switchChannel(btn.dataset.channel, true);
        });

        $('#bar-discover').addEventListener('click', (e) => {
            const btn = e.target.closest('.chip');
            if (!btn) return;
            if (btn.dataset.since) {
                state.since = btn.dataset.since;
                $$('#bar-discover .chip[data-since]').forEach((b) => b.classList.toggle('active', b === btn));
                fetchDiscoverFeed({ append: false });
            } else if ('lang' in btn.dataset) {
                state.language = btn.dataset.lang;
                $$('#bar-discover .chip:not([data-since])').forEach((b) => b.classList.toggle('active', b === btn));
                fetchDiscoverFeed({ append: false });
            }
        });
        $('#bar-latest').addEventListener('click', (e) => {
            const btn = e.target.closest('.chip');
            if (!btn) return;
            state.latestLang = btn.dataset.lang || '';
            $$('#bar-latest .chip').forEach((b) => b.classList.toggle('active', b === btn));
            fetchDiscoverFeed({ append: false });
        });
        $('#bar-topics').addEventListener('click', (e) => {
            const btn = e.target.closest('.chip');
            if (!btn) return;
            $$('#bar-topics .chip').forEach((b) => b.classList.toggle('active', b === btn));
            state.topicQuery = { label: btn.dataset.topicLabel || '分类', q: btn.dataset.q || '', topic: btn.dataset.topic || '' };
            fetchDiscoverFeed({ append: false });
        });

        $('#setup-banner-btn').addEventListener('click', () => openSheet('gemini-sheet'));
        $('#setup-banner-close').addEventListener('click', () => {
            state.bannerDismissed = true;
            localStorage.setItem(KEYS.bannerDismissed, '1');
            $('#setup-banner').classList.add('hidden');
        });
        $('#discover-translate-btn').addEventListener('click', () => translateBatchSilently(state.discover.repos, { manual: true, btnSel: '#discover-translate-btn' }));
        $('#discover-retry').addEventListener('click', () => fetchDiscoverFeed({ append: false }));
        $('#discover-more-retry').addEventListener('click', () => fetchDiscoverFeed({ append: true }));

        // 搜索页
        const searchInput = $('#search-input');
        const searchClear = $('#search-clear');
        searchInput.addEventListener('input', () => searchClear.classList.toggle('hidden', !searchInput.value));
        searchClear.addEventListener('click', () => {
            searchInput.value = '';
            searchClear.classList.add('hidden');
            searchInput.focus();
        });
        $('#search-form').addEventListener('submit', (e) => {
            e.preventDefault();
            state.search.query = searchInput.value.trim();
            fetchSearchFeed({ append: false });
            searchInput.blur();
        });
        $('#hot-keywords').addEventListener('click', (e) => {
            const btn = e.target.closest('.chip');
            if (!btn) return;
            searchInput.value = btn.dataset.kw;
            searchClear.classList.remove('hidden');
            state.search.query = btn.dataset.kw;
            fetchSearchFeed({ append: false });
        });
        $('#search-translate-btn').addEventListener('click', () => translateBatchSilently(state.search.repos, { manual: true, btnSel: '#search-translate-btn' }));
        $('#search-retry').addEventListener('click', () => fetchSearchFeed({ append: false }));
        $('#search-more-retry').addEventListener('click', () => fetchSearchFeed({ append: true }));

        // 收藏页
        $('#saved-tabs').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-stab]');
            if (btn) switchSavedTab(btn.dataset.stab);
        });
        $('#saved-refresh-btn').addEventListener('click', () => switchSavedTab(state.savedTab, { refresh: true }));
        $('#saved-translate-btn').addEventListener('click', () => translateBatchSilently(state.saved.repos, { manual: true, btnSel: '#saved-translate-btn' }));
        $('#saved-more-retry').addEventListener('click', () => fetchGithubSync({ type: state.savedTab, append: true }));
        $('#saved-go-github').addEventListener('click', () => openSheet('gh-sheet'));
        $('#saved-go-discover').addEventListener('click', () => goToPage(0));

        // 卡片点击与键盘打开（三页通用委托）
        let longPressSuppressUntil = 0;
        $('#pager').addEventListener('click', (e) => {
            if (Date.now() < longPressSuppressUntil) return;
            const target = e.target instanceof Element ? e.target : null;
            if (!target) return;
            const saveBtn = target.closest('[data-action="save"]');
            if (saveBtn) {
                e.stopPropagation();
                toggleBookmark(saveBtn.dataset.fullname);
                return;
            }
            const card = target.closest('.note-card');
            if (!card) return;
            const repo = findRepoByFullName(card.dataset.fullname);
            if (repo) openDetail(repo);
        });
        $('#pager').addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            const target = e.target instanceof Element ? e.target : null;
            if (!target || !target.classList.contains('note-card')) return;
            e.preventDefault();
            const repo = findRepoByFullName(target.dataset.fullname);
            if (repo) openDetail(repo);
        });

        // 底栏单击切换
        $$('#dock .dock-item').forEach((item, idx) => {
            item.addEventListener('click', () => goToPage(idx));
        });

        // 我的：FlClash 全套主题与外观设置
        $('#theme-mode-group').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-theme-mode]');
            if (!btn) return;
            state.themeMode = btn.dataset.themeMode;
            localStorage.setItem(KEYS.themeMode, state.themeMode);
            applyTheme();
        });
        $('#pure-black-group').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-pure]');
            if (!btn) return;
            state.pureBlack = btn.dataset.pure === '1';
            localStorage.setItem(KEYS.pureBlack, state.pureBlack ? '1' : '0');
            applyTheme();
        });
        $('#accent-swatches').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-accent-pick]');
            if (!btn) return;
            state.accent = btn.dataset.accentPick;
            localStorage.setItem(KEYS.accent, state.accent);
            applyTheme();
            if (btn.dataset.label) showToast(btn.dataset.label);
        });
        $('#swatch-add').addEventListener('click', () => $('#custom-color-input').click());
        $('#custom-color-input').addEventListener('input', (e) => {
            const hex = e.target.value;
            state.customAccent = hex;
            state.accent = 'custom';
            localStorage.setItem(KEYS.customAccent, hex);
            localStorage.setItem(KEYS.accent, 'custom');
            applyTheme();
        });
        $('#accent-reset-btn').addEventListener('click', () => {
            state.accent = 'coral';
            state.colorStyle = 'vivid';
            localStorage.setItem(KEYS.accent, 'coral');
            localStorage.setItem(KEYS.colorStyle, 'vivid');
            applyTheme();
            showToast('已恢复默认配色');
        });
        $('#row-color-style').addEventListener('click', () => {
            openCustomPicker({
                title: '配色风格',
                options: COLOR_STYLE_OPTIONS,
                selectedValue: state.colorStyle,
                searchable: false,
                onSelect: (val) => {
                    if (!COLOR_STYLE_LABELS[val]) return;
                    state.colorStyle = val;
                    localStorage.setItem(KEYS.colorStyle, state.colorStyle);
                    applyTheme();
                },
            });
        });
        $('#dock-style-group').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-dock-style]');
            if (!btn) return;
            state.dockStyle = btn.dataset.dockStyle;
            localStorage.setItem(KEYS.dockStyle, state.dockStyle);
            applyTheme();
        });
        $('#tab-anim-group').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-tab-anim]');
            if (!btn) return;
            state.tabAnim = btn.dataset.tabAnim;
            localStorage.setItem(KEYS.tabAnim, state.tabAnim);
            applyTheme();
        });
        $('#glass-group').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-glass]');
            if (!btn) return;
            state.glass = btn.dataset.glass;
            localStorage.setItem(KEYS.glass, state.glass);
            applyTheme();
        });
        window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
            if (state.themeMode === 'system') applyTheme();
        });

        $('#row-github').addEventListener('click', () => openSheet('gh-sheet'));
        $('#row-ai').addEventListener('click', () => openSheet('gemini-sheet'));
        $('#row-mobile').addEventListener('click', () => openSheet('mobile-sheet'));
        $$('[data-stat-jump]').forEach((btn) => {
            btn.addEventListener('click', () => {
                state.savedTab = btn.dataset.statJump;
                state.savedLoaded = true;
                switchSavedTab(state.savedTab);
                goToPage(2);
            });
        });

        $$('[data-close-sheet]').forEach((btn) => btn.addEventListener('click', () => closeSheet(btn.dataset.closeSheet)));
        $$('.modal-backdrop').forEach((bd) => {
            bd.addEventListener('click', (e) => { if (e.target === bd) closeSheet(bd.id); });
        });

        // Multi-AI 配置面板
        $('#btn-ai-new-profile').addEventListener('click', () => {
            applyAiPreset('agnes');
            showToast('选择预设或自定义填写其他 AI');
        });
        $('#ai-profile-list').addEventListener('click', (e) => {
            const editBtn = e.target.closest('[data-edit-profile]');
            if (editBtn) { e.stopPropagation(); loadProfileIntoEditor(editBtn.dataset.editProfile); return; }
            const row = e.target.closest('.ai-profile-row');
            if (!row) return;
            const pid = row.dataset.profileId;
            loadProfileIntoEditor(pid);
            if (pid !== state.aiActiveId) switchActiveAiProfile(pid);
        });
        $('#ai-presets').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-preset-id]');
            if (btn) applyAiPreset(btn.dataset.presetId);
        });
        $('#ai-provider-group').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-ai-provider]');
            if (!btn) return;
            syncProviderEditorUI(btn.dataset.aiProvider);
            populateModelSelect([], $('#ai-model-input').value.trim(), btn.dataset.aiProvider);
        });
        $('#toggle-key-vis').addEventListener('click', () => {
            const inp = $('#api-key-input');
            inp.type = inp.type === 'password' ? 'text' : 'password';
            $('#toggle-key-vis').textContent = inp.type === 'password' ? '显示' : '隐藏';
        });
        $('#model-picker-btn').addEventListener('click', openModelPicker);
        $('#ai-model-input').addEventListener('input', (e) => {
            updateModelPickerLabel(e.target.value, state.aiEditorProvider, state.aiEditorModels);
        });
        $('#picker-search-input').addEventListener('input', (e) => renderPickerList(e.target.value));
        $('#picker-options').addEventListener('click', (e) => {
            const btn = e.target.closest('.picker-opt[data-picker-val]');
            if (!btn || !state.pickerConfig) return;
            const val = btn.dataset.pickerVal;
            const cfg = state.pickerConfig;
            const cb = cfg.onSelect;
            if (!cfg.keepOpen) closeSheet('picker-sheet');
            cb?.(val);
        });
        $('#btn-test-key').addEventListener('click', () => saveAiProfile({ testFirst: true }));
        $('#btn-save-ai').addEventListener('click', () => saveAiProfile({ testFirst: false }));
        $('#btn-delete-ai').addEventListener('click', deleteEditingAiProfile);

        // GitHub 登录
        $$('.gh-mode-tab').forEach((tab) => {
            tab.addEventListener('click', () => {
                const mode = tab.dataset.ghmode;
                $$('.gh-mode-tab').forEach((t) => t.classList.toggle('active', t === tab));
                $('#gh-panel-token').classList.toggle('hidden', mode !== 'token');
                $('#gh-panel-username').classList.toggle('hidden', mode !== 'username');
                $('#gh-panel-device').classList.toggle('hidden', mode !== 'device');
                $('#gh-auth-result').classList.add('hidden');
            });
        });
        $('#toggle-gh-token-vis').addEventListener('click', () => {
            const inp = $('#gh-token-input');
            inp.type = inp.type === 'password' ? 'text' : 'password';
            $('#toggle-gh-token-vis').textContent = inp.type === 'password' ? '显示' : '隐藏';
        });
        $('#btn-gh-token-login').addEventListener('click', loginWithGhToken);
        $('#btn-gh-username-login').addEventListener('click', loginWithGhUsername);
        $('#btn-gh-device-start').addEventListener('click', startGithubDeviceFlow);
        $('#gh-device-copy').addEventListener('click', async () => {
            try { await navigator.clipboard.writeText($('#gh-device-code').textContent); showToast('已复制设备码'); }
            catch { showToast($('#gh-device-code').textContent); }
        });
        $('#gh-jump-stars').addEventListener('click', () => {
            closeSheet('gh-sheet');
            state.savedTab = 'starred';
            state.savedLoaded = true;
            switchSavedTab('starred');
            goToPage(2);
        });
        $('#gh-logout-btn').addEventListener('click', logoutGithub);

        // 导入链接
        $('#add-modal').querySelectorAll('.example-chip').forEach((chip) => {
            chip.addEventListener('click', () => {
                $('#add-repo-input').value = chip.dataset.repo;
                submitAddRepo(chip.dataset.repo);
            });
        });
        $('#add-repo-form').addEventListener('submit', (e) => {
            e.preventDefault();
            submitAddRepo($('#add-repo-input').value);
        });

        // 详情页
        $('#detail-back').addEventListener('click', closeDetail);
        $('#detail-save-btn').addEventListener('click', () => {
            if (state.activeRepo) toggleBookmark(state.activeRepo.fullName, state.activeRepo);
        });
        $('#detail-gh-star-btn').addEventListener('click', toggleRemoteGithubStar);
        $$('#detail-tabs .xhs-detail-tab').forEach((btn) => btn.addEventListener('click', () => switchDetailTab(btn.dataset.dtab)));

        // 全局 Escape 关闭抽屉或详情页（WCAG 2.2 键盘交互）
        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            const openSheets = $$('.modal-backdrop:not(.hidden)');
            if (openSheets.length > 0) {
                e.preventDefault();
                closeSheet(openSheets[openSheets.length - 1].id);
                return;
            }
            if (state.activeRepo && !detailClosing) {
                e.preventDefault();
                closeDetail();
            }
        });
        $('#quick-q-chips').addEventListener('click', (e) => {
            const btn = e.target.closest('button[data-q]');
            if (btn) sendQaQuestion(btn.dataset.q);
        });
        $('#qa-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const inp = $('#qa-input');
            const q = inp.value.trim();
            if (!q) return;
            inp.value = '';
            sendQaQuestion(q);
        });

        // 源码浏览器
        $('#code-breadcrumbs').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-crumb-path]');
            if (btn) loadTreePath(btn.dataset.crumbPath);
        });
        $('#code-filter-input').addEventListener('input', renderDirEntries);
        $('#code-dir-list').addEventListener('click', (e) => {
            const btn = e.target.closest('.code-entry');
            if (btn) loadTreePath(btn.dataset.entryPath);
        });
        $('#code-back-dir').addEventListener('click', () => loadTreePath(state.codeState.currentPath));
        $('#code-wrap-btn').addEventListener('click', () => {
            state.codeState.wrap = !state.codeState.wrap;
            $('#code-content').classList.toggle('wrap', state.codeState.wrap);
            $('#code-wrap-btn').textContent = state.codeState.wrap ? '不换行' : '换行';
        });
        $('#code-explain-btn').addEventListener('click', explainCurrentCodeFile);

        // 私人笔记
        $('#note-textarea').addEventListener('input', () => {
            const repo = state.activeRepo;
            if (!repo) return;
            $('#note-save-status').textContent = '保存中...';
            clearTimeout(noteSaveTimer);
            noteSaveTimer = setTimeout(() => {
                const text = $('#note-textarea').value;
                if (text.trim()) state.notes[repo.fullName] = { text, updatedAt: Date.now() };
                else delete state.notes[repo.fullName];
                saveJson(KEYS.notes, state.notes);
                updateCardInPlace(repo.fullName);
                updateCacheStats();
                $('#note-save-status').textContent = text.trim() ? '已自动保存' : '仅保存在手机本地';
            }, 300);
        });
        $('#note-clear-btn').addEventListener('click', () => {
            const repo = state.activeRepo;
            if (!repo) return;
            $('#note-textarea').value = '';
            delete state.notes[repo.fullName];
            saveJson(KEYS.notes, state.notes);
            updateCardInPlace(repo.fullName);
            updateCacheStats();
            $('#note-save-status').textContent = '已清空';
            showToast('已清空笔记');
        });

        const autoToggle = $('#auto-translate-toggle');
        autoToggle.checked = state.autoTranslate;
        autoToggle.addEventListener('change', () => {
            state.autoTranslate = autoToggle.checked;
            localStorage.setItem(KEYS.autoTranslate, String(state.autoTranslate));
            if (state.autoTranslate && isAiReady()) scanVisibleCardsForTranslation();
            syncFloatingTranslatePill();
        });

        // 悬浮翻译胶囊：点击立即翻译当前屏幕附近未译卡片
        $('#float-translate-btn')?.addEventListener('click', () => {
            if (!isAiReady()) {
                showToast('请先配置 Gemini / Agnes 或其他 AI 的 API Key');
                openSheet('gemini-sheet');
                return;
            }
            if (txQueue.running) {
                showToast('正在自动翻译当前屏幕卡片...');
                return;
            }
            scanVisibleCardsForTranslation({ manual: true });
        });

        // 滚动监听：驱动悬浮胶囊显示 + 兜底扫描当前视口未译卡片
        for (const scrollerSel of ['#discover-scroll', '#search-scroll', '#saved-scroll']) {
            $(scrollerSel)?.addEventListener('scroll', () => {
                syncFloatingTranslatePill();
                clearTimeout(txQueue.scrollTimer);
                txQueue.scrollTimer = setTimeout(() => {
                    syncFloatingTranslatePill();
                    if (isAiReady() && state.autoTranslate) scanVisibleCardsForTranslation();
                }, 220);
            }, { passive: true });
        }
        $('#btn-clear-cache').addEventListener('click', () => {
            state.cardCache = {};
            state.explainCache = {};
            txQueue.cooldown.clear();
            localStorage.removeItem(KEYS.cardCache);
            localStorage.removeItem(KEYS.explainCache);
            updateCacheStats();
            syncFloatingTranslatePill();
            showToast('已清理 AI 缓存');
        });

        // ===== v13: 发现页「未看」轻开关 =====
        const unseenBtn = $('#discover-unseen-btn');
        if (unseenBtn) {
            unseenBtn.classList.toggle('active', state.hideSeen);
            unseenBtn.setAttribute('aria-pressed', String(state.hideSeen));
            unseenBtn.addEventListener('click', () => {
                state.hideSeen = !state.hideSeen;
                try { localStorage.setItem(KEYS.hideSeen, state.hideSeen ? '1' : '0'); } catch { /* noop */ }
                unseenBtn.classList.toggle('active', state.hideSeen);
                unseenBtn.setAttribute('aria-pressed', String(state.hideSeen));
                renderDiscoverFromCache();
                showToast(state.hideSeen ? '已开启：仅看未读项目' : '已显示全部项目', { type: 'info', duration: 1600 });
            });
        }

        // ===== v13: 收藏页搜索 + 标签筛选 + 安全备份 =====
        const savedSearchInput = $('#saved-search-input');
        const savedSearchClear = $('#saved-search-clear');
        if (savedSearchInput) {
            savedSearchInput.addEventListener('input', () => {
                const val = savedSearchInput.value;
                savedSearchClear?.classList.toggle('hidden', !val);
                clearTimeout(savedSearchTimer);
                savedSearchTimer = setTimeout(() => {
                    state.savedSearchQuery = val;
                    applySavedFiltersAndRender();
                }, 150);
            });
        }
        savedSearchClear?.addEventListener('click', () => {
            clearTimeout(savedSearchTimer);
            if (savedSearchInput) savedSearchInput.value = '';
            savedSearchClear.classList.add('hidden');
            state.savedSearchQuery = '';
            applySavedFiltersAndRender();
            savedSearchInput?.focus();
        });
        $('#saved-filter-reset')?.addEventListener('click', () => {
            clearTimeout(savedSearchTimer);
            if (savedSearchInput) savedSearchInput.value = '';
            savedSearchClear?.classList.add('hidden');
            state.savedSearchQuery = '';
            state.savedActiveTag = 'all';
            renderSavedTagBar();
            applySavedFiltersAndRender();
        });
        $('#saved-tag-bar')?.addEventListener('click', (e) => {
            const chip = e.target.closest('.gn-tag-chip[data-saved-tag]');
            if (!chip) return;
            const tag = chip.dataset.savedTag;
            if (tag === '__add__') {
                openCreateGlobalTagPicker();
                return;
            }
            state.savedActiveTag = state.savedActiveTag === tag && tag !== 'all' ? 'all' : tag;
            renderSavedTagBar();
            applySavedFiltersAndRender();
        });
        $('#saved-backup-btn')?.addEventListener('click', openBackupPicker);
        $('#backup-import-input')?.addEventListener('change', (e) => {
            const file = e.target.files?.[0];
            if (file) handleBackupImportFile(file);
            e.target.value = '';
        });

        // ===== v13: 详情页 2px 阅读进度 Hairline + 3 格快捷动作 =====
        const detailScrollEl = $('#detail-scroll');
        const detailProgressBar = $('#detail-progress-bar');
        if (detailScrollEl && detailProgressBar) {
            detailScrollEl.addEventListener('scroll', () => {
                if (detailProgressRaf) return;
                detailProgressRaf = requestAnimationFrame(() => {
                    detailProgressRaf = 0;
                    const maxScroll = Math.max(0, detailScrollEl.scrollHeight - detailScrollEl.clientHeight);
                    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, detailScrollEl.scrollTop / maxScroll)) : 0;
                    detailProgressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
                });
            }, { passive: true });
        }
        $('#detail-copy-clone')?.addEventListener('click', (e) => {
            const repo = state.activeRepo;
            if (!repo) return;
            const cmd = `git clone https://github.com/${repo.fullName}.git`;
            copyWithButtonFeedback(e.currentTarget, cmd);
        });
        $('#detail-copy-md')?.addEventListener('click', (e) => {
            const repo = state.activeRepo;
            if (!repo) return;
            const cardAi = state.cardCache[repo.fullName];
            const title = cardAi?.xhsTitle || repo.name;
            const summary = cardAi?.hook || repo.description || '';
            const md = `### [${title}](https://github.com/${repo.fullName})\n- 仓库：\`${repo.fullName}\`（★ ${repo.stars || '0'}）\n${summary ? `- 亮点：${summary}\n` : ''}`;
            copyWithButtonFeedback(e.currentTarget, md);
        });
        $('#detail-tag-btn')?.addEventListener('click', () => {
            if (state.activeRepo) openTagPickerForRepo(state.activeRepo);
        });

        // ===== v13: #pager pointerdown 65ms+8px 防误触预取 & 长按打标签 =====
        const pagerEl = $('#pager');
        if (pagerEl) {
            let pfTimer = null;
            let lpTimer = null;
            let pfPid = null;
            let pfStartX = 0;
            let pfStartY = 0;
            const cancelCardPointerTimers = () => {
                clearTimeout(pfTimer);
                clearTimeout(lpTimer);
                pfTimer = null;
                lpTimer = null;
                pfPid = null;
            };
            pagerEl.addEventListener('pointerdown', (e) => {
                if (!e.isPrimary) return;
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                const target = e.target;
                if (!(target instanceof Element)) return;
                if (target.closest('button, a, input, textarea, select')) return;
                const card = target.closest('.note-card[data-fullname]');
                if (!card) return;
                const fullName = card.dataset.fullname;
                const repo = findRepoByFullName(fullName);
                if (!repo) return;

                cancelCardPointerTimers();
                pfPid = e.pointerId;
                pfStartX = e.clientX;
                pfStartY = e.clientY;
                pfTimer = setTimeout(() => {
                    pfTimer = null;
                    if (repo.author && repo.name) {
                        fetchRepoDetailCached(repo.author, repo.name, { isPrefetch: true });
                    }
                }, 65);
                lpTimer = setTimeout(() => {
                    lpTimer = null;
                    if (!state.activeRepo && !isAnySheetOpen()) {
                        longPressSuppressUntil = Date.now() + 480;
                        openTagPickerForRepo(repo);
                    }
                }, 520);
            }, { passive: true });
            pagerEl.addEventListener('pointermove', (e) => {
                if (e.pointerId !== pfPid) return;
                if (Math.hypot(e.clientX - pfStartX, e.clientY - pfStartY) > 8) {
                    cancelCardPointerTimers();
                }
            }, { passive: true });
            pagerEl.addEventListener('pointerup', (e) => {
                if (e.pointerId === pfPid) cancelCardPointerTimers();
            }, { passive: true });
            pagerEl.addEventListener('pointercancel', cancelCardPointerTimers, { passive: true });
        }

        window.addEventListener('resize', () => {
            const x = -state.pageIndex * getPagerWidth();
            pagerSpring.set(x);
            applyPagerX(x, 0);
            syncAllThumbs(false);
        });

        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js').catch(() => {});
        }

        document.addEventListener('error', (e) => {
            const img = e.target;
            if (!(img instanceof HTMLImageElement)) return;
            if (!img.matches('.note-author img, #detail-avatar')) return;
            const initial = (img.dataset.initial || 'G').slice(0, 1).toUpperCase();
            if (img.id === 'detail-avatar') {
                img.classList.add('hidden');
                if (!img.previousElementSibling?.classList.contains('avatar-fallback')) {
                    const dot = document.createElement('span');
                    dot.className = 'avatar-fallback';
                    dot.textContent = initial;
                    img.parentNode?.insertBefore(dot, img);
                }
            } else {
                const dot = document.createElement('span');
                dot.className = 'avatar-fallback';
                dot.textContent = initial;
                img.replaceWith(dot);
            }
        }, true);
    }

    function init() {
        applyTheme();
        bindEvents();
        syncSavedFilterBarVisibility();
        renderSavedTagBar();
        setupPressSurface();
        setupPagerSwipe();
        setupDockScrubbing();
        setupDetailDragBack();
        setupSheetDragDismiss();
        setupInfiniteScroll();
        updateAiStatusUI();

        const x = -state.pageIndex * getPagerWidth();
        pagerSpring.set(x);
        requestAnimationFrame(() => {
            applyPagerX(x, 0);
            syncAllThumbs(false);
        });
        fetchDiscoverFeed({ append: false });
    }

    init();
})();
