// Creado por YosyGIT — Motor de escaneo y desuscripción por lotes

import { sleep } from '../utils/sanitize.js';

export function createRunner({ state, config, getAdapter, onUpdate }) {
    function recomputeInactive() {
        const limit = Number(state.months) || config.defaultMonths;
        for (const ch of state.channels) {
            ch.inactive = !ch.unsubscribed && !ch.error && (
                !ch.hasVideos || (typeof ch.monthsAgo === 'number' && ch.monthsAgo >= limit)
            );
        }

        const validIds = new Set(state.channels.filter(c => c.inactive).map(c => c.id));
        for (const id of [...state.selected]) {
            if (!validIds.has(id)) state.selected.delete(id);
        }
    }

    async function scanChannels() {
        if (state.scanning || state.unfollowing) return;
        const adapter = getAdapter();
        const list = adapter.getSubscriptionsFromDom();

        if (!list.length) {
            state.statusText = 'No veo canales en pantalla. Entra en /feed/channels y haz scroll para cargar tu lista.';
            onUpdate();
            return;
        }

        state.scanning = true;
        state.stopRequested = false;
        state.channels = list;
        state.selected.clear();
        state.progress = { current: 0, total: list.length };
        state.statusText = `Revisando ${list.length} canales...`;
        onUpdate();

        for (let i = 0; i < list.length; i++) {
            if (state.stopRequested) {
                state.statusText = `Análisis detenido en ${i}/${list.length} canales.`;
                break;
            }

            try {
                list[i] = await adapter.checkChannelActivity(list[i]);
            } catch (err) {
                list[i].error = err?.message || 'Error de red';
            }

            state.progress.current = i + 1;
            state.statusText = `Analizando canales: ${i + 1} de ${list.length}`;
            onUpdate();

            if (i < list.length - 1) await sleep(config.scanDelayMs);
        }

        recomputeInactive();
        const inactiveList = state.channels.filter(c => c.inactive);
        state.selected = new Set(inactiveList.map(c => c.id));
        state.scanning = false;
        state.statusText = `Análisis terminado: ${inactiveList.length} canales sin actividad en >= ${state.months} meses.`;
        onUpdate();
    }

    async function unsubscribeSelected() {
        if (state.scanning || state.unfollowing) return;
        const targets = state.channels.filter(c => state.selected.has(c.id) && !c.unsubscribed);

        if (!targets.length) {
            state.statusText = 'Marca al menos un canal en la lista antes de dar de baja.';
            onUpdate();
            return;
        }

        const confirmed = confirm(`¿Quieres dejar de seguir a ${targets.length} canal(es) marcado(s)?`);
        if (!confirmed) return;

        const adapter = getAdapter();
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
            onUpdate();

            try {
                await adapter.unsubscribeChannel(ch);
                ch.unsubscribed = true;
                ch.inactive = false;
                state.selected.delete(ch.id);
                okCount++;
            } catch (err) {
                ch.error = err?.message || 'No se pudo dar de baja';
            }

            state.progress.current = i + 1;
            onUpdate();

            if (i < targets.length - 1 && !state.stopRequested) {
                await sleep(config.unfollowDelayMs);
                if ((i + 1) % config.pauseEvery === 0) {
                    state.statusText = `Pausa de seguridad (${config.pauseDurationMs / 1000}s) para proteger tu cuenta...`;
                    onUpdate();
                    await sleep(config.pauseDurationMs);
                }
            }
        }

        state.unfollowing = false;
        if (!state.stopRequested) {
            state.statusText = `Listo: se completó la baja de ${okCount} de ${targets.length} canales seleccionados.`;
        }
        onUpdate();
    }

    return { recomputeInactive, scanChannels, unsubscribeSelected };
}