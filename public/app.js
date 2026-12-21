(() => {
    'use strict';

    const KEYS = {
        apiKey: 'gitnote_api_key',
        model: 'gitnote_model',
        autoTranslate: 'gitnote_auto_translate',
        bookmarks: 'gitnote_bookmarks_v1',
        notes: 'gitnote_notes_v1',
        cardCache: 'gitnote_card_cache_v1',
        explainCache: 'gitnote_explain_cache_v1',
        bannerDismissed: 'gitnote_banner_dismissed',
        ghToken: 'gitnote_gh_token',
        ghUser: 'gitnote_gh_user_v1',
        ghClientId: 'gitnote_gh_client_id',
        ghStarredSet: 'gitnote_gh_starred_set_v1',
        themeMode: 'gitnote_theme_mode',
        accent: 'gitnote_accent',
        pureBlack: 'gitnote_pure_black',
    };

    const ACCENT_LABELS = {
        monochrome: '极简石墨',
        ocean: '冰川蓝',
        sage: '雾霭绿',
        iris: '柔雾紫',
        crimson: '绯红',
    };
    const THEME_MODE_LABELS = {
        light: '浅色',
        dark: '深色',
        system: '跟随系统',
    };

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
            // Quota full — silently ignore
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

    const storedGhUser = loadJson(KEYS.ghUser, null);
    const savedAccentRaw = localStorage.getItem(KEYS.accent) || 'monochrome';
    const state = {
        nav: 'discover',
        channel: 'discover',
        since: 'daily',
        language: '',
        latestLang: '',
        topicQuery: { label: 'AI Agent', q: 'ai agent', topic: '' },
        searchQuery: '',
        page: 1,
        hasMore: true,
        loading: false,
        loadingMore: false,
        lastLoadAt: 0,
        repos: [],
        apiKey: localStorage.getItem(KEYS.apiKey) || '',
        model: localStorage.getItem(KEYS.model) || 'auto',
        autoTranslate: localStorage.getItem(KEYS.autoTranslate) !== 'false',
        bookmarks: loadJson(KEYS.bookmarks, {}),
        notes: loadJson(KEYS.notes, {}),
        cardCache: loadJson(KEYS.cardCache, {}),
        explainCache: loadJson(KEYS.explainCache, {}),
        bannerDismissed: localStorage.getItem(KEYS.bannerDismissed) === '1',
        ghToken: localStorage.getItem(KEYS.ghToken) || '',
        ghUser: storedGhUser,
        ghClientId: localStorage.getItem(KEYS.ghClientId) || '',
        ghStarredCache: loadJson(KEYS.ghStarredSet, {}),
        themeMode: localStorage.getItem(KEYS.themeMode) || 'system',
        accent: ACCENT_LABELS[savedAccentRaw] ? savedAccentRaw : 'monochrome',
        pureBlack: localStorage.getItem(KEYS.pureBlack) === '1',
        savedTab: storedGhUser ? 'starred' : 'local',
        savedState: {
            repos: [],
            page: 1,
            hasMore: false,
            loading: false,
            loadingMore: false,
            lastLoadAt: 0,
            loadedKey: '',
        },
        activeRepo: null,
        activeQaHistory: [],
        activeDetailTab: 'ai',
        codeState: {
            loadedRepo: '',
            currentPath: '',
            entries: [],
            currentFile: null,
            wrap: false,
        },
        translating: false,
    };

    let toastTimer = null;
    let noteSaveTimer = null;
    let devicePollTimer = null;
    let feedAbortCtrl = null;
    let feedReqSeq = 0;
    let savedAbortCtrl = null;
    let savedReqSeq = 0;
    let detailClosing = false;

    /* ========= Gliding Spring Indicators (prism_ui SegmentedControl) ========= */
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

    function syncAllThumbs(animate = true) {
        syncSegmentedThumb('#top-tabs', '#top-tabs-thumb', '.top-tab.active', { animate });
        syncSegmentedThumb('#saved-tabs', '#saved-tabs-thumb', '.seg-btn.active', { animate });
        syncSegmentedThumb('#detail-tabs', '#detail-tabs-thumb', '.seg-btn.active', { animate });
        syncSegmentedThumb('#theme-mode-group', '#theme-mode-thumb', '.seg-btn.active', { animate });
        positionDockLens(state.nav, { animate });
    }

    /* ========= Floating Liquid Glass Dock + Drag-to-Scrub ========= */
    function positionDockLens(navName, { animate = true } = {}) {
        const dock = $('#liquid-dock');
        const lens = $('#dock-lens');
        const target = dock?.querySelector(`.dock-item[data-nav="${navName}"]`);
        if (!dock || !lens || !target || target.offsetWidth === 0) return;

        if (!animate) lens.style.transition = 'none';
        lens.style.width = `${target.offsetWidth}px`;
        lens.style.transform = `translate3d(${target.offsetLeft}px, 0, 0)`;
        if (!animate) {
            void lens.offsetWidth;
            lens.style.transition = '';
        }
    }

    function setupDockScrubbing() {
        const dock = $('#liquid-dock');
        const lens = $('#dock-lens');
        if (!dock || !lens) return;

        let activePointer = null;
        let startX = 0;
        let dragging = false;
        let hoveredNav = state.nav;

        dock.addEventListener('pointerdown', (e) => {
            if (e.button !== 0 && e.pointerType === 'mouse') return;
            activePointer = e.pointerId;
            startX = e.clientX;
            dragging = false;
            hoveredNav = state.nav;
            dock.setPointerCapture?.(e.pointerId);
        });

        dock.addEventListener('pointermove', (e) => {
            if (e.pointerId !== activePointer) return;
            const dx = Math.abs(e.clientX - startX);
            if (!dragging && dx > 6) {
                dragging = true;
                lens.classList.add('dragging');
            }
            if (!dragging) return;

            const rect = dock.getBoundingClientRect();
            const items = $$('#liquid-dock .dock-item');
            const lensW = items[0]?.offsetWidth || (rect.width - 8) / 4;
            const relX = e.clientX - rect.left - lensW / 2;
            const clampedX = Math.max(4, Math.min(rect.width - lensW - 4, relX));
            lens.style.width = `${lensW}px`;
            lens.style.transform = `translate3d(${clampedX}px, 0, 0)`;

            const center = clampedX + lensW / 2;
            let nearest = items[0];
            let bestDist = Infinity;
            for (const it of items) {
                const itCenter = it.offsetLeft + it.offsetWidth / 2;
                const d = Math.abs(center - itCenter);
                if (d < bestDist) {
                    bestDist = d;
                    nearest = it;
                }
            }
            if (nearest && nearest.dataset.nav !== hoveredNav) {
                hoveredNav = nearest.dataset.nav;
                items.forEach((b) => b.classList.toggle('active', b === nearest));
            }
        });

        const endDrag = (e) => {
            if (e.pointerId !== activePointer) return;
            const wasDragging = dragging;
            activePointer = null;
            dragging = false;
            lens.classList.remove('dragging');
            if (wasDragging) {
                switchNav(hoveredNav);
            }
        };
        dock.addEventListener('pointerup', endDrag);
        dock.addEventListener('pointercancel', endDrag);
    }

    /* ========= Swipe-Right-to-Pop Detail (prism_ui drag_back.dart) ========= */
    function setupDetailDragBack() {
        const surface = $('#detail-surface');
        const scrim = $('#detail-scrim');
        if (!surface || !scrim) return;

        let tracking = false;
        let locked = false;
        let startX = 0;
        let startY = 0;
        let lastX = 0;
        let lastTime = 0;
        let velocity = 0;

        const shouldIgnore = (target, clientX, rect) => {
            if (!target) return true;
            if (target.closest('input, textarea, select, .carousel')) return true;
            const codePre = target.closest('.code-content');
            if (codePre && codePre.scrollWidth > codePre.clientWidth && clientX - rect.left > 34) return true;
            return false;
        };

        surface.addEventListener('touchstart', (e) => {
            if (detailClosing || e.touches.length !== 1) return;
            const rect = surface.getBoundingClientRect();
            const t = e.touches[0];
            if (shouldIgnore(e.target, t.clientX, rect)) return;
            tracking = true;
            locked = false;
            startX = t.clientX;
            startY = t.clientY;
            lastX = t.clientX;
            lastTime = performance.now();
            velocity = 0;
        }, { passive: true });

        surface.addEventListener('touchmove', (e) => {
            if (!tracking || e.touches.length !== 1) return;
            const t = e.touches[0];
            const dx = t.clientX - startX;
            const dy = t.clientY - startY;

            if (!locked) {
                if (dx > 12 && dx > Math.abs(dy) * 1.35) {
                    locked = true;
                    surface.style.transition = 'none';
                    scrim.style.transition = 'none';
                } else if (Math.abs(dy) > 12 || dx < -8) {
                    tracking = false;
                    return;
                }
            }
            if (!locked) return;

            const clamped = Math.max(0, dx);
            const now = performance.now();
            const dt = Math.max(1, now - lastTime);
            velocity = (t.clientX - lastX) / dt;
            lastX = t.clientX;
            lastTime = now;

            const w = surface.offsetWidth || 390;
            surface.style.transform = `translate3d(${clamped}px, 0, 0)`;
            surface.style.borderRadius = `${Math.min(28, clamped / 8)}px`;
            scrim.style.opacity = String(Math.max(0, 1 - clamped / w));
        }, { passive: true });

        const finish = () => {
            if (!tracking || !locked) {
                tracking = false;
                locked = false;
                return;
            }
            const dx = Math.max(0, lastX - startX);
            const w = surface.offsetWidth || 390;
            tracking = false;
            locked = false;

            if (dx > w * 0.34 || velocity > 0.65) {
                surface.style.transition = 'transform 220ms var(--spring-close), border-radius 220ms ease';
                scrim.style.transition = 'opacity 220ms ease';
                surface.style.transform = `translate3d(${w}px, 0, 0)`;
                scrim.style.opacity = '0';
                detailClosing = true;
                setTimeout(() => {
                    $('#detail-overlay').classList.add('hidden');
                    surface.style.transition = '';
                    surface.style.transform = '';
                    surface.style.borderRadius = '';
                    state.activeRepo = null;
                    detailClosing = false;
                }, 220);
            } else {
                surface.style.transition = 'transform 300ms var(--spring-bouncy), border-radius 300ms ease';
                scrim.style.transition = 'opacity 260ms ease';
                surface.style.transform = 'translate3d(0, 0, 0)';
                surface.style.borderRadius = '0px';
                scrim.style.opacity = '1';
            }
        };

        surface.addEventListener('touchend', finish);
        surface.addEventListener('touchcancel', finish);
    }

    /* ========= Pull-Down-to-Dismiss Sheets (prism_ui sheet.dart) ========= */
    function setupSheetDragDismiss() {
        $$('.modal-sheet').forEach((sheet) => {
            const backdrop = sheet.closest('.modal-backdrop');
            if (!backdrop) return;

            let tracking = false;
            let startY = 0;
            let lastY = 0;
            let lastTime = 0;
            let vy = 0;

            sheet.addEventListener('touchstart', (e) => {
                if (e.touches.length !== 1) return;
                if (sheet.scrollTop > 0 && !e.target.closest('.modal-handle, .modal-head')) return;
                if (!e.target.closest('.modal-handle, .modal-head') && sheet.scrollHeight > sheet.clientHeight) return;
                tracking = true;
                startY = e.touches[0].clientY;
                lastY = startY;
                lastTime = performance.now();
                vy = 0;
                sheet.style.transition = 'none';
            }, { passive: true });

            sheet.addEventListener('touchmove', (e) => {
                if (!tracking || e.touches.length !== 1) return;
                const y = e.touches[0].clientY;
                const dy = y - startY;
                if (dy < 0) return;
                const now = performance.now();
                vy = (y - lastY) / Math.max(1, now - lastTime);
                lastY = y;
                lastTime = now;
                sheet.style.transform = `translate3d(0, ${dy}px, 0)`;
            }, { passive: true });

            const end = () => {
                if (!tracking) return;
                const dy = Math.max(0, lastY - startY);
                tracking = false;
                if (dy > 90 || vy > 0.65) {
                    sheet.style.transition = 'transform 200ms var(--spring-close)';
                    sheet.style.transform = 'translate3d(0, 100%, 0)';
                    setTimeout(() => {
                        closeSheet(backdrop.id);
                        sheet.style.transition = '';
                        sheet.style.transform = '';
                    }, 190);
                } else {
                    sheet.style.transition = 'transform 280ms var(--spring-bouncy)';
                    sheet.style.transform = 'translate3d(0, 0, 0)';
                }
            };
            sheet.addEventListener('touchend', end);
            sheet.addEventListener('touchcancel', end);
        });
    }

    function applyTheme() {
        const mode = ['light', 'dark', 'system'].includes(state.themeMode) ? state.themeMode : 'system';
        const accent = ACCENT_LABELS[state.accent] ? state.accent : 'monochrome';
        const prefersDark = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
        const isDark = mode === 'dark' || (mode === 'system' && prefersDark);

        const html = document.documentElement;
        html.setAttribute('data-theme', isDark ? 'dark' : 'light');
        html.setAttribute('data-accent', accent);
        html.setAttribute('data-pure-black', state.pureBlack ? 'true' : 'false');
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', isDark ? (state.pureBlack ? '#000000' : '#0c0c0e') : '#f2f2f7');

        $$('#theme-mode-group .seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.themeMode === mode));
        const modeLabel = $('#theme-mode-label');
        if (modeLabel) modeLabel.textContent = THEME_MODE_LABELS[mode];
        const pb = $('#pure-black-toggle');
        if (pb) pb.checked = state.pureBlack;

        $$('#accent-swatches .swatch').forEach((b) => b.classList.toggle('active', b.dataset.accentPick === accent));
        const accentLabel = $('#accent-name-label');
        if (accentLabel) accentLabel.textContent = ACCENT_LABELS[accent];

        requestAnimationFrame(() => syncSegmentedThumb('#theme-mode-group', '#theme-mode-thumb', '.seg-btn.active'));
    }

    function showToast(msg, ms = 2200) {
        const el = $('#toast');
        el.textContent = msg;
        el.classList.remove('hidden');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
    }

    function apiHeaders(extra = {}) {
        const h = { 'Content-Type': 'application/json', ...extra };
        if (state.apiKey) h['X-Gemini-Api-Key'] = state.apiKey;
        if (state.ghToken) h['X-GitHub-Token'] = state.ghToken;
        return h;
    }

    function ghReadHeaders() {
        return state.ghToken ? { 'X-GitHub-Token': state.ghToken } : {};
    }

    function getCoverHeight(repo) {
        const heights = [148, 164, 178, 192, 156, 172, 186, 152];
        const idx = Math.abs((repo.themeIndex || 0) + (repo.name?.length || 0)) % heights.length;
        return heights[idx];
    }

    function isGithubConnected() {
        return Boolean(state.ghUser && state.ghUser.login);
    }

    function updateAiStatusUI() {
        const pill = $('#ai-status-pill');
        const pillText = $('#ai-pill-text');
        const gemBadge = $('#row-gemini-badge');
        const gemSub = $('#bento-gemini-sub');
        const banner = $('#setup-banner');

        if (state.apiKey) {
            pill.classList.add('connected');
            pillText.textContent = 'AI 就绪';
            if (gemBadge) {
                gemBadge.className = 'me-badge me-badge-ok';
                gemBadge.textContent = '已就绪';
            }
            if (gemSub) gemSub.textContent = state.model === 'auto' ? '自动优选免费模型' : state.model;
            banner.classList.add('hidden');
        } else {
            pill.classList.remove('connected');
            pillText.textContent = 'Gemini';
            if (gemBadge) {
                gemBadge.className = 'me-badge';
                gemBadge.textContent = '去配置';
            }
            if (gemSub) gemSub.textContent = '免费 Key 白话解读';
            if (state.nav === 'discover' || state.nav === 'search') {
                banner.classList.toggle('hidden', state.bannerDismissed);
            }
        }
        updateProfileUI();
        updateCacheStats();
    }

    function updateProfileUI() {
        const avatarImg = $('#profile-avatar-img');
        const monogram = $('#profile-avatar-monogram');
        const nameEl = $('#profile-display-name');
        const subEl = $('#profile-subtitle');
        const ghBadge = $('#row-gh-badge');
        const statRepos = $('#stat-gh-repos');
        const statLabel = $('#stat-gh-label');
        const connectedBox = $('#gh-connected-box');
        const loginBox = $('#gh-login-box');
        const ghSub = $('#bento-gh-sub');

        if (isGithubConnected()) {
            const u = state.ghUser;
            avatarImg.src = safeUrl(u.avatar);
            avatarImg.classList.remove('hidden');
            monogram.classList.add('hidden');
            nameEl.textContent = u.name || u.login;
            subEl.textContent = u.bio || `@${u.login}${state.ghToken ? ' · 完整授权' : ' · 公开只读'}`;
            ghBadge.className = 'me-badge me-badge-ok';
            ghBadge.textContent = '已连接';
            if (ghSub) ghSub.textContent = `@${u.login}${state.ghToken ? ' · 双向 Star' : ' · 公开同步'}`;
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
            subEl.textContent = '极简 GitHub 发现与 AI 解读';
            ghBadge.className = 'me-badge';
            ghBadge.textContent = '未连接';
            if (ghSub) ghSub.textContent = '同步 Stars 与仓库';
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
            const count = state.savedTab === 'local' ? savedCount : state.savedState.repos.length;
            sc.textContent = `${count} 项`;
        }
    }

    function buildCardHtml(repo, staggerIdx = 0) {
        const fullName = repo.fullName || `${repo.author}/${repo.name}`;
        const cardAi = state.cardCache[fullName];
        const saved = Boolean(state.bookmarks[fullName]);
        const hasNote = Boolean(state.notes[fullName]?.text?.trim());
        const height = getCoverHeight(repo);
        const langColor = repo.languageColor || '#71717a';

        const displayTitle = cardAi?.xhsTitle || repo.description || fullName;
        const hook = cardAi?.hook || '';
        const tagHtml = cardAi?.tag ? `<span class="note-title-tag">${escapeHtml(cardAi.tag)}</span>` : '';
        const aiMiniBadge = cardAi ? `<span class="ai-mini-badge">AI</span>` : '';
        const noteDot = hasNote ? `<span class="card-note-dot" title="有私人笔记">· 记</span>` : '';
        const spikeLabel = repo.isPrivate ? '私有' : (repo.starsToday || '热门');

        return `
            <article class="note-card" style="--i:${staggerIdx}" data-fullname="${escapeHtml(fullName)}">
                <div class="note-cover" style="min-height:${height}px; --lang-color:${escapeHtml(langColor)}">
                    <div class="cover-overlay-top">
                        <span class="lang-badge">
                            <span class="lang-dot" style="background:${escapeHtml(langColor)}"></span>
                            <span class="lang-label">${escapeHtml(repo.language || '开源')}</span>
                        </span>
                        <span class="spike-badge">${escapeHtml(spikeLabel)}</span>
                    </div>
                    <div class="cover-center">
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
                            ${noteDot}
                        </div>
                        <button class="card-like-btn ${saved ? 'saved' : ''}" type="button" data-action="save" data-fullname="${escapeHtml(fullName)}" aria-label="收藏">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M12 20l-1.2-1.1C5.7 14.3 2.5 11.4 2.5 7.8 2.5 5 4.7 2.8 7.5 2.8c1.6 0 3.1.8 4.5 2 1.4-1.2 2.9-2 4.5-2 2.8 0 5 2.2 5 5 0 3.6-3.2 6.5-8.3 11.1L12 20z"/>
                            </svg>
                            <span>${escapeHtml(repo.stars || '0')}</span>
                        </button>
                    </div>
                </div>
            </article>
        `;
    }

    function findRepoByFullName(fullName) {
        return state.repos.find((r) => r.fullName === fullName)
            || state.savedState.repos.find((r) => r.fullName === fullName)
            || state.bookmarks[fullName]
            || null;
    }

    function updateCardInPlace(fullName) {
        const repo = findRepoByFullName(fullName);
        if (!repo) return;
        const cardAi = state.cardCache[fullName];
        const saved = Boolean(state.bookmarks[fullName]);
        const hasNote = Boolean(state.notes[fullName]?.text?.trim());
        const els = $$(`.note-card[data-fullname="${CSS.escape(fullName)}"]`);
        for (const el of els) {
            const titleEl = el.querySelector('.note-title');
            if (titleEl && cardAi?.xhsTitle) {
                titleEl.innerHTML = `${cardAi.tag ? `<span class="note-title-tag">${escapeHtml(cardAi.tag)}</span>` : ''}${escapeHtml(cardAi.xhsTitle)}`;
            }
            const hookEl = el.querySelector('.cover-hook');
            if (cardAi?.hook) {
                if (hookEl) {
                    hookEl.textContent = cardAi.hook;
                } else {
                    const center = el.querySelector('.cover-center');
                    if (center) center.insertAdjacentHTML('beforeend', `<div class="cover-hook">${escapeHtml(cardAi.hook)}</div>`);
                }
            }
            const bottom = el.querySelector('.cover-bottom');
            if (bottom && cardAi && !bottom.querySelector('.ai-mini-badge')) {
                bottom.insertAdjacentHTML('beforeend', `<span class="ai-mini-badge">AI</span>`);
            }
            const authorWrap = el.querySelector('.note-author');
            if (authorWrap) {
                const existingDot = authorWrap.querySelector('.card-note-dot');
                if (hasNote && !existingDot) {
                    authorWrap.insertAdjacentHTML('beforeend', `<span class="card-note-dot" title="有私人笔记">· 记</span>`);
                } else if (!hasNote && existingDot) {
                    existingDot.remove();
                }
            }
            const likeBtn = el.querySelector('.card-like-btn');
            if (likeBtn) likeBtn.classList.toggle('saved', saved);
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
        leftEl.innerHTML = skel(164) + skel(188) + skel(154);
        rightEl.innerHTML = skel(192) + skel(150) + skel(176);
    }

    function renderMasonry(repos, leftEl, rightEl, append = false) {
        if (!append) {
            leftEl.innerHTML = '';
            rightEl.innerHTML = '';
        }
        let leftH = leftEl.offsetHeight || 0;
        let rightH = rightEl.offsetHeight || 0;

        repos.forEach((repo, i) => {
            const estH = getCoverHeight(repo) + 80;
            const wrapper = document.createElement('div');
            wrapper.innerHTML = buildCardHtml(repo, Math.min(i, 7)).trim();
            const cardEl = wrapper.firstElementChild;
            if (leftH <= rightH) {
                leftEl.appendChild(cardEl);
                leftH += estH;
            } else {
                rightEl.appendChild(cardEl);
                rightH += estH;
            }
        });
    }

    function getChannelLabel() {
        if (state.channel === 'discover') {
            const sinceText = state.since === 'weekly' ? '本周热榜' : state.since === 'monthly' ? '本月精选' : '今日飙升';
            return `${sinceText}${state.language ? ' · ' + state.language : ''}`;
        }
        if (state.channel === 'latest') {
            return `最新活跃${state.latestLang ? ' · ' + state.latestLang : ''}`;
        }
        if (state.channel === 'topics') {
            return `${state.topicQuery.label}`;
        }
        const kw = state.searchQuery.trim();
        return kw ? `搜索 “${kw}”` : '今日热门';
    }

    async function fetchFeed({ append = false } = {}) {
        if (append && (state.loading || state.loadingMore || !state.hasMore)) return;

        const leftEl = $('#feed-left');
        const rightEl = $('#feed-right');
        const errEl = $('#feed-error');
        const loadingMoreEl = $('#feed-loading-more');
        const moreErrEl = $('#feed-more-error');
        const loadMoreBtn = $('#btn-load-more');
        const endText = $('#feed-end-text');
        const metaText = $('#feed-meta-text');

        errEl.classList.add('hidden');
        moreErrEl.classList.add('hidden');
        loadMoreBtn.classList.add('hidden');
        endText.classList.add('hidden');

        if (append) {
            state.loadingMore = true;
            state.page += 1;
            loadingMoreEl.classList.remove('hidden');
        } else {
            state.loading = true;
            state.loadingMore = false;
            state.page = 1;
            state.hasMore = false;
            state.repos = [];
            loadingMoreEl.classList.add('hidden');
            renderSkeletons(leftEl, rightEl);
            $('#feed-scroll').scrollTop = 0;
        }

        const params = new URLSearchParams();
        const label = getChannelLabel();
        const targetPage = state.page;

        if (state.channel === 'discover') {
            params.set('since', state.since);
            if (state.language) params.set('language', state.language);
            params.set('page', String(targetPage));
        } else if (state.channel === 'latest') {
            params.set('mode', 'latest');
            if (state.latestLang) params.set('language', state.latestLang);
            params.set('page', String(targetPage));
        } else if (state.channel === 'topics') {
            if (state.topicQuery.topic) params.set('topic', state.topicQuery.topic);
            if (state.topicQuery.q) params.set('q', state.topicQuery.q);
            params.set('page', String(targetPage));
        } else {
            const kw = state.searchQuery.trim();
            if (!kw) {
                params.set('since', 'daily');
                params.set('page', String(targetPage));
            } else {
                params.set('q', kw);
                params.set('page', String(targetPage));
            }
        }

        if (!append) metaText.textContent = `加载 ${label}...`;

        if (!append && feedAbortCtrl) feedAbortCtrl.abort();
        const ctrl = new AbortController();
        if (!append) feedAbortCtrl = ctrl;
        const mySeq = ++feedReqSeq;

        try {
            const res = await fetch(`/api/trending?${params.toString()}`, {
                headers: ghReadHeaders(),
                signal: ctrl.signal,
            });
            const data = await res.json();
            if (mySeq !== feedReqSeq) return;
            if (!res.ok) throw new Error(data.error || '加载失败');

            const fetched = Array.isArray(data.repos) ? data.repos : [];
            const existing = new Set(state.repos.map((r) => r.fullName));
            const uniqueNew = fetched.filter((r) => !existing.has(r.fullName));

            state.repos = append ? state.repos.concat(uniqueNew) : uniqueNew;
            state.hasMore = Boolean(data.hasMore);
            state.lastLoadAt = Date.now();

            if (!append && state.repos.length === 0) {
                leftEl.innerHTML = '';
                rightEl.innerHTML = '';
                errEl.classList.remove('hidden');
                $('#feed-error-text').textContent = '没找到匹配的项目，换个关键词试试';
                metaText.textContent = `${label} · 0 项`;
                return;
            }

            if (uniqueNew.length > 0) renderMasonry(uniqueNew, leftEl, rightEl, append);
            metaText.textContent = `${label} · ${state.repos.length} 项`;
            if (!state.hasMore) endText.classList.remove('hidden');

            if (uniqueNew.length > 0 && state.apiKey && state.autoTranslate) {
                translateBatchSilently(uniqueNew.slice(0, 8));
            }
        } catch (err) {
            if (err?.name === 'AbortError' || mySeq !== feedReqSeq) return;
            if (append) {
                state.page = Math.max(1, state.page - 1);
                $('#feed-more-error-text').textContent = err.message || '加载失败';
                moreErrEl.classList.remove('hidden');
            } else {
                leftEl.innerHTML = '';
                rightEl.innerHTML = '';
                errEl.classList.remove('hidden');
                $('#feed-error-text').textContent = err.message || '网络异常，请重试';
                metaText.textContent = '加载失败';
            }
        } finally {
            if (mySeq === feedReqSeq) {
                state.loading = false;
                state.loadingMore = false;
                loadingMoreEl.classList.add('hidden');
            }
        }
    }

    /* ========= 收藏与 GitHub 同步 ========= */
    function switchSavedTab(tab, { refresh = false } = {}) {
        state.savedTab = tab;
        $$('#saved-tabs .seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.stab === tab));
        requestAnimationFrame(() => syncSegmentedThumb('#saved-tabs', '#saved-tabs-thumb', '.seg-btn.active'));

        if (tab === 'local') {
            renderLocalSaved();
        } else {
            fetchGithubSync({ type: tab, append: false, refresh });
        }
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
        $('#saved-count').textContent = `${list.length} 项`;
        state.savedState.hasMore = false;

        if (list.length === 0) {
            $('#saved-empty-title').textContent = '暂无收藏';
            $('#saved-empty-desc').textContent = '在发现页点爱心即可收藏到这里';
            $('#saved-empty').classList.remove('hidden');
            leftEl.innerHTML = '';
            rightEl.innerHTML = '';
            return;
        }
        $('#saved-empty').classList.add('hidden');
        renderMasonry(list, leftEl, rightEl, false);
    }

    async function fetchGithubSync({ type, append = false, refresh = false } = {}) {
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
            state.savedState.hasMore = false;
            return;
        }

        if (append && (state.savedState.loading || state.savedState.loadingMore || !state.savedState.hasMore)) return;

        const targetKey = `${state.ghUser.login}:${state.ghToken ? 't' : 'u'}:${type}`;
        if (!append && !refresh && state.savedState.loadedKey === targetKey && state.savedState.repos.length > 0) {
            ctaEl.classList.add('hidden');
            emptyEl.classList.add('hidden');
            metaEl.classList.remove('hidden');
            renderMasonry(state.savedState.repos, leftEl, rightEl, false);
            return;
        }

        ctaEl.classList.add('hidden');
        emptyEl.classList.add('hidden');
        moreErrEl.classList.add('hidden');
        endText.classList.add('hidden');

        if (append) {
            state.savedState.loadingMore = true;
            state.savedState.page += 1;
            loadingMoreEl.classList.remove('hidden');
        } else {
            state.savedState.loading = true;
            state.savedState.loadingMore = false;
            state.savedState.page = 1;
            state.savedState.hasMore = false;
            state.savedState.repos = [];
            state.savedState.loadedKey = targetKey;
            metaEl.classList.remove('hidden');
            metaText.textContent = '同步中...';
            loadingMoreEl.classList.add('hidden');
            renderSkeletons(leftEl, rightEl);
            $('#saved-scroll').scrollTop = 0;
        }

        const params = new URLSearchParams({ type, page: String(state.savedState.page) });
        if (!state.ghToken) params.set('username', state.ghUser.login);
        if (refresh) params.set('refresh', '1');

        if (!append && savedAbortCtrl) savedAbortCtrl.abort();
        const ctrl = new AbortController();
        if (!append) savedAbortCtrl = ctrl;
        const mySeq = ++savedReqSeq;

        try {
            const res = await fetch(`/api/github-sync?${params.toString()}`, {
                headers: ghReadHeaders(),
                signal: ctrl.signal,
            });
            const data = await res.json();
            if (mySeq !== savedReqSeq) return;
            if (!res.ok) throw new Error(data.error || '同步失败');

            const fetched = Array.isArray(data.repos) ? data.repos : [];
            const existing = new Set(state.savedState.repos.map((r) => r.fullName));
            const uniqueNew = fetched.filter((r) => !existing.has(r.fullName));

            state.savedState.repos = append ? state.savedState.repos.concat(uniqueNew) : uniqueNew;
            state.savedState.hasMore = Boolean(data.hasMore);
            state.savedState.lastLoadAt = Date.now();

            if (type === 'starred') {
                for (const r of uniqueNew) state.ghStarredCache[r.fullName] = true;
                saveJson(KEYS.ghStarredSet, state.ghStarredCache);
            }

            const tabLabel = type === 'repos' ? '仓库' : type === 'following' ? '关注' : 'Stars';
            $('#saved-count').textContent = `${state.savedState.repos.length} 项`;
            metaText.textContent = `@${state.ghUser.login} · ${tabLabel} ${state.savedState.repos.length}`;

            if (!append && state.savedState.repos.length === 0) {
                leftEl.innerHTML = '';
                rightEl.innerHTML = '';
                $('#saved-empty-title').textContent = `暂无${tabLabel}`;
                $('#saved-empty-desc').textContent = type === 'following'
                    ? '在 GitHub 关注作者后，这里会显示他们的最新仓库'
                    : '去发现页点「Star」就会自动同步到这里';
                emptyEl.classList.remove('hidden');
                return;
            }

            if (uniqueNew.length > 0) renderMasonry(uniqueNew, leftEl, rightEl, append);
            if (!state.savedState.hasMore) endText.classList.remove('hidden');
            if (uniqueNew.length > 0 && state.apiKey && state.autoTranslate) {
                translateBatchSilently(uniqueNew.slice(0, 8));
            }
        } catch (err) {
            if (err?.name === 'AbortError' || mySeq !== savedReqSeq) return;
            if (append) {
                state.savedState.page = Math.max(1, state.savedState.page - 1);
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
            if (mySeq === savedReqSeq) {
                state.savedState.loading = false;
                state.savedState.loadingMore = false;
                loadingMoreEl.classList.add('hidden');
            }
        }
    }

    function setupInfiniteScroll() {
        if (!('IntersectionObserver' in window)) return;

        const feedSentinel = $('#feed-sentinel');
        if (feedSentinel) {
            const obs = new IntersectionObserver((entries) => {
                if (!entries.some((e) => e.isIntersecting)) return;
                if (state.nav !== 'discover' && state.nav !== 'search') return;
                if (state.loading || state.loadingMore || !state.hasMore) return;
                if (state.repos.length === 0 || Date.now() - state.lastLoadAt < 1200) return;
                fetchFeed({ append: true });
            }, { root: $('#feed-scroll'), rootMargin: '360px 0px', threshold: 0.01 });
            obs.observe(feedSentinel);
        }

        const savedSentinel = $('#saved-sentinel');
        if (savedSentinel) {
            const obs2 = new IntersectionObserver((entries) => {
                if (!entries.some((e) => e.isIntersecting)) return;
                if (state.nav !== 'saved' || state.savedTab === 'local') return;
                if (state.savedState.loading || state.savedState.loadingMore || !state.savedState.hasMore) return;
                if (state.savedState.repos.length === 0 || Date.now() - state.savedState.lastLoadAt < 1200) return;
                fetchGithubSync({ type: state.savedTab, append: true });
            }, { root: $('#saved-scroll'), rootMargin: '360px 0px', threshold: 0.01 });
            obs2.observe(savedSentinel);
        }
    }

    async function translateBatchSilently(targets, { manual = false, btnSel = '#feed-translate-btn' } = {}) {
        if (!state.apiKey) {
            if (manual) {
                showToast('请先配置免费的 Gemini API Key');
                openSheet('gemini-sheet');
            }
            return;
        }
        if (state.translating) return;

        const pool = (targets || state.repos).filter((r) => !state.cardCache[r.fullName]).slice(0, 8);
        if (pool.length === 0) {
            if (manual) showToast('当前卡片均已翻译');
            return;
        }

        state.translating = true;
        const btn = $(btnSel);
        if (btn) {
            btn.disabled = true;
            btn.textContent = `翻译中(${pool.length})`;
        }

        try {
            const res = await fetch('/api/batch-titles', {
                method: 'POST',
                headers: apiHeaders(),
                body: JSON.stringify({ repos: pool, model: state.model }),
            });
            const data = await res.json();
            if (!res.ok) {
                if (manual) showToast(data.error || '批量翻译失败');
                return;
            }
            const items = data.items || {};
            const count = Object.keys(items).length;
            if (count > 0) {
                Object.assign(state.cardCache, items);
                saveJson(KEYS.cardCache, state.cardCache);
                for (const fn of Object.keys(items)) updateCardInPlace(fn);
                updateCacheStats();
                if (manual) showToast(`已翻译 ${count} 张卡片`);
            }
        } catch {
            if (manual) showToast('翻译请求失败，请检查网络');
        } finally {
            state.translating = false;
            if (btn) {
                btn.disabled = false;
                btn.textContent = 'AI 译标题';
            }
        }
    }

    /* ========= 导航与底部抽屉 ========= */
    function openSheet(id) {
        const backdrop = $(`#${id}`);
        if (!backdrop) return;
        const sheet = backdrop.querySelector('.modal-sheet');
        if (sheet) {
            sheet.style.transition = '';
            sheet.style.transform = '';
        }
        backdrop.classList.remove('hidden');
        if (id === 'mobile-sheet') loadNetworkInfo();
        if (id === 'gh-sheet') {
            $('#gh-auth-result').classList.add('hidden');
            $('#gh-client-id-input').value = state.ghClientId;
        }
    }

    function closeSheet(id) {
        $(`#${id}`)?.classList.add('hidden');
        if (id === 'gh-sheet') stopDevicePolling();
    }

    function switchNav(nav) {
        state.nav = nav;
        $$('#liquid-dock .dock-item').forEach((b) => b.classList.toggle('active', b.dataset.nav === nav));
        positionDockLens(nav, { animate: true });

        $('#view-feed').classList.toggle('active', nav === 'discover' || nav === 'search');
        $('#view-saved').classList.toggle('active', nav === 'saved');
        $('#view-profile').classList.toggle('active', nav === 'profile');

        if (nav === 'discover') {
            if (state.channel === 'search') switchChannel('discover', false);
        } else if (nav === 'search') {
            switchChannel('search', false);
            setTimeout(() => $('#search-input').focus(), 140);
        } else if (nav === 'saved') {
            switchSavedTab(state.savedTab);
        }

        requestAnimationFrame(() => syncAllThumbs(false));
        updateAiStatusUI();
    }

    function switchChannel(channel, shouldFetch = true) {
        state.channel = channel;
        $$('#top-tabs .top-tab').forEach((t) => t.classList.toggle('active', t.dataset.channel === channel));
        requestAnimationFrame(() => syncSegmentedThumb('#top-tabs', '#top-tabs-thumb', '.top-tab.active'));
        $('#bar-discover').classList.toggle('hidden', channel !== 'discover');
        $('#bar-latest').classList.toggle('hidden', channel !== 'latest');
        $('#bar-topics').classList.toggle('hidden', channel !== 'topics');
        $('#bar-search').classList.toggle('hidden', channel !== 'search');
        if (shouldFetch) fetchFeed();
    }

    function toggleBookmark(fullName, repoObj = null) {
        const existing = state.bookmarks[fullName];
        if (existing) {
            delete state.bookmarks[fullName];
            showToast('已取消收藏');
        } else {
            const src = repoObj || findRepoByFullName(fullName);
            if (!src) return;
            state.bookmarks[fullName] = { ...src, savedAt: Date.now() };
            showToast('已加入收藏');
        }
        saveJson(KEYS.bookmarks, state.bookmarks);
        updateCardInPlace(fullName);
        if (state.activeRepo?.fullName === fullName) {
            $('#detail-save-btn').classList.toggle('saved', Boolean(state.bookmarks[fullName]));
        }
        if (state.nav === 'saved' && state.savedTab === 'local') renderLocalSaved();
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
        state.savedState.loadedKey = '';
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
        if (devicePollTimer) {
            clearTimeout(devicePollTimer);
            devicePollTimer = null;
        }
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
        state.savedState.repos = [];
        state.savedState.loadedKey = '';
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
            openDetail(repo, null);
        } catch (err) {
            errEl.textContent = err.message || '打开失败';
            errEl.classList.remove('hidden');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = '打开并解读';
        }
    }

    /* ========= 详情页（FLIP Container Morph） ========= */
    function syncDetailStarButton(fullName) {
        const btn = $('#detail-gh-star-btn');
        const text = $('#detail-gh-star-text');
        const isStarred = Boolean(state.ghStarredCache[fullName]);
        btn.classList.toggle('starred', isStarred);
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
            if (nextStarred) {
                state.ghStarredCache[repo.fullName] = true;
                showToast('已同步 Star 到 GitHub');
            } else {
                delete state.ghStarredCache[repo.fullName];
                showToast('已取消 GitHub Star');
            }
            saveJson(KEYS.ghStarredSet, state.ghStarredCache);
            state.savedState.loadedKey = '';
            syncDetailStarButton(repo.fullName);
        } catch (err) {
            showToast(err.message);
        } finally {
            btn.disabled = false;
        }
    }

    function switchDetailTab(tab, animate = true) {
        state.activeDetailTab = tab;
        $$('#detail-tabs .seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.dtab === tab));
        requestAnimationFrame(() => syncSegmentedThumb('#detail-tabs', '#detail-tabs-thumb', '.seg-btn.active', { animate }));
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
        const langColor = repo.languageColor || '#71717a';

        const slides = [];
        const cachedExp = state.explainCache[repo.fullName];
        const cardAi = state.cardCache[repo.fullName];
        const subtitle = cachedExp?.oneLiner || cardAi?.hook || repo.description || '';

        slides.push(`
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
        `);

        for (const imgUrl of images) {
            const safe = safeUrl(imgUrl);
            if (safe === '#') continue;
            slides.push(`
                <div class="carousel-slide" data-img-slide="1">
                    <img src="${escapeHtml(safe)}" alt="${escapeHtml(repo.name)} 预览图" loading="lazy" />
                </div>
            `);
        }

        carousel.innerHTML = slides.join('');
        carousel.scrollLeft = 0;

        carousel.querySelectorAll('img').forEach((img) => {
            img.addEventListener('error', () => {
                img.closest('.carousel-slide')?.remove();
                syncCarouselIndicator();
            });
        });

        function syncCarouselIndicator() {
            const total = carousel.querySelectorAll('.carousel-slide').length || 1;
            const width = carousel.clientWidth || 1;
            const idx = Math.min(total, Math.max(1, Math.round(carousel.scrollLeft / width) + 1));
            counter.textContent = `${idx}/${total}`;
            dots.innerHTML = total <= 1
                ? ''
                : Array.from({ length: total }, (_, i) => `<span class="carousel-dot ${i + 1 === idx ? 'active' : ''}"></span>`).join('');
        }
        carousel.onscroll = () => syncCarouselIndicator();
        syncCarouselIndicator();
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
                <span>Gemini · ${escapeHtml(exp.modelUsed || 'auto')}</span>
                <button id="btn-re-explain" class="re-explain-btn" type="button">重新解读</button>
            </div>
        `;
        container.querySelector('#btn-re-explain')?.addEventListener('click', () => requestExplanation(repo, true));
        container.querySelectorAll('.note-tag').forEach((btn) => {
            btn.addEventListener('click', () => {
                const kw = btn.dataset.searchTag;
                closeDetail();
                switchNav('search');
                $('#search-input').value = kw;
                state.searchQuery = kw;
                fetchFeed();
            });
        });
    }

    function renderNoKeyDetailCard(repo) {
        $('#detail-ai-section').innerHTML = `
            <h2 class="ai-note-title">${escapeHtml(repo.fullName)}</h2>
            <div class="ai-cta-card">
                <h3>接上免费 Gemini，看懂每个英文项目</h3>
                <p>在 Google AI Studio 免费领一个 Key（无需绑卡），自动生成大白话拆解与上手指南。</p>
                <button id="detail-go-config" class="btn-primary-sm" type="button">去配置</button>
            </div>
            <p class="ai-translated-desc"><strong>英文原简介：</strong>${escapeHtml(repo.description || '暂无简介')}</p>
        `;
        $('#detail-go-config')?.addEventListener('click', () => openSheet('gemini-sheet'));
    }

    async function requestExplanation(repo, forceRefresh = false) {
        const aiSection = $('#detail-ai-section');
        if (!state.apiKey) return renderNoKeyDetailCard(repo);
        if (!forceRefresh && state.explainCache[repo.fullName]) {
            return renderExplanation(state.explainCache[repo.fullName], repo);
        }

        aiSection.innerHTML = `
            <div class="ai-loading-card">
                <div class="ai-loading-label">Gemini 正在阅读 README...</div>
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
                    model: state.model,
                    forceRefresh,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                if (data.code === 'NO_API_KEY') return renderNoKeyDetailCard(repo);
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
                    <button id="detail-retry-ai" class="btn-primary-sm" type="button">重试</button>
                    <button id="detail-fix-key" class="btn-ghost-sm" type="button">检查 Key</button>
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
            listEl.innerHTML = `<div class="code-status">当前目录没有匹配的文件</div>`;
            return;
        }
        listEl.innerHTML = entries.map((e) => `
            <button class="code-entry" type="button" data-entry-path="${escapeHtml(e.path)}" data-entry-type="${e.type}">
                <span class="code-entry-left">
                    <span>${e.type === 'dir' ? '📁' : '📄'}</span>
                    <span class="code-entry-name">${escapeHtml(e.name)}</span>
                </span>
                <span class="code-entry-size">${e.type === 'dir' ? '›' : formatBytes(e.size)}</span>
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
        if (!state.apiKey) {
            showToast('请先配置免费的 Gemini API Key');
            openSheet('gemini-sheet');
            return;
        }
        const btn = $('#code-explain-btn');
        const box = $('#code-ai-explain');
        btn.disabled = true;
        btn.textContent = '分析中...';
        box.textContent = 'Gemini 正在阅读代码...';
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
                    model: state.model,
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

    function openDetail(repo, sourceCardEl = null) {
        if (detailClosing) return;
        state.activeRepo = repo;
        state.activeQaHistory = [];
        state.codeState = { loadedRepo: '', currentPath: '', entries: [], currentFile: null, wrap: state.codeState.wrap };

        const detailAvatar = $('#detail-avatar');
        detailAvatar.classList.remove('hidden');
        detailAvatar.previousElementSibling?.classList.contains('avatar-fallback') && detailAvatar.previousElementSibling.remove();
        detailAvatar.dataset.initial = (repo.author || 'G').slice(0, 1);
        detailAvatar.src = safeUrl(repo.avatar);

        $('#detail-repo-name').textContent = repo.fullName;
        $('#detail-author-meta').textContent = `★ ${repo.stars || '0'} · ${repo.isPrivate ? '私有' : (repo.starsToday || '')}`;
        $('#detail-github-link').href = safeUrl(repo.url);
        $('#readme-gh-link').href = safeUrl(repo.url);
        $('#detail-wiki-link').href = safeUrl(`https://deepwiki.com/${repo.fullName}`);
        $('#detail-save-btn').classList.toggle('saved', Boolean(state.bookmarks[repo.fullName]));
        syncDetailStarButton(repo.fullName);
        $('#detail-readme-text').textContent = '加载中...';
        $('#qa-thread').innerHTML = '<p class="qa-empty">点快捷问题或在底部输入框提问，Gemini 会用大白话回复。</p>';
        $('#code-dir-list').innerHTML = '';
        $('#code-file-view').classList.add('hidden');
        $('#code-ai-explain').classList.add('hidden');
        $('#note-textarea').value = state.notes[repo.fullName]?.text || '';
        $('#note-save-status').textContent = state.notes[repo.fullName]?.text ? '已从本地恢复' : '仅保存在手机本地';
        $('#detail-scroll').scrollTop = 0;

        renderCarousel(repo, []);

        const overlay = $('#detail-overlay');
        const surface = $('#detail-surface');
        const scrim = $('#detail-scrim');
        const shellRect = $('#app').getBoundingClientRect();

        overlay.classList.remove('hidden');
        switchDetailTab('ai', false);

        if (sourceCardEl) {
            const cardRect = sourceCardEl.getBoundingClientRect();
            const dx = cardRect.left - shellRect.left;
            const dy = cardRect.top - shellRect.top;
            const sx = Math.max(0.25, cardRect.width / Math.max(1, shellRect.width));
            const sy = Math.max(0.2, cardRect.height / Math.max(1, shellRect.height));

            surface.style.transition = 'none';
            surface.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;
            surface.style.borderRadius = '24px';
            surface.style.opacity = '0.88';
            scrim.style.transition = 'none';
            scrim.style.opacity = '0';

            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    surface.style.transition = 'transform 360ms var(--spring-smooth), border-radius 340ms ease, opacity 220ms ease';
                    surface.style.transform = 'translate3d(0, 0, 0) scale(1, 1)';
                    surface.style.borderRadius = '0px';
                    surface.style.opacity = '1';
                    scrim.style.transition = 'opacity 280ms ease';
                    scrim.style.opacity = '1';
                });
            });
        } else {
            surface.style.transition = 'none';
            surface.style.transform = 'translate3d(0, 28px, 0) scale(0.98)';
            surface.style.opacity = '0';
            scrim.style.opacity = '0';
            requestAnimationFrame(() => {
                surface.style.transition = 'transform 300ms var(--spring-smooth), opacity 220ms ease';
                surface.style.transform = 'translate3d(0, 0, 0) scale(1)';
                surface.style.opacity = '1';
                scrim.style.transition = 'opacity 240ms ease';
                scrim.style.opacity = '1';
            });
        }

        fetch(`/api/repo?owner=${encodeURIComponent(repo.author)}&repo=${encodeURIComponent(repo.name)}`, { headers: ghReadHeaders() })
            .then((r) => r.json())
            .then((data) => {
                if (state.activeRepo?.fullName !== repo.fullName) return;
                if (Array.isArray(data.images) && data.images.length > 0) renderCarousel(repo, data.images);
                $('#detail-readme-text').textContent = data.readmePreview || '（暂无 README）';
            })
            .catch(() => {
                if (state.activeRepo?.fullName === repo.fullName) $('#detail-readme-text').textContent = '（README 预览加载失败）';
            });

        refreshRemoteStarState(repo);
        requestExplanation(repo, false);
    }

    function closeDetail() {
        if (detailClosing || !state.activeRepo) return;
        detailClosing = true;
        const overlay = $('#detail-overlay');
        const surface = $('#detail-surface');
        const scrim = $('#detail-scrim');

        surface.style.transition = 'transform 230ms var(--spring-close), opacity 200ms ease, border-radius 220ms ease';
        surface.style.transform = 'translate3d(0, 32px, 0) scale(0.96)';
        surface.style.borderRadius = '24px';
        surface.style.opacity = '0';
        scrim.style.transition = 'opacity 200ms ease';
        scrim.style.opacity = '0';

        setTimeout(() => {
            overlay.classList.add('hidden');
            surface.style.transition = '';
            surface.style.transform = '';
            surface.style.borderRadius = '';
            surface.style.opacity = '';
            state.activeRepo = null;
            detailClosing = false;
        }, 230);
    }

    function appendQaMessage(role, text) {
        const thread = $('#qa-thread');
        thread.querySelector('.qa-empty')?.remove();
        const el = document.createElement('div');
        el.className = `qa-msg ${role}`;
        el.innerHTML = `<div class="qa-avatar ${role}">${role === 'user' ? '我' : 'G'}</div><div class="qa-bubble">${escapeHtml(text)}</div>`;
        thread.appendChild(el);
        $('#detail-scroll').scrollTop = $('#detail-scroll').scrollHeight;
        return el;
    }

    async function sendQaQuestion(question) {
        const repo = state.activeRepo;
        const cleanQ = String(question || '').trim();
        if (!repo || !cleanQ) return;
        if (!state.apiKey) {
            showToast('请先配置免费的 Gemini API Key');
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
                    model: state.model,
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
                    try {
                        await navigator.clipboard.writeText(btn.dataset.copyUrl);
                        showToast('已复制地址');
                    } catch {
                        showToast(btn.dataset.copyUrl);
                    }
                });
            });
        } catch {
            box.innerHTML = `<div class="url-copy-row"><div class="url-copy-info"><span>当前地址</span><code>${escapeHtml(location.origin)}</code></div></div>`;
        }
    }

    async function testGeminiKey() {
        const key = $('#api-key-input').value.trim();
        const resultEl = $('#key-test-result');
        const btn = $('#btn-test-key');
        if (!key) {
            resultEl.className = 'status-banner err';
            resultEl.textContent = '请先粘贴 API Key';
            resultEl.classList.remove('hidden');
            return;
        }
        btn.disabled = true;
        btn.textContent = '测试中...';
        resultEl.classList.add('hidden');
        try {
            const res = await fetch('/api/models', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-Gemini-Api-Key': key },
                body: JSON.stringify({ forceRefresh: true }),
            });
            const data = await res.json();
            if (!res.ok || !data.ok) throw new Error(data.error || '连接失败');

            state.apiKey = key;
            localStorage.setItem(KEYS.apiKey, key);
            const sel = $('#model-select');
            const models = Array.isArray(data.models) ? data.models : [];
            sel.innerHTML = `<option value="auto">自动优选（推荐：${escapeHtml(data.recommendedModel)}）</option>` +
                models.map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.id)} — ${escapeHtml(m.displayName)}</option>`).join('');
            if (models.some((m) => m.id === state.model)) {
                sel.value = state.model;
            } else {
                state.model = 'auto';
                localStorage.setItem(KEYS.model, 'auto');
                sel.value = 'auto';
            }
            resultEl.className = 'status-banner ok';
            resultEl.textContent = `已连接 · 自动使用 ${data.recommendedModel}`;
            resultEl.classList.remove('hidden');
            updateAiStatusUI();
            showToast('Gemini 已就绪');
        } catch (err) {
            resultEl.className = 'status-banner err';
            resultEl.textContent = err.message;
            resultEl.classList.remove('hidden');
        } finally {
            btn.disabled = false;
            btn.textContent = '测试连接 & 自动选模型';
        }
    }

    function bindEvents() {
        // 顶部 4 频道
        $$('#top-tabs .top-tab').forEach((tab) => {
            tab.addEventListener('click', () => {
                const ch = tab.dataset.channel;
                if (ch === 'search') {
                    state.nav = 'search';
                    $$('#liquid-dock .dock-item').forEach((b) => b.classList.toggle('active', b.dataset.nav === 'search'));
                    positionDockLens('search');
                    switchChannel('search', false);
                    setTimeout(() => $('#search-input').focus(), 100);
                } else {
                    state.nav = 'discover';
                    $$('#liquid-dock .dock-item').forEach((b) => b.classList.toggle('active', b.dataset.nav === 'discover'));
                    positionDockLens('discover');
                    switchChannel(ch, true);
                }
            });
        });

        $('#ai-status-pill').addEventListener('click', () => openSheet('gemini-sheet'));

        $('#since-pills').addEventListener('click', (e) => {
            const btn = e.target.closest('.chip');
            if (!btn) return;
            if (btn.dataset.since) {
                state.since = btn.dataset.since;
                $$('#since-pills .chip[data-since]').forEach((b) => b.classList.toggle('active', b === btn));
                fetchFeed();
            } else if ('lang' in btn.dataset) {
                state.language = btn.dataset.lang;
                $$('#since-pills .chip:not([data-since])').forEach((b) => b.classList.toggle('active', b === btn));
                fetchFeed();
            }
        });

        $('#latest-lang-pills').addEventListener('click', (e) => {
            const btn = e.target.closest('.chip');
            if (!btn) return;
            state.latestLang = btn.dataset.lang || '';
            $$('#latest-lang-pills .chip').forEach((b) => b.classList.toggle('active', b === btn));
            fetchFeed();
        });

        $('#topic-pills').addEventListener('click', (e) => {
            const btn = e.target.closest('.chip');
            if (!btn) return;
            $$('#topic-pills .chip').forEach((b) => b.classList.toggle('active', b === btn));
            state.topicQuery = { label: btn.dataset.topicLabel || '分类', q: btn.dataset.q || '', topic: btn.dataset.topic || '' };
            fetchFeed();
        });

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
            state.searchQuery = searchInput.value.trim();
            fetchFeed();
            searchInput.blur();
        });
        $('#hot-keywords').addEventListener('click', (e) => {
            const btn = e.target.closest('.chip');
            if (!btn) return;
            searchInput.value = btn.dataset.kw;
            searchClear.classList.remove('hidden');
            state.searchQuery = btn.dataset.kw;
            fetchFeed();
        });

        $('#setup-banner-btn').addEventListener('click', () => openSheet('gemini-sheet'));
        $('#setup-banner-close').addEventListener('click', () => {
            state.bannerDismissed = true;
            localStorage.setItem(KEYS.bannerDismissed, '1');
            $('#setup-banner').classList.add('hidden');
        });

        $('#feed-translate-btn').addEventListener('click', () => translateBatchSilently(state.repos, { manual: true, btnSel: '#feed-translate-btn' }));
        $('#feed-retry-btn').addEventListener('click', () => fetchFeed());
        $('#feed-more-retry').addEventListener('click', () => fetchFeed({ append: true }));
        $('#btn-load-more').addEventListener('click', () => fetchFeed({ append: true }));

        $('#saved-tabs').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-stab]');
            if (btn) switchSavedTab(btn.dataset.stab);
        });
        $('#saved-refresh-btn').addEventListener('click', () => switchSavedTab(state.savedTab, { refresh: true }));
        $('#saved-translate-btn').addEventListener('click', () => translateBatchSilently(state.savedState.repos, { manual: true, btnSel: '#saved-translate-btn' }));
        $('#saved-more-retry').addEventListener('click', () => fetchGithubSync({ type: state.savedTab, append: true }));
        $('#saved-go-github').addEventListener('click', () => openSheet('gh-sheet'));
        $('#saved-go-discover').addEventListener('click', () => switchNav('discover'));

        // 瀑布流卡片点击（传 sourceCardEl 触发 FLIP 容器展开！）
        for (const containerId of ['feed-masonry', 'saved-masonry']) {
            $(`#${containerId}`).addEventListener('click', (e) => {
                const saveBtn = e.target.closest('[data-action="save"]');
                if (saveBtn) {
                    e.stopPropagation();
                    toggleBookmark(saveBtn.dataset.fullname);
                    return;
                }
                const card = e.target.closest('.note-card');
                if (!card) return;
                const repo = findRepoByFullName(card.dataset.fullname);
                if (repo) openDetail(repo, card);
            });
        }

        $$('#liquid-dock .dock-item').forEach((item) => {
            item.addEventListener('click', () => switchNav(item.dataset.nav));
        });
        $('#nav-add-btn').addEventListener('click', () => {
            $('#add-repo-error').classList.add('hidden');
            openSheet('add-modal');
            setTimeout(() => $('#add-repo-input').focus(), 140);
        });

        // 外观与纯黑 OLED
        $('#theme-mode-group').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-theme-mode]');
            if (!btn) return;
            state.themeMode = btn.dataset.themeMode;
            localStorage.setItem(KEYS.themeMode, state.themeMode);
            applyTheme();
        });
        $('#pure-black-toggle').addEventListener('change', (e) => {
            state.pureBlack = e.target.checked;
            localStorage.setItem(KEYS.pureBlack, state.pureBlack ? '1' : '0');
            applyTheme();
        });
        $('#accent-swatches').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-accent-pick]');
            if (!btn) return;
            state.accent = btn.dataset.accentPick;
            localStorage.setItem(KEYS.accent, state.accent);
            applyTheme();
            showToast(btn.dataset.label);
        });
        window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
            if (state.themeMode === 'system') applyTheme();
        });

        $('#row-github').addEventListener('click', () => openSheet('gh-sheet'));
        $('#row-gemini').addEventListener('click', () => openSheet('gemini-sheet'));
        $('#row-mobile').addEventListener('click', () => openSheet('mobile-sheet'));
        $$('[data-stat-jump]').forEach((btn) => {
            btn.addEventListener('click', () => {
                state.savedTab = btn.dataset.statJump;
                switchNav('saved');
            });
        });

        $$('[data-close-sheet]').forEach((btn) => btn.addEventListener('click', () => closeSheet(btn.dataset.closeSheet)));
        $$('.modal-backdrop').forEach((bd) => {
            bd.addEventListener('click', (e) => { if (e.target === bd) closeSheet(bd.id); });
        });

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
            try {
                await navigator.clipboard.writeText($('#gh-device-code').textContent);
                showToast('已复制设备码');
            } catch {
                showToast($('#gh-device-code').textContent);
            }
        });
        $('#gh-jump-stars').addEventListener('click', () => {
            closeSheet('gh-sheet');
            state.savedTab = 'starred';
            switchNav('saved');
        });
        $('#gh-logout-btn').addEventListener('click', logoutGithub);

        $('#add-modal-close').addEventListener('click', () => closeSheet('add-modal'));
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

        $('#detail-back').addEventListener('click', closeDetail);
        $('#detail-scrim').addEventListener('click', closeDetail);
        $('#detail-save-btn').addEventListener('click', () => {
            if (state.activeRepo) toggleBookmark(state.activeRepo.fullName, state.activeRepo);
        });
        $('#detail-gh-star-btn').addEventListener('click', toggleRemoteGithubStar);
        $$('#detail-tabs .seg-btn').forEach((btn) => btn.addEventListener('click', () => switchDetailTab(btn.dataset.dtab)));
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

        const keyInput = $('#api-key-input');
        keyInput.value = state.apiKey;
        $('#toggle-key-vis').addEventListener('click', () => {
            keyInput.type = keyInput.type === 'password' ? 'text' : 'password';
            $('#toggle-key-vis').textContent = keyInput.type === 'password' ? '显示' : '隐藏';
        });
        $('#btn-test-key').addEventListener('click', testGeminiKey);
        $('#btn-clear-key').addEventListener('click', () => {
            state.apiKey = '';
            state.model = 'auto';
            localStorage.removeItem(KEYS.apiKey);
            localStorage.removeItem(KEYS.model);
            keyInput.value = '';
            $('#key-test-result').classList.add('hidden');
            $('#model-select').innerHTML = '<option value="auto">自动优选（推荐：最新 Flash-Lite / Flash）</option>';
            updateAiStatusUI();
            showToast('已清除 API Key');
        });
        $('#model-select').addEventListener('change', (e) => {
            state.model = e.target.value;
            localStorage.setItem(KEYS.model, state.model);
            updateAiStatusUI();
        });

        const autoToggle = $('#auto-translate-toggle');
        autoToggle.checked = state.autoTranslate;
        autoToggle.addEventListener('change', () => {
            state.autoTranslate = autoToggle.checked;
            localStorage.setItem(KEYS.autoTranslate, String(state.autoTranslate));
        });
        $('#btn-clear-cache').addEventListener('click', () => {
            state.cardCache = {};
            state.explainCache = {};
            localStorage.removeItem(KEYS.cardCache);
            localStorage.removeItem(KEYS.explainCache);
            updateCacheStats();
            showToast('已清理 AI 缓存');
        });

        window.addEventListener('resize', () => syncAllThumbs(false));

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
        setupDockScrubbing();
        setupDetailDragBack();
        setupSheetDragDismiss();
        setupInfiniteScroll();
        updateAiStatusUI();
        requestAnimationFrame(() => syncAllThumbs(false));
        fetchFeed();
    }

    init();
})();
