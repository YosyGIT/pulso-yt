// Creado por YosyGIT — Punto de entrada de Pulso
import { createV1WebAdapter } from './adapters/v1_web.js';
import { runDiagnostics } from './core/diagnostics.js';
import { createRunner } from './core/runner.js';
import { createModal } from './ui/modal.js';

const APP = 'Pulso';
const AUTHOR = 'YosyGIT';
const VERSION = '1.0.0';

const CONFIG = {
    activeAdapter: 'v1_web',
    defaultMonths: 12,
    scanDelayMs: 550,
    unfollowDelayMs: 1800,
    pauseEvery: 10,
    pauseDurationMs: 8000
};

if (window.__PULSO__) {
    window.__PULSO__.show();
} else if (location.hostname !== 'www.youtube.com') {
    alert('Abre https://www.youtube.com/feed/channels con tu sesión iniciada y pega el script allí.');
} else {
    const state = {
        months: CONFIG.defaultMonths,
        scanning: false,
        unfollowing: false,
        stopRequested: false,
        channels: [],
        selected: new Set(),
        statusText: 'Listo. Elige los meses sin actividad y pulsa "Analizar canales".',
        progress: { current: 0, total: 0 }
    };

    const adapters = {
        v1_web: createV1WebAdapter(AUTHOR)
    };
    let activeKey = CONFIG.activeAdapter;

    const getAdapter = () => {
        const ad = adapters[activeKey];
        if (!ad) throw new Error(`Adaptador no registrado: ${activeKey}`);
        return ad;
    };

    let modal = null;
    const runner = createRunner({
        state,
        config: CONFIG,
        getAdapter,
        onUpdate: () => modal?.render()
    });

    modal = createModal({
        app: APP,
        author: AUTHOR,
        version: VERSION,
        config: CONFIG,
        state,
        actions: runner
    });

    window.__PULSO__ = {
        app: APP,
        author: AUTHOR,
        version: VERSION,
        show: modal.show,
        hide: modal.hide,
        diagnose: () => runDiagnostics({
            app: APP,
            author: AUTHOR,
            version: VERSION,
            adapterKey: activeKey,
            adapter: getAdapter()
        }),
        useAdapter(key) {
            if (!adapters[key]) throw new Error(`Adaptador desconocido: ${key}`);
            activeKey = key;
            return activeKey;
        },
        registerAdapter(key, obj) {
            adapters[key] = obj;
            return Object.keys(adapters);
        }
    };
}