/* Pulso v1.5.8 — Creado por YosyGIT
   Auditoría y limpieza de suscripciones inactivas en YouTube.
   Pegar en la consola estando en https://www.youtube.com/feed/channels (con sesión iniciada). */
(() => {
    'use strict';

    const APP = 'Pulso';
    const AUTHOR = 'YosyGIT';
    const VERSION = '1.5.8';
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const AUTO_RUN_KEY = 'pulso_yt_autorun_v1';

    if (location.hostname !== 'www.youtube.com') {
        alert('Abre https://www.youtube.com/feed/channels con tu sesión iniciada y pega el script allí.');
        return;
    }

    document.getElementById('pulso-yt-host')?.remove();

    const CONFIG = {
        activeAdapter: 'v1_web',
        defaultValue: 12,
        defaultUnit: 'months', // 'months' | 'years'
        scanDelayMs: 550,
        unfollowDelayMs: 1800,
        pauseEvery: 10,
        pauseDurationMs: 8000,
        startMinimized: false
    };

    const state = {
        periodValue: CONFIG.defaultValue,
        periodUnit: CONFIG.defaultUnit,
        scanning: false,
        unfollowing: false,
        stopRequested: false,
        minimized: CONFIG.startMinimized,
        channels: [],
        selected: new Set(),
        statusText: 'Listo. Elige el tiempo sin actividad y pulsa "Analizar canales".',
        alertWarning: null,
        progress: { current: 0, total: 0 }
    };

    const sleep = ms => new Promise(r => setTimeout(r, ms));

    function getThresholdMonths() {
        const val = Math.max(1, Math.min(120, Number(state.periodValue) || CONFIG.defaultValue));
        return state.periodUnit === 'years' ? val * 12 : val;
    }

    function formatPeriodLabel() {
        const val = Math.max(1, Number(state.periodValue) || CONFIG.defaultValue);
        if (state.periodUnit === 'years') {
            return `${val} ${val === 1 ? 'año' : 'años'} (${val * 12} meses)`;
        }
        return `${val} ${val === 1 ? 'mes' : 'meses'}`;
    }

    function sanitizePath(href) {
        if (typeof href !== 'string') return null;
        try {
            const url = new URL(href, location.origin);
            if (url.origin !== location.origin) return null;
            const cleanPath = url.pathname.replace(/\/+$/, '') || '/';
            if (/^\/(@[^/?#]+|channel\/UC[a-zA-Z0-9_-]+|c\/[^/?#]+|user\/[^/?#]+)$/.test(cleanPath)) {
                return cleanPath;
            }
            if (/^\/[a-zA-Z0-9._-]+$/.test(cleanPath)) {
                const slug = cleanPath.slice(1).toLowerCase();
                const reserved = new Set([
                    'feed', 'watch', 'shorts', 'results', 'hashtag', 'gaming',
                    'podcasts', 'live', 'playlist', 'redirect', 'channel', 'c', 'user', 'about'
                ]);
                if (!reserved.has(slug)) return cleanPath;
            }
        } catch {
            return null;
        }
        return null;
    }

    function sanitizeAvatarUrl(src) {
        if (typeof src !== 'string' || !src.trim()) return null;
        try {
            const url = new URL(src.trim(), location.origin);
            if (url.protocol !== 'https:') return null;
            if (/(?:^|\.)(?:ggpht\.com|googleusercontent\.com|ytimg\.com)$/i.test(url.hostname)) {
                return url.href;
            }
        } catch {
            return null;
        }
        return null;
    }

    function parseRelativeMonths(text) {
        if (!text || typeof text !== 'string') return null;
        const clean = text
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, ' ')
            .trim();

        if (!clean) return null;
        if (/en vivo|live|estreno|upcoming|pronto|ahora|just now/.test(clean) && !/\d/.test(clean)) {
            return 0;
        }

        const relMatch = clean.match(
            /(?:hace\s*)?(\d+(?:[.,]\d+)?)\s*(anos?|ano|years?|yr|yrs|meses?|mes|months?|mo|semanas?|sem|weeks?|wk|wks|dias?|dia|days?|d|horas?|hora|hours?|h|minutos?|minuto|minutes?|min|segundos?|segundo|seconds?|s)(?:\s+(?:atras|ago))?\b/
        );
        if (relMatch) {
            const n = Math.floor(Number(relMatch[1].replace(',', '.')));
            const safeN = Number.isFinite(n) && n >= 0 ? n : 0;
            const unit = relMatch[2];

            if (/^(ano|anos|year|years|yr|yrs)$/.test(unit)) return safeN * 12;
            if (/^(mes|meses|month|months|mo)$/.test(unit)) return safeN;
            if (/^(semana|semanas|sem|week|weeks|wk|wks)$/.test(unit)) return Math.floor(safeN / 4);
            if (/^(dia|dias|day|days|d|hora|horas|hour|hours|h|minuto|minutos|minute|minutes|min|segundo|segundos|second|seconds|s)$/.test(unit)) {
                return 0;
            }
        }

        return null;
    }

    function collectStrings(node, out = [], depth = 0) {
        if (!node || depth > 9) return out;
        if (typeof node === 'string') {
            const s = node.trim();
            if (s) out.push(s);
            return out;
        }
        if (Array.isArray(node)) {
            for (const item of node) collectStrings(item, out, depth + 1);
            return out;
        }
        if (typeof node === 'object') {
            if (typeof node.simpleText === 'string' && node.simpleText.trim()) {
                out.push(node.simpleText.trim());
            }
            if (Array.isArray(node.runs)) {
                const joined = node.runs.map(r => r?.text || '').join('').trim();
                if (joined) out.push(joined);
            }
            for (const val of Object.values(node)) {
                if (val && typeof val === 'object') collectStrings(val, out, depth + 1);
            }
        }
        return out;
    }

    function extractPublishedTextFromVideoNode(vid) {
        if (!vid || typeof vid !== 'object') return null;

        const prioritySources = [
            vid.publishedTimeText,
            vid.upcomingEventData?.upcomingText,
            vid.metadata?.videoMetadataViewModel?.timeText,
            vid.contentMetadataViewModel?.metadataRows
        ];

        for (const src of prioritySources) {
            const strings = collectStrings(src);
            for (const str of strings) {
                if (parseRelativeMonths(str) !== null) return str;
            }
        }

        const allStrings = collectStrings(vid, [], 0);
        for (const str of allStrings) {
            if (parseRelativeMonths(str) !== null) return str;
        }

        return null;
    }

    function findVideoNodesDeep(root) {
        const found = [];
        const seen = new Set();

        function walk(node, depth = 0) {
            if (!node || typeof node !== 'object' || depth > 24 || seen.has(node)) return;
            seen.add(node);

            if (Array.isArray(node)) {
                for (const item of node) walk(item, depth + 1);
                return;
            }

            if (
                node.videoRenderer ||
                node.gridVideoRenderer ||
                node.lockupViewModel ||
                (node.contentId && (node.metadata || node.contentMetadataViewModel))
            ) {
                found.push(node.videoRenderer || node.gridVideoRenderer || node.lockupViewModel || node);
            }

            for (const val of Object.values(node)) {
                if (val && typeof val === 'object') walk(val, depth + 1);
            }
        }

        walk(root, 0);
        return found;
    }

    function formatActivityLabel(item) {
        if (item.error) return item.error;
        if (!item.scanned) return 'Sin analizar';
        if (item.publishedText) return `Último vídeo: ${item.publishedText}`;
        if (item.noVideosConfirmed) return 'Sin vídeos publicados';
        return 'Fecha no detectada';
    }

    function createLogoSvg(size = 22) {
        const svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('width', String(size));
        svg.setAttribute('height', String(size));
        svg.setAttribute('fill', 'none');
        svg.setAttribute('aria-hidden', 'true');

        const path = document.createElementNS(SVG_NS, 'path');
        path.setAttribute('d', 'M3 12h4l2.2-5.5L13.5 18l2.5-6H21');
        path.setAttribute('stroke', 'currentColor');
        path.setAttribute('stroke-width', '2.2');
        path.setAttribute('stroke-linecap', 'round');
        path.setAttribute('stroke-linejoin', 'round');

        svg.append(path);
        return svg;
    }

    function extractAvatarFromRenderer(el) {
        const imgs = [...el.querySelectorAll('img')];
        for (const img of imgs) {
            const candidates = [
                img.currentSrc,
                img.getAttribute('src'),
                img.getAttribute('data-src'),
                img.dataset?.src
            ];
            for (const raw of candidates) {
                const clean = sanitizeAvatarUrl(raw);
                if (clean) return clean;
            }
        }
        return null;
    }

    function extractChannelLinkFromRenderer(el) {
        const selectors = [
            'a#main-link[href]',
            'a#channel-info[href]',
            'a.channel-link[href]',
            'a[href^="/@"]',
            'a[href^="/channel/"]'
        ];
        for (const sel of selectors) {
            const a = el.querySelector(sel);
            const p = sanitizePath(a?.getAttribute('href'));
            if (p) return p;
        }
        return null;
    }

    function findLiveAvatarForPath(targetPath) {
        const nodes = document.querySelectorAll('ytd-channel-renderer');
        for (const el of nodes) {
            const path = extractChannelLinkFromRenderer(el);
            if (path === targetPath) {
                const av = extractAvatarFromRenderer(el);
                if (av) return av;
            }
        }
        return null;
    }

    const YT_ADAPTERS = {
        v1_web: {
            meta: {
                id: 'v1_web',
                author: AUTHOR,
                description: 'DOM /feed/channels (ruta exacta sin reescritura de @) + ytInitialData en /videos + subscription/unsubscribe'
            },

            getSubscriptionsFromDom() {
                const nodes = document.querySelectorAll('ytd-channel-renderer');
                const map = new Map();
                for (const el of nodes) {
                    const nameEl = el.querySelector('#text.ytd-channel-name');
                    const path = extractChannelLinkFromRenderer(el);
                    const name = nameEl?.textContent?.trim() || '';
                    const avatar = extractAvatarFromRenderer(el);

                    if (path && name) {
                        if (!map.has(path)) {
                            map.set(path, {
                                id: path,
                                name,
                                path,
                                url: location.origin + path,
                                avatar,
                                scanned: false,
                                hasVideos: false,
                                noVideosConfirmed: false,
                                publishedText: null,
                                monthsAgo: null,
                                inactive: false,
                                unsubscribed: false,
                                error: null
                            });
                        } else if (!map.get(path).avatar && avatar) {
                            map.get(path).avatar = avatar;
                        }
                    }
                }
                return [...map.values()];
            },

            extractYtInitialData(html) {
                const patterns = [
                    /var ytInitialData\s*=\s*(\{.+?\});<\/script>/s,
                    /window\["ytInitialData"\]\s*=\s*(\{.+?\});<\/script>/s
                ];
                for (const rx of patterns) {
                    const m = html.match(rx);
                    if (m?.[1]) {
                        try {
                            return JSON.parse(m[1]);
                        } catch {
                            return null;
                        }
                    }
                }
                return null;
            },

            parseLatestVideo(data) {
                const tabs = data?.contents?.twoColumnBrowseResultsRenderer?.tabs;
                if (!Array.isArray(tabs)) {
                    return { schemaOk: false, error: 'Estructura de pestañas cambiada en ytInitialData' };
                }

                const videosTab = tabs.find(t =>
                    t?.tabRenderer?.selected || /videos|vídeos/i.test(t?.tabRenderer?.title || '')
                ) || tabs[1] || tabs[0];

                const scope = videosTab?.tabRenderer?.content || data?.contents?.twoColumnBrowseResultsRenderer;
                const candidates = findVideoNodesDeep(scope);

                for (const vid of candidates) {
                    const publishedText = extractPublishedTextFromVideoNode(vid);
                    if (publishedText) {
                        const monthsAgo = parseRelativeMonths(publishedText);
                        if (monthsAgo === null) {
                            console.debug(`[${APP}] Texto de fecha no reconocido:`, publishedText);
                        }
                        return {
                            schemaOk: true,
                            hasVideos: true,
                            noVideosConfirmed: false,
                            publishedText,
                            monthsAgo
                        };
                    }
                }

                const emptyText = collectStrings(videosTab?.tabRenderer?.content || {}, [], 0).join(' ');
                const noVideosConfirmed = /este canal no tiene ningun video|this channel has no videos|no videos/i.test(
                    emptyText.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                );

                return {
                    schemaOk: true,
                    hasVideos: candidates.length > 0,
                    noVideosConfirmed,
                    publishedText: null,
                    monthsAgo: null
                };
            },

            async checkChannelActivity(channel) {
                const liveAvatar = channel.avatar || findLiveAvatarForPath(channel.path);
                const workingPath = channel.path;
                const baseChannel = liveAvatar ? { ...channel, avatar: liveAvatar, url: location.origin + workingPath } : channel;

                let res = await fetch(`${workingPath}/videos`, { credentials: 'same-origin' });

                if (res.status === 404) {
                    const fallbackRes = await fetch(workingPath, { credentials: 'same-origin' });
                    if (fallbackRes.ok) {
                        const fallbackHtml = await fallbackRes.text();
                        const fallbackData = this.extractYtInitialData(fallbackHtml);
                        const canonicalUrl = fallbackData?.metadata?.channelMetadataRenderer?.vanityChannelUrl || fallbackData?.metadata?.channelMetadataRenderer?.channelUrl;
                        const resolvedCanonicalPath = sanitizePath(canonicalUrl);
                        const targetPath = resolvedCanonicalPath || workingPath;

                        const tabs = fallbackData?.contents?.twoColumnBrowseResultsRenderer?.tabs;
                        const videosTabObj = Array.isArray(tabs)
                            ? tabs.find(t => /videos|vídeos/i.test(t?.tabRenderer?.title || '') || t?.tabRenderer?.endpoint?.commandMetadata?.webCommandMetadata?.url?.endsWith('/videos'))
                            : null;
                        const videosUrl = videosTabObj?.tabRenderer?.endpoint?.commandMetadata?.webCommandMetadata?.url;
                        if (videosUrl) {
                            const cleanVideosPath = sanitizePath(videosUrl.replace(/\/videos$/, '')) || targetPath;
                            res = await fetch(`${cleanVideosPath}/videos`, { credentials: 'same-origin' });
                        } else if (fallbackData) {
                            const parsedFallback = this.parseLatestVideo(fallbackData);
                            if (parsedFallback.schemaOk !== false) {
                                return {
                                    ...baseChannel,
                                    path: targetPath,
                                    url: location.origin + targetPath,
                                    scanned: true,
                                    hasVideos: parsedFallback.hasVideos,
                                    noVideosConfirmed: parsedFallback.noVideosConfirmed,
                                    publishedText: parsedFallback.publishedText,
                                    monthsAgo: parsedFallback.monthsAgo,
                                    error: null
                                };
                            }
                        }
                    } else if (fallbackRes.status === 404) {
                        return { ...baseChannel, scanned: true, error: 'Canal no disponible (404)' };
                    }
                }

                if (!res.ok) {
                    return { ...baseChannel, scanned: true, error: `HTTP ${res.status}` };
                }

                const html = await res.text();
                const data = this.extractYtInitialData(html);
                if (!data) {
                    return { ...baseChannel, scanned: true, error: 'No se pudo leer ytInitialData' };
                }

                const canonicalUrl = data?.metadata?.channelMetadataRenderer?.vanityChannelUrl || data?.metadata?.channelMetadataRenderer?.channelUrl;
                const resolvedPath = sanitizePath(canonicalUrl) || workingPath;

                const parsed = this.parseLatestVideo(data);
                if (parsed.schemaOk === false) {
                    return { ...baseChannel, path: resolvedPath, url: location.origin + resolvedPath, scanned: true, error: parsed.error };
                }

                return {
                    ...baseChannel,
                    path: resolvedPath,
                    url: location.origin + resolvedPath,
                    scanned: true,
                    hasVideos: parsed.hasVideos,
                    noVideosConfirmed: parsed.noVideosConfirmed,
                    publishedText: parsed.publishedText,
                    monthsAgo: parsed.monthsAgo,
                    error: null
                };
            },

            getInnertubeConfig() {
                const ytcfg = window.ytcfg;
                const apiKey = ytcfg?.get?.('INNERTUBE_API_KEY');
                const context = ytcfg?.get?.('INNERTUBE_CONTEXT');
                return {
                    apiKey: typeof apiKey === 'string' ? apiKey : null,
                    context: context && typeof context === 'object' ? context : null
                };
            },

            async resolveChannelId(channel) {
                if (channel.path.startsWith('/channel/')) return channel.path.split('/')[2];
                const res = await fetch(channel.path, { credentials: 'same-origin' });
                if (!res.ok) throw new Error(`No se pudo abrir ${channel.path} (HTTP ${res.status})`);
                const html = await res.text();
                const data = this.extractYtInitialData(html);
                return (
                    data?.metadata?.channelMetadataRenderer?.externalId ||
                    /"externalId"\s*:\s*"(UC[a-zA-Z0-9_-]+)"/.exec(html)?.[1] ||
                    null
                );
            },

            async unsubscribeChannel(channel) {
                const { apiKey, context } = this.getInnertubeConfig();
                const channelId = await this.resolveChannelId(channel);
                if (!channelId) throw new Error('No se pudo localizar el ID del canal (UC...)');
                if (!apiKey || !context) throw new Error('Faltan datos de sesión de YouTube (INNERTUBE_API_KEY/CONTEXT)');

                const endpoint = `/youtubei/v1/subscription/unsubscribe?key=${encodeURIComponent(apiKey)}&prettyPrint=false`;
                const res = await fetch(endpoint, {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ context, channelIds: [channelId] })
                });
                if (!res.ok) throw new Error(`Fallo al dar de baja (HTTP ${res.status})`);
                const json = await res.json().catch(() => null);
                if (!json) throw new Error('Respuesta no válida al dar de baja');
                return true;
            }
        }
    };

    let activeKey = CONFIG.activeAdapter;
    const getAdapter = () => {
        const ad = YT_ADAPTERS[activeKey];
        if (!ad) throw new Error(`Adaptador no disponible: ${activeKey}`);
        return ad;
    };

    async function diagnose() {
        const ad = getAdapter();
        const subs = ad.getSubscriptionsFromDom();
        const cfg = ad.getInnertubeConfig();
        const report = {
            app: APP,
            author: AUTHOR,
            version: VERSION,
            adapter: activeKey,
            path: location.pathname,
            domChannels: subs.length,
            hasInnertubeKey: Boolean(cfg.apiKey),
            hasInnertubeContext: Boolean(cfg.context),
            sample: subs[0] ? await ad.checkChannelActivity(subs[0]) : null
        };
        console.log(`[${APP} · Diagnóstico]`, report);
        return report;
    }

    function debugDomSample(limit = 5) {
        const nodes = [...document.querySelectorAll('ytd-channel-renderer')].slice(0, limit);
        const rows = nodes.map(el => ({
            name: el.querySelector('#text.ytd-channel-name')?.textContent?.trim() || '',
            rawHref: el.querySelector('a#main-link')?.getAttribute('href') || '',
            extractedPath: extractChannelLinkFromRenderer(el)
        }));
        console.table(rows);
        return rows;
    }

    async function inspectChannel(query) {
        const q = String(query || '').toLowerCase().trim();
        const match = state.channels.find(
            c => c.name.toLowerCase().includes(q) || c.path.toLowerCase().includes(q)
        );
        if (!match) {
            console.warn(`[${APP}] Canal no encontrado en la lista cargada:`, query);
            return null;
        }
        console.log(`[${APP} · Inspección de canal]`, match);
        return match;
    }

    function recomputeInactive() {
        const limitMonths = getThresholdMonths();
        for (const ch of state.channels) {
            const confirmedOld = typeof ch.monthsAgo === 'number' && ch.monthsAgo >= limitMonths;
            const confirmedEmpty = Boolean(ch.noVideosConfirmed);
            ch.inactive = Boolean(ch.scanned) && !ch.unsubscribed && !ch.error && (confirmedEmpty || confirmedOld);
        }
        const validIds = new Set(state.channels.filter(c => c.inactive).map(c => c.id));
        for (const id of [...state.selected]) {
            if (!validIds.has(id)) state.selected.delete(id);
        }
    }

    function applyPeriodChange() {
        state.periodValue = Math.max(1, Math.min(120, Number(state.periodValue) || CONFIG.defaultValue));
        recomputeInactive();
        const inactiveList = state.channels.filter(c => c.inactive);
        state.selected = new Set(inactiveList.map(c => c.id));
        if (state.channels.some(c => c.scanned) && !state.scanning && !state.unfollowing) {
            state.statusText = `Filtro actualizado (${formatPeriodLabel()}): ${inactiveList.length} canales inactivos.`;
        }
        render();
    }

    async function scanChannels() {
        if (state.scanning || state.unfollowing) return;
        const ad = getAdapter();
        const list = ad.getSubscriptionsFromDom();
        if (!list.length) {
            state.alertWarning = 'No hay canales cargados aquí. Ve a /feed/channels y haz scroll para cargar tu lista (si usas consola, vuelve a pegar el script allí).';
            state.statusText = 'Sin canales cargados en la vista actual.';
            render();
            return;
        }

        state.alertWarning = null;
        state.scanning = true;
        state.stopRequested = false;
        state.channels = list;
        state.selected.clear();
        state.progress = { current: 0, total: list.length };
        state.statusText = `Analizando ${list.length} canales...`;
        render();

        for (let i = 0; i < list.length; i++) {
            if (state.stopRequested) {
                state.statusText = `Análisis detenido en ${i}/${list.length} canales.`;
                break;
            }
            try {
                list[i] = await ad.checkChannelActivity(list[i]);
            } catch (err) {
                list[i].scanned = true;
                list[i].error = err?.message || 'Error de red';
            }
            state.progress.current = i + 1;
            state.statusText = `Analizando canales (${i + 1} de ${list.length})`;
            render();
            if (i < list.length - 1) await sleep(CONFIG.scanDelayMs);
        }

        recomputeInactive();
        const inactiveList = state.channels.filter(c => c.inactive);
        state.selected = new Set(inactiveList.map(c => c.id));
        state.scanning = false;
        if (!state.stopRequested) {
            state.statusText = `Análisis terminado: ${inactiveList.length} canales sin actividad en >= ${formatPeriodLabel()}.`;
        }
        render();
    }

    async function unsubscribeSelected() {
        if (state.scanning || state.unfollowing) return;
        const targets = state.channels.filter(c => state.selected.has(c.id) && !c.unsubscribed);
        if (!targets.length) {
            state.alertWarning = 'Marca al menos un canal en la lista antes de dar de baja.';
            state.statusText = 'No hay canales seleccionados.';
            render();
            return;
        }
        if (!confirm(`¿Quieres dejar de seguir a ${targets.length} canal(es) marcado(s)?`)) return;

        state.alertWarning = null;
        const ad = getAdapter();
        state.unfollowing = true;
        state.stopRequested = false;
        state.progress = { current: 0, total: targets.length };
        let okCount = 0;

        for (let i = 0; i < targets.length; i++) {
            if (state.stopRequested) {
                state.statusText = `Proceso detenido. Dados de baja: ${okCount}/${targets.length}.`;
                break;
            }
            const ch = targets[i];
            state.statusText = `Dando de baja a "${ch.name}" (${i + 1} de ${targets.length})...`;
            render();

            try {
                await ad.unsubscribeChannel(ch);
                ch.unsubscribed = true;
                ch.inactive = false;
                state.selected.delete(ch.id);
                okCount++;
            } catch (err) {
                ch.error = err?.message || 'No se pudo dar de baja';
            }

            state.progress.current = i + 1;
            render();

            if (i < targets.length - 1 && !state.stopRequested) {
                await sleep(CONFIG.unfollowDelayMs);
                if ((i + 1) % CONFIG.pauseEvery === 0) {
                    state.statusText = `Pausa de seguridad (${CONFIG.pauseDurationMs / 1000}s) para proteger tu cuenta...`;
                    render();
                    await sleep(CONFIG.pauseDurationMs);
                }
            }
        }

        state.unfollowing = false;
        if (!state.stopRequested) {
            state.statusText = `Listo: se completó la baja de ${okCount} de ${targets.length} canales seleccionados.`;
        }
        render();
    }

    const host = document.createElement('div');
    host.id = 'pulso-yt-host';
    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
    *{box-sizing:border-box}
    .wrap{position:fixed;inset:18px;z-index:2147483647;max-width:920px;margin:auto;max-height:calc(100vh - 36px);display:flex;flex-direction:column;background:#0d1017;color:#f8fafc;border:1px solid #232938;border-radius:18px;box-shadow:0 30px 80px rgba(0,0,0,.78);font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;overflow:hidden}
    .wrap[hidden]{display:none}
    .dock-tab{position:fixed;right:18px;bottom:0;z-index:2147483647;display:inline-flex;align-items:center;gap:10px;padding:10px 16px;border-radius:14px 14px 0 0;background:linear-gradient(180deg,#171c28 0%,#11151e 100%);color:#f8fafc;border:1px solid #2d364b;border-bottom:none;box-shadow:0 -8px 28px rgba(0,0,0,.55);font:600 13px/1.1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;cursor:pointer;transition:transform .14s ease,border-color .14s ease,background .14s ease}
    .dock-tab:hover{background:linear-gradient(180deg,#1e2535 0%,#151a26 100%);border-color:#445273;transform:translateY(-2px)}
    .dock-tab[hidden]{display:none}
    .dock-dot{width:8px;height:8px;border-radius:50%;background:#ff4d6a;box-shadow:0 0 10px rgba(255,77,106,.75);flex-shrink:0}
    .head{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:14px 20px;background:linear-gradient(180deg,#161b26 0%,#11151e 100%);border-bottom:1px solid #232938}
    .brand-row{display:flex;align-items:center;gap:12px;min-width:0}
    .logo-box{width:40px;height:40px;border-radius:12px;background:radial-gradient(circle at 30% 25%,rgba(255,68,97,.28),rgba(255,42,75,.08));border:1px solid rgba(255,68,97,.42);display:grid;place-items:center;flex-shrink:0;color:#ff4d6a;box-shadow:0 0 24px rgba(255,42,75,.16)}
    .brand-text{display:flex;flex-direction:column;gap:2px;min-width:0}
    .title-line{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    .head h1{margin:0;font-size:16px;font-weight:700;letter-spacing:-0.01em}
    .badge-ver{font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:#1d2434;color:#cbd5e1;border:1px solid #2e384e}
    .credit{font-size:12px;color:#94a3b8}
    .controls{display:flex;flex-wrap:wrap;gap:9px;align-items:center;padding:11px 20px;border-bottom:1px solid #202635;background:#11151e}
    label.inline{display:inline-flex;align-items:center;gap:7px;font-size:13px;color:#e2e8f0;background:#0b0e14;border:1px solid #283042;padding:5px 10px;border-radius:10px}
    input[type="number"],select{padding:3px 7px;border-radius:7px;border:1px solid #354058;background:#151a26;color:#fff;font-weight:700}
    input[type="number"]{width:58px;text-align:center}
    select{cursor:pointer}
    button{cursor:pointer;border:1px solid #2d364b;background:#1a202e;color:#f8fafc;padding:7px 12px;border-radius:10px;font-weight:600;font-size:13px;transition:background .15s,border-color .15s,transform .08s}
    button:hover:not(:disabled){background:#242c3f;border-color:#3c4763}
    button:active:not(:disabled){transform:translateY(1px)}
    button:disabled{opacity:.42;cursor:not-allowed}
    button.primary{background:#ff2a4b;border-color:#ff2a4b;color:#fff}
    button.primary:hover:not(:disabled){background:#ff425f;border-color:#ff425f}
    button.danger{background:#dc2626;border-color:#dc2626;color:#fff}
    button.danger:hover:not(:disabled){background:#ef4444;border-color:#ef4444}
    button.ghost{background:transparent}
    .alert-banner{margin:12px 20px 0;padding:11px 14px;border-radius:12px;background:rgba(245,158,11,.14);border:1px solid rgba(251,191,36,.48);color:#fde68a;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;font-weight:600;font-size:13px;box-shadow:0 8px 24px rgba(0,0,0,.32)}
    .alert-banner[hidden]{display:none}
    .alert-left{display:flex;align-items:center;gap:9px;min-width:0;flex:1}
    .alert-icon{width:22px;height:22px;border-radius:50%;background:rgba(251,191,36,.22);border:1px solid rgba(251,191,36,.6);color:#fcd34d;display:grid;place-items:center;font-weight:800;font-size:12px;flex-shrink:0}
    .alert-action{background:#f59e0b;border-color:#f59e0b;color:#111827;padding:5px 10px;border-radius:8px;font-size:12px;font-weight:700;text-decoration:none;flex-shrink:0}
    .alert-action:hover{background:#fbbf24;border-color:#fbbf24}
    .status-box{padding:10px 20px;background:#0e121a;border-bottom:1px solid #1e2433;display:flex;flex-direction:column;gap:8px}
    .status-top{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:13px;color:#cbd5e1}
    .status-left{display:flex;align-items:center;gap:10px;min-width:0}
    .spinner{width:17px;height:17px;border-radius:50%;border:2.3px solid rgba(255,77,106,.22);border-top-color:#ff4d6a;animation:pulsoSpin .75s linear infinite;flex-shrink:0}
    @keyframes pulsoSpin{to{transform:rotate(360deg)}}
    .prog-track{height:6px;width:100%;background:#19202e;border-radius:999px;overflow:hidden}
    .prog-fill{height:100%;width:0%;background:linear-gradient(90deg,#ff2a4b,#ff7a59);border-radius:999px;transition:width .2s ease}
    .list{padding:14px 20px;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(255px,1fr));gap:10px;flex:1;align-content:start}
    .card{display:flex;flex-direction:column;justify-content:space-between;gap:10px;padding:11px 12px;border:1px solid #212838;border-radius:13px;background:#131822;min-width:0}
    .card:hover{border-color:#323c54}
    .card.done{opacity:.58;background:#10141c}
    .card-top{display:flex;align-items:center;gap:9px;min-width:0}
    .card input[type="checkbox"]{width:16px;height:16px;accent-color:#ff2a4b;cursor:pointer;flex-shrink:0}
    .avatar{width:34px;height:34px;border-radius:50%;object-fit:cover;background:#1c2333;border:1px solid #2d374e;flex-shrink:0}
    .avatar-fallback{width:34px;height:34px;border-radius:50%;background:#231824;border:1px solid rgba(255,77,106,.35);color:#fda4af;display:grid;place-items:center;font-weight:700;font-size:13px;flex-shrink:0}
    .name{font-weight:650;font-size:13.5px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0}
    .card-bottom{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
    .meta-group{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
    .tag{font-size:11px;font-weight:650;padding:2px 7px;border-radius:999px;background:#261720;color:#fda4af;border:1px solid rgba(251,113,133,.3)}
    .tag.ok{background:#12251d;color:#6ee7b7;border-color:rgba(52,211,153,.3)}
    .tag.err{background:#291619;color:#fca5a5;border-color:rgba(248,113,133,.32)}
    .tag.warn{background:#231f14;color:#fcd34d;border-color:rgba(251,191,36,.3)}
    .meta{font-size:11.5px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:145px}
    .card a{color:#93c5fd;text-decoration:none;font-size:11.5px;font-weight:600;padding:4px 8px;border-radius:8px;border:1px solid #263046;background:#171d2a;flex-shrink:0}
    .card a:hover{background:#20283b;text-decoration:none}
    .empty{grid-column:1/-1;text-align:center;color:#94a3b8;padding:42px 18px;border:1px dashed #242b3c;border-radius:15px;background:#121620}
    .empty strong{display:block;color:#f1f5f9;font-size:15px;margin-bottom:6px}
    .foot{padding:10px 20px;font-size:12px;color:#94a3b8;background:#131721;border-top:1px solid #232938;display:flex;justify-content:space-between;align-items:center;gap:12px}
  `;

    function createAvatarElement(ch) {
        const fallback = document.createElement('div');
        fallback.className = 'avatar-fallback';
        fallback.textContent = (ch.name || '?').trim().charAt(0).toUpperCase() || '?';

        if (!ch.avatar) return fallback;

        const img = document.createElement('img');
        img.className = 'avatar';
        img.src = ch.avatar;
        img.alt = ch.name;
        img.loading = 'lazy';
        img.referrerPolicy = 'no-referrer';
        img.onerror = () => {
            img.replaceWith(fallback);
        };
        return img;
    }

    const panel = document.createElement('div');
    panel.className = 'wrap';
    panel.hidden = state.minimized;

    const dockTab = document.createElement('button');
    dockTab.type = 'button';
    dockTab.className = 'dock-tab';
    dockTab.hidden = !state.minimized;
    dockTab.append(createLogoSvg(16));
    const dockDot = document.createElement('span');
    dockDot.className = 'dock-dot';
    const dockLabel = document.createElement('span');
    dockLabel.textContent = APP;
    dockTab.append(dockLabel, dockDot);
    dockTab.onclick = () => show();

    shadow.append(style, panel, dockTab);
    document.body.append(host);

    function render() {
        const busy = state.scanning || state.unfollowing;
        const shownChannels = state.channels.filter(c => c.inactive || c.unsubscribed || c.error || (state.stopRequested && !c.scanned));
        const selectableIds = shownChannels.filter(c => !c.unsubscribed && c.scanned && c.inactive).map(c => c.id);
        const allChecked = selectableIds.length > 0 && selectableIds.every(id => state.selected.has(id));

        panel.hidden = state.minimized;
        dockTab.hidden = !state.minimized;
        dockLabel.textContent = busy
            ? `${APP} · ${state.progress.current}/${state.progress.total}`
            : APP;

        panel.replaceChildren();

        const head = document.createElement('div');
        head.className = 'head';

        const brandRow = document.createElement('div');
        brandRow.className = 'brand-row';

        const logoBox = document.createElement('div');
        logoBox.className = 'logo-box';
        logoBox.append(createLogoSvg(22));

        const brandText = document.createElement('div');
        brandText.className = 'brand-text';

        const titleLine = document.createElement('div');
        titleLine.className = 'title-line';

        const title = document.createElement('h1');
        title.textContent = `${APP} · Limpieza de canales`;

        const verBadge = document.createElement('span');
        verBadge.className = 'badge-ver';
        verBadge.textContent = `v${VERSION}`;

        titleLine.append(title, verBadge);

        const credit = document.createElement('span');
        credit.className = 'credit';
        credit.textContent = `Creado por ${AUTHOR}`;

        brandText.append(titleLine, credit);
        brandRow.append(logoBox, brandText);

        const hideBtn = document.createElement('button');
        hideBtn.className = 'ghost';
        hideBtn.textContent = 'Minimizar';
        hideBtn.onclick = () => hide();

        head.append(brandRow, hideBtn);

        const controls = document.createElement('div');
        controls.className = 'controls';

        const pLabel = document.createElement('label');
        pLabel.className = 'inline';
        pLabel.textContent = 'Sin subir vídeo hace:';

        const pInput = document.createElement('input');
        pInput.type = 'number';
        pInput.min = '1';
        pInput.max = '120';
        pInput.value = String(state.periodValue);
        pInput.disabled = busy;
        pInput.onchange = () => {
            state.periodValue = Math.max(1, Math.min(120, Number(pInput.value) || CONFIG.defaultValue));
            pInput.value = String(state.periodValue);
            applyPeriodChange();
        };

        const uSelect = document.createElement('select');
        uSelect.disabled = busy;
        const optMonths = document.createElement('option');
        optMonths.value = 'months';
        optMonths.textContent = 'meses';
        const optYears = document.createElement('option');
        optYears.value = 'years';
        optYears.textContent = 'años';
        uSelect.append(optMonths, optYears);
        uSelect.value = state.periodUnit;
        uSelect.onchange = () => {
            state.periodUnit = uSelect.value === 'years' ? 'years' : 'months';
            applyPeriodChange();
        };

        pLabel.append(pInput, uSelect);

        const scanBtn = document.createElement('button');
        scanBtn.className = 'primary';
        scanBtn.textContent = state.scanning ? 'Analizando...' : 'Analizar canales';
        scanBtn.disabled = busy;
        scanBtn.onclick = () => scanChannels();

        const selectAllBtn = document.createElement('button');
        selectAllBtn.textContent = allChecked ? 'Desmarcar todos' : 'Marcar todos';
        selectAllBtn.disabled = busy || !selectableIds.length;
        selectAllBtn.onclick = () => {
            if (allChecked) state.selected.clear();
            else state.selected = new Set(selectableIds);
            render();
        };

        const unsubBtn = document.createElement('button');
        unsubBtn.className = 'danger';
        unsubBtn.textContent = `Dar de baja (${state.selected.size})`;
        unsubBtn.disabled = busy || state.selected.size === 0;
        unsubBtn.onclick = () => unsubscribeSelected();

        const stopBtn = document.createElement('button');
        stopBtn.textContent = 'Detener';
        stopBtn.disabled = !busy;
        stopBtn.onclick = () => {
            state.stopRequested = true;
        };

        controls.append(pLabel, scanBtn, selectAllBtn, unsubBtn, stopBtn);

        const alertBanner = document.createElement('div');
        alertBanner.className = 'alert-banner';
        alertBanner.hidden = !state.alertWarning;

        const alertLeft = document.createElement('div');
        alertLeft.className = 'alert-left';

        const alertIcon = document.createElement('span');
        alertIcon.className = 'alert-icon';
        alertIcon.textContent = '!';

        const alertMsg = document.createElement('span');
        alertMsg.textContent = state.alertWarning || '';

        alertLeft.append(alertIcon, alertMsg);
        alertBanner.append(alertLeft);

        if (location.pathname !== '/feed/channels') {
            const goChannelsLink = document.createElement('a');
            goChannelsLink.className = 'alert-action';
            goChannelsLink.href = 'https://www.youtube.com/feed/channels';
            goChannelsLink.textContent = 'Ir a /feed/channels';
            goChannelsLink.onclick = () => {
                try {
                    sessionStorage.setItem(AUTO_RUN_KEY, '1');
                } catch { }
            };
            alertBanner.append(goChannelsLink);
        }

        const statusBox = document.createElement('div');
        statusBox.className = 'status-box';

        const statusTop = document.createElement('div');
        statusTop.className = 'status-top';

        const statusLeft = document.createElement('div');
        statusLeft.className = 'status-left';

        if (busy) {
            const spinner = document.createElement('span');
            spinner.className = 'spinner';
            spinner.setAttribute('aria-label', 'Cargando');
            statusLeft.append(spinner);
        }

        const stText = document.createElement('span');
        stText.textContent = state.statusText;
        statusLeft.append(stText);

        const stProg = document.createElement('span');
        stProg.className = 'meta';
        const pct = state.progress.total
            ? Math.round((state.progress.current / state.progress.total) * 100)
            : 0;
        stProg.textContent = state.progress.total
            ? `${state.progress.current}/${state.progress.total} (${pct}%)`
            : '';

        statusTop.append(statusLeft, stProg);

        const progTrack = document.createElement('div');
        progTrack.className = 'prog-track';
        const progFill = document.createElement('div');
        progFill.className = 'prog-fill';
        progFill.style.width = `${pct}%`;
        progTrack.append(progFill);

        statusBox.append(statusTop, progTrack);

        const list = document.createElement('div');
        list.className = 'list';

        if (!shownChannels.length) {
            const empty = document.createElement('div');
            empty.className = 'empty';
            const emptyTitle = document.createElement('strong');
            emptyTitle.textContent = 'Tu panel está listo';
            const emptyDesc = document.createElement('span');
            emptyDesc.textContent = 'Abre /feed/channels, haz scroll si tienes muchos canales y pulsa "Analizar canales".';
            empty.append(emptyTitle, emptyDesc);
            list.append(empty);
        } else {
            for (const ch of shownChannels) {
                const card = document.createElement('div');
                card.className = 'card' + (ch.unsubscribed ? ' done' : '');

                const cardTop = document.createElement('div');
                cardTop.className = 'card-top';

                const cb = document.createElement('input');
                cb.type = 'checkbox';
                cb.checked = state.selected.has(ch.id);
                cb.disabled = busy || ch.unsubscribed || !ch.scanned;
                cb.onchange = () => {
                    if (cb.checked) state.selected.add(ch.id);
                    else state.selected.delete(ch.id);
                    render();
                };

                const avatarNode = createAvatarElement(ch);

                const nameEl = document.createElement('div');
                nameEl.className = 'name';
                nameEl.title = ch.name;
                nameEl.textContent = ch.name;

                cardTop.append(cb, avatarNode, nameEl);

                const cardBottom = document.createElement('div');
                cardBottom.className = 'card-bottom';

                const metaGroup = document.createElement('div');
                metaGroup.className = 'meta-group';

                const tag = document.createElement('span');
                if (ch.unsubscribed) {
                    tag.className = 'tag ok';
                    tag.textContent = 'Dado de baja';
                } else if (ch.error) {
                    tag.className = 'tag err';
                    tag.textContent = 'Revisar';
                } else if (!ch.scanned) {
                    tag.className = 'tag warn';
                    tag.textContent = 'Pendiente';
                } else if (ch.publishedText && typeof ch.monthsAgo === 'number') {
                    tag.className = 'tag';
                    tag.textContent = `${ch.monthsAgo} meses`;
                } else if (ch.noVideosConfirmed) {
                    tag.className = 'tag';
                    tag.textContent = 'Sin vídeos';
                } else {
                    tag.className = 'tag warn';
                    tag.textContent = 'Revisar';
                }

                const metaEl = document.createElement('span');
                metaEl.className = 'meta';
                const label = ch.unsubscribed ? 'Suscripción eliminada' : formatActivityLabel(ch);
                metaEl.title = label;
                metaEl.textContent = label;

                metaGroup.append(tag, metaEl);

                const link = document.createElement('a');
                link.href = ch.url;
                link.target = '_blank';
                link.rel = 'noreferrer noopener';
                link.textContent = 'Ver canal';

                cardBottom.append(metaGroup, link);
                card.append(cardTop, cardBottom);
                list.append(card);
            }
        }

        const foot = document.createElement('div');
        foot.className = 'foot';
        const footLeft = document.createElement('span');
        footLeft.textContent = `Creado por ${AUTHOR}`;
        const footRight = document.createElement('span');
        footRight.textContent = `${APP} · Suscripciones inactivas`;
        foot.append(footLeft, footRight);

        panel.append(head, controls, alertBanner, statusBox, list, foot);
    }

    function show() {
        state.minimized = false;
        render();
    }

    function hide() {
        state.minimized = true;
        render();
    }

    window.__PULSO__ = {
        app: APP,
        author: AUTHOR,
        version: VERSION,
        show,
        hide,
        diagnose,
        debugDomSample,
        inspectChannel,
        useAdapter(key) {
            if (!YT_ADAPTERS[key]) throw new Error(`Adaptador desconocido: ${key}`);
            activeKey = key;
            return activeKey;
        },
        registerAdapter(key, obj) {
            YT_ADAPTERS[key] = obj;
            return Object.keys(YT_ADAPTERS);
        }
    };

    render();

    let shouldAutoRun = false;
    try {
        shouldAutoRun = sessionStorage.getItem(AUTO_RUN_KEY) === '1';
        if (shouldAutoRun) sessionStorage.removeItem(AUTO_RUN_KEY);
    } catch { }

    if (location.pathname === '/feed/channels' && shouldAutoRun) {
        setTimeout(() => scanChannels(), 600);
    }
})();