// Creado por YosyGIT — Utilidades puras de saneamiento y formato

export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export function sanitizePath(href, origin = window.location.origin) {
    if (typeof href !== 'string') return null;
    try {
        const url = new URL(href, origin);
        if (url.origin !== origin) return null;
        if (/^\/(@[a-zA-Z0-9._-]+|channel\/[a-zA-Z0-9_-]+|c\/[a-zA-Z0-9._-]+|user\/[a-zA-Z0-9._-]+)$/.test(url.pathname)) {
            return url.pathname;
        }
    } catch {
        return null;
    }
    return null;
}

export function parseRelativeMonths(text) {
    if (!text || typeof text !== 'string') return null;
    const clean = text.toLowerCase().trim();
    const num = clean.match(/(\d+)/);
    const n = num ? Number(num[1]) : 1;

    if (/año|year/.test(clean)) return n * 12;
    if (/mes|month/.test(clean)) return n;
    if (/semana|week/.test(clean)) return Math.floor(n / 4);
    if (/día|dia|day|hora|hour|minuto|minute|segundo|second/.test(clean)) return 0;
    return null;
}

export function formatActivityLabel(item) {
    if (item.error) return `Error: ${item.error}`;
    if (!item.hasVideos) return 'Sin vídeos publicados';
    return item.publishedText ? `Último vídeo: ${item.publishedText}` : 'Fecha no detectada';
}