// Creado por YosyGIT — Adaptador v1_web para YouTube Web

import { parseRelativeMonths, sanitizePath } from '../utils/sanitize.js';

export function createV1WebAdapter(author = 'YosyGIT') {
    return {
        meta: {
            id: 'v1_web',
            author,
            description: 'DOM /feed/channels + ytInitialData en /videos + subscription/unsubscribe'
        },

        getSubscriptionsFromDom() {
            const nodes = document.querySelectorAll('ytd-channel-renderer');
            const map = new Map();

            for (const el of nodes) {
                const link = el.querySelector('a#main-link');
                const nameEl = el.querySelector('#text.ytd-channel-name');
                const path = sanitizePath(link?.getAttribute('href'), location.origin);
                const name = nameEl?.textContent?.trim() || '';

                if (path && name && !map.has(path)) {
                    map.set(path, {
                        id: path,
                        name,
                        path,
                        url: location.origin + path,
                        hasVideos: false,
                        publishedText: null,
                        monthsAgo: Infinity,
                        inactive: false,
                        unsubscribed: false,
                        error: null
                    });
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
            );
            const items = videosTab?.tabRenderer?.content?.richGridRenderer?.contents;
            if (!Array.isArray(items)) {
                return { schemaOk: true, hasVideos: false, publishedText: null, monthsAgo: Infinity };
            }

            for (const entry of items) {
                const vid = entry?.richItemRenderer?.content?.videoRenderer;
                if (vid) {
                    const publishedText =
                        vid.publishedTimeText?.simpleText ||
                        vid.publishedTimeText?.runs?.map(r => r.text).join('') ||
                        null;

                    return {
                        schemaOk: true,
                        hasVideos: true,
                        publishedText,
                        monthsAgo: parseRelativeMonths(publishedText)
                    };
                }
            }

            return { schemaOk: true, hasVideos: false, publishedText: null, monthsAgo: Infinity };
        },

        async checkChannelActivity(channel) {
            const res = await fetch(`${channel.path}/videos`, { credentials: 'same-origin' });
            if (!res.ok) {
                return { ...channel, error: `HTTP ${res.status}` };
            }

            const html = await res.text();
            const data = this.extractYtInitialData(html);
            if (!data) {
                return { ...channel, error: 'No se pudo leer ytInitialData' };
            }

            const parsed = this.parseLatestVideo(data);
            if (parsed.schemaOk === false) {
                return { ...channel, error: parsed.error };
            }

            return {
                ...channel,
                hasVideos: parsed.hasVideos,
                publishedText: parsed.publishedText,
                monthsAgo: parsed.monthsAgo,
                error: null
            };
        },

        getInnertubeConfig() {
            const ytcfg = window.ytcfg;
            const rawKey = ytcfg?.get?.('INNERTUBE_API_KEY');
            const context = ytcfg?.get?.('INNERTUBE_CONTEXT');

            return {
                apiKey: typeof rawKey === 'string' ? rawKey : null,
                context: context && typeof context === 'object' ? context : null
            };
        },

        async resolveChannelId(channel) {
            if (channel.path.startsWith('/channel/')) {
                return channel.path.split('/')[2];
            }

            const res = await fetch(channel.path, { credentials: 'same-origin' });
            if (!res.ok) {
                throw new Error(`No se pudo abrir ${channel.path} (HTTP ${res.status})`);
            }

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

            if (!channelId) {
                throw new Error('No se pudo localizar el ID del canal (UC...)');
            }
            if (!apiKey || !context) {
                throw new Error('Faltan datos de sesión de YouTube (INNERTUBE_API_KEY/CONTEXT)');
            }

            const endpoint = `/youtubei/v1/subscription/unsubscribe?key=${encodeURIComponent(apiKey)}&prettyPrint=false`;
            const res = await fetch(endpoint, {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    context,
                    channelIds: [channelId]
                })
            });

            if (!res.ok) {
                throw new Error(`Fallo al dar de baja (HTTP ${res.status})`);
            }

            const json = await res.json().catch(() => null);
            if (!json) {
                throw new Error('Respuesta no válida al dar de baja');
            }
            return true;
        }
    };
}