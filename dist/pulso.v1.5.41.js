/* Pulso v1.5.41 — Creado por YosyGIT
   Auditoría y limpieza de suscripciones inactivas en YouTube.
   Pegar en la consola estando en https://www.youtube.com/feed/channels (con sesión iniciada). */
(() => {
  'use strict';

  const APP = 'Pulso';
  const AUTHOR = 'YosyGIT';
  const VERSION = '1.5.41';
  const SVG_NS = 'http://www.w3.org/2000/svg';

  if (location.hostname !== 'www.youtube.com') {
    alert('Abre https://www.youtube.com/feed/channels con sesión iniciada y pega el script allí.');
    return;
  }

  document.getElementById('pulso-yt-host')?.remove();

  const SPEED_PROFILES = {
    slow: {
      key: 'slow',
      label: 'Lenta (1 a la vez)',
      concurrency: 1,
      delayMs: 360,
      riskText: 'Riesgo bajo: va de 1 en 1 y reduce al máximo las redirecciones temporales por rate limit (302 google.com/sorry).'
    },
    fast: {
      key: 'fast',
      label: 'Rápida (2 en paralelo)',
      concurrency: 2,
      delayMs: 240,
      riskText: 'Riesgo moderado: acelera el escaneo con 2 peticiones en paralelo; si ves cortes por rate limit, baja a Lenta.'
    },
    very_fast: {
      key: 'very_fast',
      label: 'Muy rápida (3 en paralelo)',
      concurrency: 3,
      delayMs: 180,
      riskText: 'Más rápida, pero más arriesgada: más peticiones seguidas aumentan el riesgo de rate limit temporal (302 google.com/sorry bloqueado por CORS) y canales por revisar.'
    }
  };

  const CONFIG = {
    activeAdapter: 'v1_web',
    defaultValue: 12,
    defaultUnit: 'months', // 'months' | 'years'
    defaultSort: 'inactivity_desc', // 'inactivity_desc' | 'inactivity_asc' | 'alpha_asc' | 'alpha_desc'
    defaultSpeed: 'fast', // 'slow' | 'fast' | 'very_fast'
    defaultIncludeNoVideos: true,
    sorryCooldownMs: 6000,
    unfollowDelayMs: 2000,
    pauseEvery: 10,
    pauseDurationMs: 8000,
    startMinimized: false
  };

  const state = {
    periodValue: CONFIG.defaultValue,
    periodUnit: CONFIG.defaultUnit,
    speedProfile: CONFIG.defaultSpeed,
    includeNoVideos: CONFIG.defaultIncludeNoVideos,
    searchQuery: '',
    sortBy: CONFIG.defaultSort,
    scanning: false,
    unfollowing: false,
    stopRequested: false,
    minimized: CONFIG.startMinimized,
    channels: [],
    selected: new Set(),
    statusText: 'Elige velocidad, tiempo de inactividad y pulsa "Analizar canales".',
    alertWarning: null,
    progress: { current: 0, total: 0 }
  };

  const sleep = ms => new Promise(r => setTimeout(r, ms));

  function getActiveSpeedProfile() {
    return SPEED_PROFILES[state.speedProfile] || SPEED_PROFILES[CONFIG.defaultSpeed] || SPEED_PROFILES.fast;
  }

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

  function formatMonthsAndYears(months) {
    const m = Math.max(0, Math.floor(Number(months) || 0));
    const monthLabel = `${m} ${m === 1 ? 'mes' : 'meses'}`;
    if (m < 12) return monthLabel;

    const years = Math.floor(m / 12);
    const remMonths = m % 12;
    const yearText = `${years} ${years === 1 ? 'año' : 'años'}`;

    if (remMonths === 0) {
      return `${monthLabel} (${yearText})`;
    }
    const remText = `${remMonths} ${remMonths === 1 ? 'mes' : 'meses'}`;
    return `${monthLabel} (${yearText} y ${remText})`;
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

  function extractAvatarFromThumbnails(thumbs) {
    if (!Array.isArray(thumbs) || !thumbs.length) return null;
    for (let i = thumbs.length - 1; i >= 0; i--) {
      const clean = sanitizeAvatarUrl(thumbs[i]?.url);
      if (clean) return clean;
    }
    return null;
  }

  function normalizeText(text) {
    return String(text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function parseRelativeMonths(text) {
    if (!text || typeof text !== 'string') return null;
    const clean = normalizeText(text);
    if (!clean) return null;

    if (/en vivo|live|estreno|upcoming|pronto|ahora|just now/.test(clean) && !/\d/.test(clean)) {
      return 0;
    }

    const relMatch = clean.match(
      /(?:hace\s*)?(\d+(?:[.,]\d+)?)\s*(anos?|ano|a|years?|yr|yrs|meses?|mes|m|months?|mo|semanas?|sem|weeks?|wk|wks|dias?|dia|days?|d|horas?|hora|hours?|h|minutos?|minuto|minutes?|min|segundos?|segundo|seconds?|s)(?:\s+(?:atras|ago))?(?=$|[^a-z.])/
    );
    if (relMatch) {
      const hasContext = /(?:hace|atras|ago)\b/.test(clean) || !/^[amhdws]$/.test(relMatch[2]);
      if (!hasContext) return null;

      const n = Math.floor(Number(relMatch[1].replace(',', '.')));
      const safeN = Number.isFinite(n) && n >= 0 ? n : 0;
      const unit = relMatch[2];

      if (/^(ano|anos|a|year|years|yr|yrs)$/.test(unit)) return safeN * 12;
      if (/^(mes|meses|m|month|months|mo)$/.test(unit)) return safeN;
      if (/^(semana|semanas|sem|week|weeks|wk|wks)$/.test(unit)) return Math.floor(safeN / 4);
      if (/^(dia|dias|day|days|d|hora|horas|hour|hours|h|minuto|minutos|minute|minutes|min|segundo|segundos|second|seconds|s)$/.test(unit)) {
        return 0;
      }
    }

    return null;
  }

  function findFirstRelativeMatchInNode(node, depth = 0, maxDepth = 24) {
    if (!node || depth > maxDepth) return null;
    if (typeof node === 'string') {
      const s = node.trim();
      return s && parseRelativeMonths(s) !== null ? s : null;
    }
    if (Array.isArray(node)) {
      for (const item of node) {
        const hit = findFirstRelativeMatchInNode(item, depth + 1, maxDepth);
        if (hit) return hit;
      }
      return null;
    }
    if (typeof node === 'object') {
      if (typeof node.content === 'string') {
        const c = node.content.trim();
        if (c && parseRelativeMonths(c) !== null) return c;
      }
      if (typeof node.accessibilityLabel === 'string') {
        const a = node.accessibilityLabel.trim();
        if (a && parseRelativeMonths(a) !== null) return a;
      }
      if (typeof node.simpleText === 'string') {
        const st = node.simpleText.trim();
        if (st && parseRelativeMonths(st) !== null) return st;
      }
      if (Array.isArray(node.runs)) {
        const joined = node.runs.map(r => r?.text || '').join('').trim();
        if (joined && parseRelativeMonths(joined) !== null) return joined;
      }
      for (const val of Object.values(node)) {
        if (val && typeof val === 'object') {
          const hit = findFirstRelativeMatchInNode(val, depth + 1, maxDepth);
          if (hit) return hit;
        }
      }
    }
    return null;
  }

  function collectStrings(node, out = [], depth = 0, maxDepth = 14) {
    if (!node || depth > maxDepth) return out;
    if (typeof node === 'string') {
      const s = node.trim();
      if (s) out.push(s);
      return out;
    }
    if (Array.isArray(node)) {
      for (const item of node) collectStrings(item, out, depth + 1, maxDepth);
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
        if (val && typeof val === 'object') collectStrings(val, out, depth + 1, maxDepth);
      }
    }
    return out;
  }

  function isPlaylistNode(node) {
    if (!node || typeof node !== 'object') return false;
    return Boolean(node.playlistRenderer || node.gridPlaylistRenderer || node.lockupPlaylistViewModel || node.playlistId);
  }

  function extractPublishedTextFromVideoNode(vid) {
    if (!vid || typeof vid !== 'object' || isPlaylistNode(vid)) return null;

    const prioritySources = [
      vid.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel?.metadataRows,
      vid.contentMetadataViewModel?.metadataRows,
      vid.metadata?.videoMetadataViewModel?.timeText,
      vid.publishedTimeText,
      vid.upcomingEventData?.upcomingText
    ];

    for (const src of prioritySources) {
      const hit = findFirstRelativeMatchInNode(src, 0, 18);
      if (hit) return hit;
    }

    return findFirstRelativeMatchInNode(vid, 0, 24);
  }

  function extractPublishedTextFromHtml(html) {
    if (!html || typeof html !== 'string') return null;
    const matches = html.match(
      /(?:hace\s+\d+\s+(?:anos?|ano|a|meses?|mes|m|semanas?|sem\.?|dias?|dia|d|horas?|hora|h|minutos?|minuto|min)|\d+\s+(?:years?|yr|yrs|months?|mo|weeks?|wk|wks|days?|d|hours?|h|minutes?|min)\s+ago)/gi
    ) || [];

    for (const raw of matches) {
      const cleaned = raw.trim();
      if (parseRelativeMonths(cleaned) !== null) {
        return cleaned;
      }
    }
    return null;
  }

  function findVideoNodesOrdered(root) {
    const found = [];
    const seen = new Set();

    function pushCandidate(cand) {
      if (!cand || typeof cand !== 'object' || seen.has(cand) || isPlaylistNode(cand)) return;
      seen.add(cand);
      found.push(cand);
    }

    const richContents = root?.richGridRenderer?.contents;
    if (Array.isArray(richContents)) {
      for (const entry of richContents) {
        const item = entry?.richItemRenderer?.content || entry;
        if (!item || typeof item !== 'object' || isPlaylistNode(item)) continue;
        pushCandidate(item.lockupViewModel || item.videoRenderer || item.gridVideoRenderer || item);
      }
    }

    function walk(node, depth = 0) {
      if (!node || typeof node !== 'object' || depth > 35 || seen.has(node) || isPlaylistNode(node)) return;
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
        const candidate = node.videoRenderer || node.gridVideoRenderer || node.lockupViewModel || node;
        if (!isPlaylistNode(candidate)) {
          found.push(candidate);
        }
      }

      for (const val of Object.values(node)) {
        if (val && typeof val === 'object') walk(val, depth + 1);
      }
    }

    walk(root, 0);
    return found;
  }

  function isNotFound404Channel(ch) {
    if (!ch || !ch.scanned || ch.unsubscribed) return false;
    return ch.errorKind === 'not_found_404';
  }

  function isMissingDateNoVideosChannel(ch) {
    if (!ch || !ch.scanned || ch.unsubscribed || ch.inactive) return false;
    if (ch.errorKind === 'not_found_404') return false;
    if (ch.errorKind === 'rate_or_network') return true;
    if (ch.error || ch.unsubError) return true;
    if (!ch.publishedText && !ch.noVideosConfirmed) return true;
    return false;
  }

  function isChannelVisibleInResults(ch) {
    if (!ch) return false;
    if (ch.unsubscribed) return true;
    if (ch.inactive) return true;
    if (isNotFound404Channel(ch)) return true;
    if (isMissingDateNoVideosChannel(ch)) return Boolean(state.includeNoVideos);
    if (state.stopRequested && !ch.scanned) return true;
    return false;
  }

  function canSelectChannel(ch, busy) {
    if (busy || !ch || ch.unsubscribed || !ch.scanned) return false;
    if (isMissingDateNoVideosChannel(ch) && !state.includeNoVideos) return false;
    return Boolean(ch.inactive || isNotFound404Channel(ch) || isMissingDateNoVideosChannel(ch));
  }

  function toggleIdsSelection(ids) {
    if (!ids.length) return;
    const allSelected = ids.every(id => state.selected.has(id));
    if (allSelected) {
      for (const id of ids) state.selected.delete(id);
    } else {
      for (const id of ids) state.selected.add(id);
    }
    render();
  }

  function formatActivityLabel(item) {
    if (item.unsubError) return item.unsubError;
    if (item.errorKind === 'not_found_404') return 'URL no encontrada (404)';
    if (item.errorKind === 'rate_or_network') return 'Bloqueo temporal / Red';
    if (item.error) return item.error;
    if (!item.scanned) return 'Pendiente';
    if (item.publishedText) return `Último vídeo: ${item.publishedText}`;
    if (item.noVideosConfirmed) return 'Sin vídeos publicados';
    return 'Sin vídeos / fecha no disponible';
  }

  function getSortScore(channel) {
    if (channel.noVideosConfirmed) return Number.MAX_SAFE_INTEGER;
    if (typeof channel.monthsAgo === 'number') return channel.monthsAgo;
    return -1;
  }

  function sortChannelsList(list) {
    const copy = [...list];
    const mode = state.sortBy || CONFIG.defaultSort;

    if (mode === 'alpha_asc') {
      copy.sort((a, b) => normalizeText(a.name).localeCompare(normalizeText(b.name), 'es', { sensitivity: 'base' }));
      return copy;
    }
    if (mode === 'alpha_desc') {
      copy.sort((a, b) => normalizeText(b.name).localeCompare(normalizeText(a.name), 'es', { sensitivity: 'base' }));
      return copy;
    }
    if (mode === 'inactivity_asc') {
      copy.sort((a, b) => {
        const diff = getSortScore(a) - getSortScore(b);
        if (diff !== 0) return diff;
        return normalizeText(a.name).localeCompare(normalizeText(b.name), 'es', { sensitivity: 'base' });
      });
      return copy;
    }

    copy.sort((a, b) => {
      const diff = getSortScore(b) - getSortScore(a);
      if (diff !== 0) return diff;
      return normalizeText(a.name).localeCompare(normalizeText(b.name), 'es', { sensitivity: 'base' });
    });
    return copy;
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
      const srcsetFirst = (img.getAttribute('srcset') || '')
        .split(',')
        .map(part => part.trim().split(/\s+/)[0])
        .find(Boolean);
      const candidates = [
        img.currentSrc,
        img.getAttribute('src'),
        img.getAttribute('data-src'),
        img.dataset?.src,
        srcsetFirst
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
      'a[href^="/channel/"]',
      'a[href]'
    ];
    for (const sel of selectors) {
      const anchors = [...el.querySelectorAll(sel)];
      for (const a of anchors) {
        const p = sanitizePath(a?.getAttribute('href'));
        if (p) return p;
      }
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

  function extractPathFromHtml(html, fallbackPath) {
    const rxList = [
      /"vanityChannelUrl"\s*:\s*"https?:\/\/www\.youtube\.com(\/[^"]+)"/,
      /"channelUrl"\s*:\s*"https?:\/\/www\.youtube\.com(\/[^"]+)"/,
      /<link\s+rel="canonical"\s+href="https?:\/\/www\.youtube\.com(\/[^"]+)"/i,
      /"ownerUrls"\s*:\s*\[\s*"https?:\/\/www\.youtube\.com(\/[^"]+)"/
    ];
    for (const rx of rxList) {
      const m = html.match(rx);
      if (m?.[1]) {
        const clean = sanitizePath(m[1]);
        if (clean) return clean;
      }
    }
    return fallbackPath;
  }

  function findDomChannelRenderer(channel) {
    const renderers = [...document.querySelectorAll('ytd-channel-renderer')];
    const targetPathNorm = normalizeText(channel.path);
    const targetNameNorm = normalizeText(channel.name);

    for (const el of renderers) {
      const p = sanitizePath(extractChannelLinkFromRenderer(el));
      const pNorm = normalizeText(p);
      if (pNorm && targetPathNorm && (pNorm === targetPathNorm || targetPathNorm.endsWith(pNorm) || pNorm.endsWith(targetPathNorm))) {
        return el;
      }
    }

    if (targetNameNorm) {
      for (const el of renderers) {
        const nameEl = el.querySelector('#text.ytd-channel-name') || el.querySelector('a#channel-title, span#title');
        const rName = normalizeText(nameEl?.textContent || '');
        if (rName && rName === targetNameNorm) {
          return el;
        }
      }
    }

    return null;
  }

  function collectDeepButtons(root) {
    const out = [];
    const seen = new Set();

    function walk(node, depth = 0) {
      if (!node || depth > 12 || seen.has(node)) return;
      seen.add(node);

      if (node.nodeType === 1) {
        if ((node.tagName || '').toLowerCase() === 'button') {
          out.push(node);
        }
        if (node.shadowRoot) {
          walk(node.shadowRoot, depth + 1);
        }
        for (const child of node.children || []) {
          walk(child, depth + 1);
        }
      } else if (node.nodeType === 11) {
        for (const child of node.children || []) {
          walk(child, depth + 1);
        }
      }
    }

    walk(root, 0);
    return out;
  }

  function fireUserActivation(el) {
    if (!el) return;
    const rect = el.getBoundingClientRect?.() || { left: 10, top: 10, width: 20, height: 20 };
    const cx = Math.round(rect.left + rect.width / 2);
    const cy = Math.round(rect.top + rect.height / 2);
    const common = {
      bubbles: true,
      cancelable: true,
      composed: true,
      view: window,
      clientX: cx,
      clientY: cy,
      button: 0,
      buttons: 1
    };

    try { el.focus?.({ preventScroll: true }); } catch { }
    try { el.dispatchEvent(new PointerEvent('pointerdown', { ...common, pointerId: 1, pointerType: 'mouse', isPrimary: true })); } catch { }
    try { el.dispatchEvent(new MouseEvent('mousedown', common)); } catch { }
    try { el.dispatchEvent(new PointerEvent('pointerup', { ...common, buttons: 0, pointerId: 1, pointerType: 'mouse', isPrimary: true })); } catch { }
    try { el.dispatchEvent(new MouseEvent('mouseup', { ...common, buttons: 0 })); } catch { }
    el.click?.();
    try { el.dispatchEvent(new MouseEvent('click', { ...common, buttons: 0 })); } catch { }
  }

  function isButtonUnsubscribed(btn) {
    if (!btn || !btn.isConnected) return true;
    const aria = normalizeText(btn.getAttribute('aria-label') || '');
    const txt = normalizeText(btn.innerText || btn.textContent || '');
    const combined = `${aria} ${txt}`.trim();
    const stillSubscribed = /\banular suscripcion\b|\bsuscrito\/a\b|\bsuscrit[oa]s?\b|\bsubscribed\b|\bunsubscribe\b/.test(combined);
    const isSubscribeNow = /\bsuscribirse\b|\bsubscribe\b/.test(combined) && !stillSubscribed;
    return isSubscribeNow;
  }

  async function tryDomUnsubscribe(channel) {
    const renderer = findDomChannelRenderer(channel);
    if (!renderer) return false;

    const buttons = collectDeepButtons(renderer);
    const subBtn =
      buttons.find(b => /\banular suscripcion\b|\bunsubscribe\b/.test(normalizeText(b.getAttribute?.('aria-label') || ''))) ||
      buttons.find(b => /\bsuscrito\/a\b|\bsuscrit[oa]s?\b|\bsubscribed\b/.test(normalizeText(`${b.innerText || b.textContent || ''} ${b.getAttribute?.('aria-label') || ''}`))) ||
      renderer.querySelector('ytd-subscribe-button-renderer button, yt-subscribe-button-view-model button');

    if (!subBtn) return false;
    if (isButtonUnsubscribed(subBtn)) return true;

    subBtn.scrollIntoView({ block: 'center', behavior: 'instant' });
    await sleep(150);
    fireUserActivation(subBtn);

    let confirmedClick = false;
    for (let attempt = 0; attempt < 15; attempt++) {
      await sleep(220);
      const dialogs = [...document.querySelectorAll('yt-confirm-dialog-renderer, tp-yt-paper-dialog')];
      for (const dlg of dialogs) {
        const dlgText = normalizeText(dlg.innerText || dlg.textContent || '');
        if (!/anular tu suscripcion|anular suscripcion|unsubscribe/.test(dlgText)) continue;

        const confirmHost = dlg.querySelector('#confirm-button');
        const confirmInnerBtn = confirmHost
          ? (collectDeepButtons(confirmHost)[0] || confirmHost)
          : null;

        const exactBtn = confirmInnerBtn || collectDeepButtons(dlg).find(b => {
          const t = normalizeText(`${b.innerText || b.textContent || ''} ${b.getAttribute?.('aria-label') || ''}`);
          return /^(anular suscripcion|dejar de suscribir|unsubscribe)$/.test(t);
        });

        if (exactBtn) {
          fireUserActivation(exactBtn);
          if (confirmHost && confirmHost !== exactBtn) {
            confirmHost.click?.();
          }
          confirmedClick = true;
          break;
        }
      }
      if (confirmedClick) break;
    }

    for (let check = 0; check < 14; check++) {
      await sleep(250);
      if (!renderer.isConnected || isButtonUnsubscribed(subBtn)) {
        return true;
      }
    }

    return false;
  }

  const YT_ADAPTERS = {
    v1_web: {
      meta: {
        id: 'v1_web',
        author: AUTHOR,
        description: 'DOM + avatares + primer vídeo en /videos + perfiles de velocidad + baja en interfaz'
      },

      getSubscriptionsFromDom() {
        const nodes = document.querySelectorAll('ytd-channel-renderer');
        const map = new Map();
        for (const el of nodes) {
          const nameEl = el.querySelector('#text.ytd-channel-name') || el.querySelector('a#channel-title, span#title');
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
                unsubError: null,
                error: null,
                errorKind: null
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

      findFirstDateInScope(scope) {
        const candidates = findVideoNodesOrdered(scope);
        for (const vid of candidates) {
          const publishedText = extractPublishedTextFromVideoNode(vid);
          if (publishedText) {
            return {
              publishedText,
              monthsAgo: parseRelativeMonths(publishedText),
              hasVideos: true
            };
          }
        }

        const directHit = findFirstRelativeMatchInNode(scope, 0, 24);
        if (directHit) {
          return {
            publishedText: directHit,
            monthsAgo: parseRelativeMonths(directHit),
            hasVideos: true
          };
        }

        return {
          publishedText: null,
          monthsAgo: null,
          hasVideos: candidates.length > 0
        };
      },

      findVideosTab(tabs) {
        if (!Array.isArray(tabs)) return null;
        return (
          tabs.find(t => {
            const title = normalizeText(t?.tabRenderer?.title || '');
            const url = t?.tabRenderer?.endpoint?.commandMetadata?.webCommandMetadata?.url || '';
            return title === 'videos' || title === 'vídeos' || /\/videos\/?$/.test(url);
          }) || null
        );
      },

      parseLatestVideo(data, rawHtml = '') {
        const browseRoot = data?.contents?.twoColumnBrowseResultsRenderer;
        const tabs = browseRoot?.tabs;
        if (!Array.isArray(tabs) && !browseRoot) {
          return { schemaOk: false, error: 'Fecha no disponible' };
        }

        const videosTab = this.findVideosTab(tabs);
        if (!videosTab) {
          return {
            schemaOk: true,
            hasVideos: false,
            noVideosConfirmed: false,
            publishedText: null,
            monthsAgo: null
          };
        }

        const videosScope = videosTab.tabRenderer?.content;
        let found = this.findFirstDateInScope(videosScope);

        if (!found.publishedText && rawHtml) {
          const htmlDate = extractPublishedTextFromHtml(rawHtml);
          if (htmlDate) {
            found = {
              publishedText: htmlDate,
              monthsAgo: parseRelativeMonths(htmlDate),
              hasVideos: true
            };
          }
        }

        if (found.publishedText) {
          return {
            schemaOk: true,
            hasVideos: true,
            noVideosConfirmed: false,
            publishedText: found.publishedText,
            monthsAgo: found.monthsAgo
          };
        }

        const emptyText = normalizeText(collectStrings(videosScope || {}, [], 0, 12).join(' '));
        const noVideosConfirmed = /este canal no tiene ningun video|this channel has no videos|no videos/.test(emptyText);

        return {
          schemaOk: true,
          hasVideos: found.hasVideos,
          noVideosConfirmed,
          publishedText: null,
          monthsAgo: null
        };
      },

      async checkChannelActivity(channel) {
        const liveAvatar = channel.avatar || findLiveAvatarForPath(channel.path);
        let workingPath = channel.path;
        const baseChannel = liveAvatar ? { ...channel, avatar: liveAvatar, url: location.origin + workingPath } : channel;

        let res;
        try {
          res = await fetch(`${workingPath}/videos`, { credentials: 'same-origin' });
        } catch {
          return {
            ...baseChannel,
            path: workingPath,
            url: location.origin + workingPath,
            scanned: true,
            error: 'Bloqueo temporal / Red',
            errorKind: 'rate_or_network'
          };
        }

        if (res.status === 404) {
          let baseRes;
          try {
            baseRes = await fetch(workingPath, { credentials: 'same-origin' });
          } catch {
            return {
              ...baseChannel,
              path: workingPath,
              url: location.origin + workingPath,
              scanned: true,
              error: 'Bloqueo temporal / Red',
              errorKind: 'rate_or_network'
            };
          }

          if (baseRes.ok) {
            const baseHtml = await baseRes.text();
            const resolvedFromHtml = extractPathFromHtml(baseHtml, workingPath);
            if (resolvedFromHtml !== workingPath) {
              workingPath = resolvedFromHtml;
              try {
                res = await fetch(`${workingPath}/videos`, { credentials: 'same-origin' });
              } catch {
                return {
                  ...baseChannel,
                  path: workingPath,
                  url: location.origin + workingPath,
                  scanned: true,
                  error: 'Bloqueo temporal / Red',
                  errorKind: 'rate_or_network'
                };
              }
            }

            if (!res.ok) {
              const baseData = this.extractYtInitialData(baseHtml);
              const tabs = baseData?.contents?.twoColumnBrowseResultsRenderer?.tabs;
              const videosTabObj = this.findVideosTab(tabs);
              const videosUrl = videosTabObj?.tabRenderer?.endpoint?.commandMetadata?.webCommandMetadata?.url;
              if (videosUrl) {
                const cleanVideosPath = sanitizePath(videosUrl.replace(/\/videos\/?$/, '')) || workingPath;
                workingPath = cleanVideosPath;
                try {
                  res = await fetch(`${workingPath}/videos`, { credentials: 'same-origin' });
                } catch {
                  return {
                    ...baseChannel,
                    path: workingPath,
                    url: location.origin + workingPath,
                    scanned: true,
                    error: 'Bloqueo temporal / Red',
                    errorKind: 'rate_or_network'
                  };
                }
              }
            }
          } else if (baseRes.status === 404) {
            return {
              ...baseChannel,
              path: workingPath,
              url: location.origin + workingPath,
              scanned: true,
              error: 'URL no encontrada (404)',
              errorKind: 'not_found_404'
            };
          }
        }

        if (!res.ok) {
          const kind = res.status === 404 ? 'not_found_404' : 'rate_or_network';
          return {
            ...baseChannel,
            path: workingPath,
            url: location.origin + workingPath,
            scanned: true,
            error: kind === 'not_found_404' ? 'URL no encontrada (404)' : 'Bloqueo temporal / Red',
            errorKind: kind
          };
        }

        const html = await res.text();
        if (html.includes('/sorry/index') || html.includes('google.com/sorry')) {
          return {
            ...baseChannel,
            path: workingPath,
            url: location.origin + workingPath,
            scanned: true,
            error: 'Bloqueo temporal / Red',
            errorKind: 'rate_or_network'
          };
        }

        const data = this.extractYtInitialData(html);
        const resolvedAvatar =
          baseChannel.avatar ||
          extractAvatarFromThumbnails(data?.metadata?.channelMetadataRenderer?.avatar?.thumbnails) ||
          null;

        if (!data) {
          const fallbackText = extractPublishedTextFromHtml(html);
          if (fallbackText) {
            return {
              ...baseChannel,
              avatar: resolvedAvatar,
              path: workingPath,
              url: location.origin + workingPath,
              scanned: true,
              hasVideos: true,
              noVideosConfirmed: false,
              publishedText: fallbackText,
              monthsAgo: parseRelativeMonths(fallbackText),
              error: null,
              errorKind: null
            };
          }
          return {
            ...baseChannel,
            avatar: resolvedAvatar,
            path: workingPath,
            url: location.origin + workingPath,
            scanned: true,
            error: 'Fecha no disponible',
            errorKind: 'missing_date'
          };
        }

        const canonicalUrl = data?.metadata?.channelMetadataRenderer?.vanityChannelUrl || data?.metadata?.channelMetadataRenderer?.channelUrl;
        const resolvedPath = sanitizePath(canonicalUrl) || extractPathFromHtml(html, workingPath);

        const parsed = this.parseLatestVideo(data, html);
        if (parsed.schemaOk === false) {
          return {
            ...baseChannel,
            avatar: resolvedAvatar,
            path: resolvedPath,
            url: location.origin + resolvedPath,
            scanned: true,
            error: 'Fecha no disponible',
            errorKind: 'missing_date'
          };
        }

        return {
          ...baseChannel,
          avatar: resolvedAvatar,
          path: resolvedPath,
          url: location.origin + resolvedPath,
          scanned: true,
          hasVideos: parsed.hasVideos,
          noVideosConfirmed: parsed.noVideosConfirmed,
          publishedText: parsed.publishedText,
          monthsAgo: parsed.monthsAgo,
          error: null,
          errorKind: null
        };
      },

      async unsubscribeChannel(channel) {
        const domConfirmed = await tryDomUnsubscribe(channel);
        if (domConfirmed) {
          return true;
        }
        throw new Error('No se pudo confirmar la baja');
      }
    }
  };

  let activeKey = CONFIG.activeAdapter;
  const getAdapter = () => {
    const ad = YT_ADAPTERS[activeKey];
    if (!ad) throw new Error(`Adaptador no disponible: ${activeKey}`);
    return ad;
  };

  function recomputeInactive() {
    const limitMonths = getThresholdMonths();
    for (const ch of state.channels) {
      const confirmedOld = typeof ch.monthsAgo === 'number' && ch.monthsAgo >= limitMonths;
      const confirmedEmpty = Boolean(ch.noVideosConfirmed);
      ch.inactive = Boolean(ch.scanned) && !ch.unsubscribed && !ch.error && (confirmedEmpty || confirmedOld);
    }
    const validIds = new Set(
      state.channels
        .filter(c => c.inactive || isNotFound404Channel(c) || (state.includeNoVideos && isMissingDateNoVideosChannel(c)))
        .map(c => c.id)
    );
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
      state.statusText = `Mostrando canales sin actividad en ${formatPeriodLabel()}: ${inactiveList.length} encontrados.`;
    }
    render();
  }

  async function scanChannels() {
    if (state.scanning || state.unfollowing) return;
    const ad = getAdapter();
    const list = ad.getSubscriptionsFromDom();
    if (!list.length) {
      state.alertWarning = 'No se encontraron canales en pantalla. Abre https://www.youtube.com/feed/channels y desplázate hacia abajo para cargar tus suscripciones.';
      state.statusText = 'Sin canales cargados en esta vista.';
      render();
      return;
    }

    const profile = getActiveSpeedProfile();
    state.alertWarning = null;
    state.scanning = true;
    state.stopRequested = false;
    state.channels = list;
    state.selected.clear();
    state.progress = { current: 0, total: list.length };
    state.statusText = `Revisando ${list.length} canales (${profile.label})...`;
    render();

    const concurrency = Math.max(1, Math.min(3, Number(profile.concurrency) || 2));
    const delayMs = Math.max(120, Number(profile.delayMs) || 240);
    let completedCount = 0;
    let consecutiveRateErrors = 0;

    for (let start = 0; start < list.length; start += concurrency) {
      if (state.stopRequested) {
        state.statusText = `Revisión detenida (${completedCount} de ${list.length} canales).`;
        break;
      }

      const end = Math.min(list.length, start + concurrency);
      const batchIndices = [];
      for (let idx = start; idx < end; idx++) batchIndices.push(idx);

      let batchRateErrors = 0;

      await Promise.all(
        batchIndices.map(async idx => {
          if (state.stopRequested) return;
          try {
            list[idx] = await ad.checkChannelActivity(list[idx]);
            if (list[idx].errorKind === 'rate_or_network') {
              batchRateErrors++;
            }
          } catch {
            list[idx].scanned = true;
            list[idx].error = 'Bloqueo temporal / Red';
            list[idx].errorKind = 'rate_or_network';
            batchRateErrors++;
          }
          completedCount++;
        })
      );

      consecutiveRateErrors = batchRateErrors > 0 ? consecutiveRateErrors + batchRateErrors : 0;

      state.progress.current = completedCount;
      state.statusText = `Revisando canales (${completedCount} de ${list.length}) · ${profile.label}`;
      render();

      if (end < list.length && !state.stopRequested) {
        if (consecutiveRateErrors >= 3) {
          consecutiveRateErrors = 0;
          state.statusText = `Pausa preventiva (${CONFIG.sorryCooldownMs / 1000}s) tras detectar cortes por ritmo...`;
          render();
          await sleep(CONFIG.sorryCooldownMs);
        } else {
          await sleep(delayMs);
        }
      }
    }

    recomputeInactive();
    const inactiveList = state.channels.filter(c => c.inactive);
    state.selected = new Set(inactiveList.map(c => c.id));
    state.scanning = false;
    if (!state.stopRequested) {
      const notFoundCount = state.channels.filter(isNotFound404Channel).length;
      const missingDateCount = state.includeNoVideos ? state.channels.filter(isMissingDateNoVideosChannel).length : 0;
      const parts = [`${inactiveList.length} inactivos en ${formatPeriodLabel()}`];
      if (notFoundCount) parts.push(`${notFoundCount} URL 404`);
      if (missingDateCount) parts.push(`${missingDateCount} canales sin vídeos`);
      state.statusText = `Revisión finalizada: ${parts.join(' · ')}.`;
    }
    render();
  }

  async function unsubscribeSelected() {
    if (state.scanning || state.unfollowing) return;
    const targets = state.channels.filter(c => state.selected.has(c.id) && !c.unsubscribed);
    if (!targets.length) {
      state.alertWarning = 'Marca al menos un canal de la lista antes de dar de baja.';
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
        state.statusText = `Proceso detenido. Bajas realizadas: ${okCount} de ${targets.length}.`;
        break;
      }
      const ch = targets[i];
      ch.unsubError = null;
      state.statusText = `Dejando de seguir a "${ch.name}" (${i + 1} de ${targets.length})...`;
      render();

      try {
        const confirmed = await ad.unsubscribeChannel(ch);
        if (!confirmed) {
          throw new Error('No se pudo confirmar la baja');
        }
        ch.unsubscribed = true;
        ch.inactive = false;
        ch.unsubError = null;
        state.selected.delete(ch.id);
        okCount++;
      } catch (err) {
        ch.unsubscribed = false;
        ch.unsubError = err?.message || 'No se pudo confirmar la baja';
      }

      state.progress.current = i + 1;
      render();

      if (i < targets.length - 1 && !state.stopRequested) {
        await sleep(CONFIG.unfollowDelayMs);
        if ((i + 1) % CONFIG.pauseEvery === 0) {
          state.statusText = `Pausa breve (${CONFIG.pauseDurationMs / 1000}s) para mantener un ritmo seguro...`;
          render();
          await sleep(CONFIG.pauseDurationMs);
        }
      }
    }

    state.unfollowing = false;
    if (!state.stopRequested && !state.alertWarning) {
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
    .speed-notice{padding:8px 20px;border-bottom:1px solid #1d2331;background:#0d121b;font-size:12px;color:#cbd5e1;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
    .speed-notice strong{color:#fde68a}
    .subbar{display:flex;flex-wrap:wrap;gap:9px;align-items:center;justify-content:space-between;padding:9px 20px;border-bottom:1px solid #1d2331;background:#0f131c}
    .search-box{display:inline-flex;align-items:center;gap:7px;flex:1;min-width:210px;max-width:360px;background:#0b0e14;border:1px solid #283042;padding:5px 10px;border-radius:10px}
    .search-box input{flex:1;min-width:0;border:none;background:transparent;color:#f8fafc;font-size:13px;outline:none}
    .search-box input::placeholder{color:#64748b}
    .clear-q{padding:2px 6px;border-radius:6px;font-size:11px;background:#181e2b;border:1px solid #2d364b;color:#cbd5e1}
    label.inline{display:inline-flex;align-items:center;gap:7px;font-size:13px;color:#e2e8f0;background:#0b0e14;border:1px solid #283042;padding:5px 10px;border-radius:10px}
    label.check-pill{display:inline-flex;align-items:center;gap:7px;font-size:12.5px;color:#fde68a;background:#17150e;border:1px solid rgba(251,191,36,.32);padding:5px 10px;border-radius:10px;cursor:pointer;user-select:none}
    label.check-pill input[type="checkbox"]{width:15px;height:15px;accent-color:#f59e0b;cursor:pointer;margin:0}
    input[type="number"],select{padding:3px 7px;border-radius:7px;border:1px solid #354058;background:#151a26;color:#fff;font-weight:700}
    input[type="number"]{width:58px;text-align:center}
    select{cursor:pointer}
    button{cursor:pointer;border:1px solid #2d364b;background:#1a202e;color:#f8fafc;padding:7px 12px;border-radius:10px;font-weight:600;font-size:13px;transition:background .15s,border-color .15s,transform .08s}
    button.mini-btn{padding:4px 9px;font-size:11.5px;border-radius:8px}
    button:hover:not(:disabled){background:#242c3f;border-color:#3c4763}
    button:active:not(:disabled){transform:translateY(1px)}
    button:disabled{opacity:.42;cursor:not-allowed}
    button.primary{background:#ff2a4b;border-color:#ff2a4b;color:#fff}
    button.primary:hover:not(:disabled){background:#ff425f;border-color:#ff425f}
    button.danger{background:#dc2626;border-color:#dc2626;color:#fff}
    button.danger:hover:not(:disabled){background:#ef4444;border-color:#ef4444}
    button.ghost{background:transparent}
    .jump-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:8px 20px;background:#0b0f17;border-bottom:1px solid #1d2331}
    .jump-group{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    .jump-btn.red{background:rgba(248,113,133,.12);border-color:rgba(248,113,133,.38);color:#fecaca}
    .jump-btn.red:hover:not(:disabled){background:rgba(248,113,133,.22)}
    .jump-btn.yellow{background:rgba(251,191,36,.12);border-color:rgba(251,191,36,.38);color:#fde68a}
    .jump-btn.yellow:hover:not(:disabled){background:rgba(251,191,36,.22)}
    .jump-btn.inactive{background:rgba(148,163,184,.12);border-color:rgba(148,163,184,.34);color:#f1f5f9}
    .jump-btn.inactive:hover:not(:disabled){background:rgba(148,163,184,.22)}
    .alert-banner{margin:12px 20px 0;padding:11px 14px;border-radius:12px;background:rgba(245,158,11,.14);border:1px solid rgba(251,191,36,.48);color:#fde68a;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;font-weight:600;font-size:13px;box-shadow:0 8px 24px rgba(0,0,0,.32)}
    .alert-banner[hidden]{display:none}
    .alert-left{display:flex;align-items:center;gap:9px;min-width:0;flex:1}
    .alert-icon{width:22px;height:22px;border-radius:50%;background:rgba(251,191,36,.22);border:1px solid rgba(251,191,36,.6);color:#fcd34d;display:grid;place-items:center;font-weight:800;font-size:12px;flex-shrink:0}
    .status-box{padding:10px 20px;background:#0e121a;border-bottom:1px solid #1e2433;display:flex;flex-direction:column;gap:8px}
    .status-top{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:13px;color:#cbd5e1}
    .status-left{display:flex;align-items:center;gap:10px;min-width:0}
    .spinner{width:17px;height:17px;border-radius:50%;border:2.3px solid rgba(255,77,106,.22);border-top-color:#ff4d6a;animation:pulsoSpin .75s linear infinite;flex-shrink:0}
    @keyframes pulsoSpin{to{transform:rotate(360deg)}}
    .prog-track{height:6px;width:100%;background:#19202e;border-radius:999px;overflow:hidden}
    .prog-fill{height:100%;width:0%;background:linear-gradient(90deg,#ff2a4b,#ff7a59);border-radius:999px;transition:width .2s ease}
    .list{padding:14px 20px;overflow:auto;display:flex;flex-direction:column;gap:16px;flex:1;scroll-behavior:smooth}
    .section-block{display:flex;flex-direction:column;gap:10px;scroll-margin-top:8px}
    .section-toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
    .review-box{padding:12px 14px;border-radius:14px;background:rgba(248,113,133,.08);border:1px solid rgba(248,113,133,.34);display:flex;flex-direction:column;gap:6px}
    .review-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:13px;font-weight:700;color:#fecaca}
    .review-head-left{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    .review-note{font-size:12px;color:#e2e8f0;line-height:1.45}
    .yellow-review-box{padding:12px 14px;border-radius:14px;background:rgba(251,191,36,.08);border:1px solid rgba(251,191,36,.34);display:flex;flex-direction:column;gap:6px}
    .yellow-review-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:13px;font-weight:700;color:#fde68a}
    .yellow-review-note{font-size:12px;color:#e2e8f0;line-height:1.45}
    .section-label{font-size:12px;font-weight:700;color:#e2e8f0;text-transform:uppercase;letter-spacing:.04em}
    .grid-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(265px,1fr));gap:10px;align-content:start}
    .card{display:flex;flex-direction:column;justify-content:space-between;gap:10px;padding:11px 12px;border:1px solid #212838;border-radius:13px;background:#131822;min-width:0}
    .card:hover{border-color:#323c54}
    .card.not-found-card{border-color:rgba(248,113,133,.36);background:#181318}
    .card.missing-date-card{border-color:rgba(251,191,36,.28);background:#171612}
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
    .tag.err{background:#291619;color:#fca5a5;border-color:rgba(248,113,133,.42)}
    .tag.warn{background:#231f14;color:#fcd34d;border-color:rgba(251,191,36,.38)}
    .meta{font-size:11.5px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:155px}
    .card a{color:#93c5fd;text-decoration:none;font-size:11.5px;font-weight:600;padding:4px 8px;border-radius:8px;border:1px solid #263046;background:#171d2a;flex-shrink:0}
    .card a:hover{background:#20283b;text-decoration:none}
    .empty{text-align:center;color:#94a3b8;padding:42px 18px;border:1px dashed #242b3c;border-radius:15px;background:#121620}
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

  function createChannelCard(ch, busy) {
    const is404 = isNotFound404Channel(ch);
    const isMissingDate = isMissingDateNoVideosChannel(ch);
    const card = document.createElement('div');
    card.className =
      'card' +
      (ch.unsubscribed ? ' done' : '') +
      (is404 && !ch.unsubscribed ? ' not-found-card' : '') +
      (isMissingDate && !ch.unsubscribed ? ' missing-date-card' : '');

    const cardTop = document.createElement('div');
    cardTop.className = 'card-top';

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = state.selected.has(ch.id);
    cb.disabled = !canSelectChannel(ch, busy);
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
    } else if (ch.publishedText && typeof ch.monthsAgo === 'number') {
      tag.className = 'tag';
      const formattedTime = formatMonthsAndYears(ch.monthsAgo);
      tag.textContent = formattedTime;
      tag.title = formattedTime;
    } else if (ch.noVideosConfirmed) {
      tag.className = 'tag warn';
      tag.textContent = 'Sin vídeos';
    } else if (!ch.scanned) {
      tag.className = 'tag warn';
      tag.textContent = 'Pendiente';
    } else if (is404) {
      tag.className = 'tag err';
      tag.textContent = 'URL 404';
    } else {
      tag.className = 'tag warn';
      tag.textContent = 'Sin vídeos';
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
    return card;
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

  function scrollToSection(sectionId) {
    const target = shadow.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function render() {
    const busy = state.scanning || state.unfollowing;
    const hasCompletedScan = state.channels.some(c => c.scanned) && !state.scanning;
    const normQuery = normalizeText(state.searchQuery);
    const activeSpeed = getActiveSpeedProfile();

    const baseChannels = state.channels.filter(isChannelVisibleInResults);

    const filteredChannels = normQuery
      ? baseChannels.filter(c =>
        normalizeText(c.name).includes(normQuery) ||
        normalizeText(c.path).includes(normQuery)
      )
      : baseChannels;

    const notFoundChannels = sortChannelsList(
      filteredChannels.filter(c => !c.unsubscribed && isNotFound404Channel(c))
    );
    const yellowReviewChannels = state.includeNoVideos
      ? sortChannelsList(filteredChannels.filter(c => !c.unsubscribed && isMissingDateNoVideosChannel(c)))
      : [];
    const inactiveChannels = sortChannelsList(
      filteredChannels.filter(
        c =>
          !(!c.unsubscribed && isNotFound404Channel(c)) &&
          !(!c.unsubscribed && isMissingDateNoVideosChannel(c))
      )
    );

    const shownChannels = [...notFoundChannels, ...yellowReviewChannels, ...inactiveChannels];

    const selectableIds = shownChannels.filter(c => canSelectChannel(c, busy)).map(c => c.id);
    const allChecked = selectableIds.length > 0 && selectableIds.every(id => state.selected.has(id));

    const notFoundSelectableIds = notFoundChannels.filter(c => canSelectChannel(c, busy)).map(c => c.id);
    const allNotFoundChecked = notFoundSelectableIds.length > 0 && notFoundSelectableIds.every(id => state.selected.has(id));

    const yellowSelectableIds = yellowReviewChannels.filter(c => canSelectChannel(c, busy)).map(c => c.id);
    const allYellowChecked = yellowSelectableIds.length > 0 && yellowSelectableIds.every(id => state.selected.has(id));

    const inactiveSelectableIds = inactiveChannels.filter(c => canSelectChannel(c, busy)).map(c => c.id);
    const allInactiveChecked = inactiveSelectableIds.length > 0 && inactiveSelectableIds.every(id => state.selected.has(id));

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

    const speedLabel = document.createElement('label');
    speedLabel.className = 'inline';
    speedLabel.textContent = 'Velocidad:';

    const speedSelect = document.createElement('select');
    speedSelect.disabled = busy;
    for (const key of ['slow', 'fast', 'very_fast']) {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = SPEED_PROFILES[key].label;
      speedSelect.append(opt);
    }
    speedSelect.value = activeSpeed.key;
    speedSelect.onchange = () => {
      state.speedProfile = speedSelect.value in SPEED_PROFILES ? speedSelect.value : CONFIG.defaultSpeed;
      render();
    };
    speedLabel.append(speedSelect);

    const noVidLabel = document.createElement('label');
    noVidLabel.className = 'check-pill';
    noVidLabel.title = 'Incluye en los resultados los canales sin vídeos públicos o sin fecha visible';

    const noVidCb = document.createElement('input');
    noVidCb.type = 'checkbox';
    noVidCb.checked = Boolean(state.includeNoVideos);
    noVidCb.disabled = busy;
    noVidCb.onchange = () => {
      state.includeNoVideos = noVidCb.checked;
      if (!state.includeNoVideos) {
        const hiddenIds = state.channels.filter(isMissingDateNoVideosChannel).map(c => c.id);
        for (const id of hiddenIds) state.selected.delete(id);
      }
      render();
    };

    const noVidText = document.createElement('span');
    noVidText.textContent = 'Mostrar canales sin vídeos';
    noVidLabel.append(noVidCb, noVidText);

    const scanBtn = document.createElement('button');
    scanBtn.className = 'primary';
    scanBtn.textContent = state.scanning ? 'Revisando...' : 'Analizar canales';
    scanBtn.disabled = busy;
    scanBtn.onclick = () => scanChannels();

    const selectAllBtn = document.createElement('button');
    selectAllBtn.textContent = allChecked ? 'Desmarcar visibles' : 'Marcar visibles';
    selectAllBtn.disabled = busy || !selectableIds.length;
    selectAllBtn.onclick = () => toggleIdsSelection(selectableIds);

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

    controls.append(pLabel, speedLabel, noVidLabel, scanBtn, selectAllBtn, unsubBtn, stopBtn);

    const speedNotice = document.createElement('div');
    speedNotice.className = 'speed-notice';
    const speedNoticeText = document.createElement('span');
    const speedBold = document.createElement('strong');
    speedBold.textContent = `${activeSpeed.label}: `;
    speedNoticeText.append(speedBold, document.createTextNode(activeSpeed.riskText));
    speedNotice.append(speedNoticeText);

    const subbar = document.createElement('div');
    subbar.className = 'subbar';

    const searchBox = document.createElement('div');
    searchBox.className = 'search-box';

    const searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.placeholder = 'Buscar canal para revisar o conservar...';
    searchInput.value = state.searchQuery;
    searchInput.oninput = () => {
      state.searchQuery = searchInput.value;
      render();
    };

    searchBox.append(searchInput);

    if (state.searchQuery) {
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'clear-q';
      clearBtn.textContent = 'Limpiar';
      clearBtn.onclick = () => {
        state.searchQuery = '';
        render();
      };
      searchBox.append(clearBtn);
    }

    const sortLabel = document.createElement('label');
    sortLabel.className = 'inline';
    sortLabel.textContent = 'Ordenar por:';

    const sortSelect = document.createElement('select');
    const sortOptions = [
      ['inactivity_desc', 'Más inactivos primero'],
      ['inactivity_asc', 'Menos inactivos primero'],
      ['alpha_asc', 'Alfabético (A → Z)'],
      ['alpha_desc', 'Alfabético (Z → A)']
    ];
    for (const [val, text] of sortOptions) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = text;
      sortSelect.append(opt);
    }
    sortSelect.value = state.sortBy;
    sortSelect.onchange = () => {
      state.sortBy = sortSelect.value;
      render();
    };

    sortLabel.append(sortSelect);
    subbar.append(searchBox, sortLabel);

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
    stText.textContent = normQuery
      ? `${state.statusText} · Filtro: "${state.searchQuery.trim()}" (${shownChannels.length} mostrados)`
      : state.statusText;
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

    const jumpBar = document.createElement('div');
    jumpBar.className = 'jump-bar';

    const jumpGroup = document.createElement('div');
    jumpGroup.className = 'jump-group';

    const jumpRedBtn = document.createElement('button');
    jumpRedBtn.type = 'button';
    jumpRedBtn.className = 'mini-btn jump-btn red';
    jumpRedBtn.textContent = `URL no encontradas (${notFoundChannels.length})`;
    jumpRedBtn.disabled = !notFoundChannels.length;
    jumpRedBtn.onclick = () => scrollToSection('pulso-sec-red');

    const jumpYellowBtn = document.createElement('button');
    jumpYellowBtn.type = 'button';
    jumpYellowBtn.className = 'mini-btn jump-btn yellow';
    jumpYellowBtn.textContent = `Canales sin vídeos (${yellowReviewChannels.length})`;
    jumpYellowBtn.disabled = !yellowReviewChannels.length;
    jumpYellowBtn.onclick = () => scrollToSection('pulso-sec-yellow');

    const jumpInactiveBtn = document.createElement('button');
    jumpInactiveBtn.type = 'button';
    jumpInactiveBtn.className = 'mini-btn jump-btn inactive';
    jumpInactiveBtn.textContent = `Inactivos (${inactiveChannels.length})`;
    jumpInactiveBtn.disabled = !inactiveChannels.length;
    jumpInactiveBtn.onclick = () => scrollToSection('pulso-sec-inactive');

    jumpGroup.append(jumpRedBtn, jumpYellowBtn, jumpInactiveBtn);
    jumpBar.append(jumpGroup);

    const list = document.createElement('div');
    list.className = 'list';

    if (!shownChannels.length) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      const emptyTitle = document.createElement('strong');
      if (normQuery && baseChannels.length) {
        emptyTitle.textContent = 'Ningún canal coincide con la búsqueda';
      } else {
        emptyTitle.textContent = hasCompletedScan
          ? 'No se encontraron canales inactivos'
          : 'Panel de revisión listo';
      }
      const emptyDesc = document.createElement('span');
      if (normQuery && baseChannels.length) {
        emptyDesc.textContent = `Prueba con otro nombre o pulsa "Limpiar" para ver los ${baseChannels.length} canales disponibles.`;
      } else {
        emptyDesc.textContent = hasCompletedScan
          ? `Todos los canales revisados (${state.channels.length}) tienen actividad reciente dentro de ${formatPeriodLabel()}.`
          : 'Abre https://www.youtube.com/feed/channels, desplázate para cargar tu lista si es larga y pulsa "Analizar canales".';
      }
      empty.append(emptyTitle, emptyDesc);
      list.append(empty);
    } else {
      if (notFoundChannels.length) {
        const notFoundBlock = document.createElement('div');
        notFoundBlock.id = 'pulso-sec-red';
        notFoundBlock.className = 'section-block';

        const reviewBox = document.createElement('div');
        reviewBox.className = 'review-box';

        const reviewHead = document.createElement('div');
        reviewHead.className = 'review-head';

        const reviewHeadLeft = document.createElement('div');
        reviewHeadLeft.className = 'review-head-left';

        const reviewTitle = document.createElement('span');
        reviewTitle.textContent = `URL no encontrada (404) (${notFoundChannels.length})`;
        const reviewBadge = document.createElement('span');
        reviewBadge.className = 'tag err';
        reviewBadge.textContent = 'URL 404';
        reviewHeadLeft.append(reviewTitle, reviewBadge);

        const reviewToggleBtn = document.createElement('button');
        reviewToggleBtn.type = 'button';
        reviewToggleBtn.className = 'mini-btn';
        reviewToggleBtn.textContent = allNotFoundChecked ? 'Desmarcar 404' : 'Marcar 404';
        reviewToggleBtn.disabled = busy || !notFoundSelectableIds.length;
        reviewToggleBtn.onclick = () => toggleIdsSelection(notFoundSelectableIds);

        reviewHead.append(reviewHeadLeft, reviewToggleBtn);

        const reviewNote = document.createElement('div');
        reviewNote.className = 'review-note';
        reviewNote.textContent = 'En rojo se muestran únicamente los canales con URL 404 (enlace antiguo o no encontrado). Puedes darlos de baja igual si quieres.';

        reviewBox.append(reviewHead, reviewNote);

        const reviewGrid = document.createElement('div');
        reviewGrid.className = 'grid-cards';
        for (const ch of notFoundChannels) {
          reviewGrid.append(createChannelCard(ch, busy));
        }

        notFoundBlock.append(reviewBox, reviewGrid);
        list.append(notFoundBlock);
      }

      if (yellowReviewChannels.length) {
        const yellowBlock = document.createElement('div');
        yellowBlock.id = 'pulso-sec-yellow';
        yellowBlock.className = 'section-block';

        const yellowBox = document.createElement('div');
        yellowBox.className = 'yellow-review-box';

        const yellowHead = document.createElement('div');
        yellowHead.className = 'yellow-review-head';

        const yellowHeadLeft = document.createElement('div');
        yellowHeadLeft.className = 'review-head-left';

        const yellowTitle = document.createElement('span');
        yellowTitle.textContent = `Canales sin vídeos (${yellowReviewChannels.length})`;
        const yellowBadge = document.createElement('span');
        yellowBadge.className = 'tag warn';
        yellowBadge.textContent = 'Sin vídeos';
        yellowHeadLeft.append(yellowTitle, yellowBadge);

        const yellowToggleBtn = document.createElement('button');
        yellowToggleBtn.type = 'button';
        yellowToggleBtn.className = 'mini-btn';
        yellowToggleBtn.textContent = allYellowChecked ? 'Desmarcar sin vídeos' : 'Marcar sin vídeos';
        yellowToggleBtn.disabled = busy || !yellowSelectableIds.length;
        yellowToggleBtn.onclick = () => toggleIdsSelection(yellowSelectableIds);

        yellowHead.append(yellowHeadLeft, yellowToggleBtn);

        const yellowNote = document.createElement('div');
        yellowNote.className = 'yellow-review-note';
        yellowNote.textContent = 'Aquí aparecen los canales sin vídeos públicos, sin fecha visible o con corte temporal de red/ritmo. Puedes revisarlos o darlos de baja si quieres.';

        yellowBox.append(yellowHead, yellowNote);

        const yellowGrid = document.createElement('div');
        yellowGrid.className = 'grid-cards';
        for (const ch of yellowReviewChannels) {
          yellowGrid.append(createChannelCard(ch, busy));
        }

        yellowBlock.append(yellowBox, yellowGrid);
        list.append(yellowBlock);
      }

      if (inactiveChannels.length) {
        const inactiveBlock = document.createElement('div');
        inactiveBlock.id = 'pulso-sec-inactive';
        inactiveBlock.className = 'section-block';

        const inactiveToolbar = document.createElement('div');
        inactiveToolbar.className = 'section-toolbar';

        const inactiveLabel = document.createElement('div');
        inactiveLabel.className = 'section-label';
        inactiveLabel.textContent = `Canales inactivos (${inactiveChannels.length})`;

        const inactiveToggleBtn = document.createElement('button');
        inactiveToggleBtn.type = 'button';
        inactiveToggleBtn.className = 'mini-btn';
        inactiveToggleBtn.textContent = allInactiveChecked ? 'Desmarcar inactivos' : 'Marcar inactivos';
        inactiveToggleBtn.disabled = busy || !inactiveSelectableIds.length;
        inactiveToggleBtn.onclick = () => toggleIdsSelection(inactiveSelectableIds);

        inactiveToolbar.append(inactiveLabel, inactiveToggleBtn);

        const inactiveGrid = document.createElement('div');
        inactiveGrid.className = 'grid-cards';
        for (const ch of inactiveChannels) {
          inactiveGrid.append(createChannelCard(ch, busy));
        }

        inactiveBlock.append(inactiveToolbar, inactiveGrid);
        list.append(inactiveBlock);
      }
    }

    const foot = document.createElement('div');
    foot.className = 'foot';
    const footLeft = document.createElement('span');
    footLeft.textContent = `Creado por ${AUTHOR}`;
    const footRight = document.createElement('span');
    footRight.textContent = `${APP} · Suscripciones inactivas`;
    foot.append(footLeft, footRight);

    panel.append(head, controls, speedNotice, subbar, alertBanner, statusBox, jumpBar, list, foot);

    if (normQuery && shadow.activeElement !== searchInput) {
      const activeTag = shadow.activeElement?.tagName;
      if (activeTag !== 'SELECT' && activeTag !== 'INPUT' && activeTag !== 'BUTTON') {
        searchInput.focus({ preventScroll: true });
        const len = searchInput.value.length;
        try { searchInput.setSelectionRange(len, len); } catch { }
      }
    }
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
})();