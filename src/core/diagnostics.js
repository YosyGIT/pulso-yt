// Creado por YosyGIT — Diagnóstico de adaptadores y entorno de YouTube

export async function runDiagnostics({ app, author, version, adapterKey, adapter }) {
    const subs = adapter.getSubscriptionsFromDom();
    const cfg = adapter.getInnertubeConfig();

    const report = {
        app,
        author,
        version,
        adapter: adapterKey,
        path: window.location.pathname,
        domChannels: subs.length,
        hasInnertubeKey: Boolean(cfg.apiKey),
        hasInnertubeContext: Boolean(cfg.context),
        sample: null
    };

    if (subs[0]) {
        report.sample = await adapter.checkChannelActivity(subs[0]);
    }

    console.log(`[${app} · Diagnóstico]`, report);
    return report;
}