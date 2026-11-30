// src/ui/modal.js — Creado por YosyGIT
import { formatActivityLabel } from '../utils/sanitize.js';
import { MODAL_STYLES } from './styles.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function createLogoSvg() {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '22');
    svg.setAttribute('height', '22');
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

export function createModal({ app, author, version, config, state, actions }) {
    const host = document.createElement('div');
    host.id = 'pulso-yt-host';
    const shadow = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = MODAL_STYLES;

    const panel = document.createElement('div');
    panel.className = 'wrap';

    shadow.append(style, panel);
    document.body.append(host);

    function render() {
        const busy = state.scanning || state.unfollowing;
        const shownChannels = state.channels.filter(c => c.inactive || c.unsubscribed || c.error);
        const selectableIds = shownChannels.filter(c => !c.unsubscribed).map(c => c.id);
        const allChecked = selectableIds.length > 0 && selectableIds.every(id => state.selected.has(id));

        panel.replaceChildren();

        const head = document.createElement('div');
        head.className = 'head';

        const brandRow = document.createElement('div');
        brandRow.className = 'brand-row';

        const logoBox = document.createElement('div');
        logoBox.className = 'logo-box';
        logoBox.append(createLogoSvg());

        const brandText = document.createElement('div');
        brandText.className = 'brand-text';

        const titleLine = document.createElement('div');
        titleLine.className = 'title-line';

        const title = document.createElement('h1');
        title.textContent = `${app} · Limpieza de canales`;

        const verBadge = document.createElement('span');
        verBadge.className = 'badge-ver';
        verBadge.textContent = `v${version}`;

        titleLine.append(title, verBadge);

        const credit = document.createElement('span');
        credit.className = 'credit';
        credit.textContent = `Creado por ${author}`;

        brandText.append(titleLine, credit);
        brandRow.append(logoBox, brandText);

        const hideBtn = document.createElement('button');
        hideBtn.className = 'ghost';
        hideBtn.textContent = 'Minimizar';
        hideBtn.onclick = () => hide();

        head.append(brandRow, hideBtn);

        const controls = document.createElement('div');
        controls.className = 'controls';

        const mLabel = document.createElement('label');
        mLabel.className = 'inline';
        mLabel.textContent = 'Sin subir vídeo hace:';

        const mInput = document.createElement('input');
        mInput.type = 'number';
        mInput.min = '1';
        mInput.max = '120';
        mInput.value = String(state.months);
        mInput.disabled = busy;
        mInput.onchange = () => {
            state.months = Math.max(1, Math.min(120, Number(mInput.value) || config.defaultMonths));
            mInput.value = String(state.months);
            actions.recomputeInactive();
            state.selected = new Set(state.channels.filter(c => c.inactive).map(c => c.id));
            render();
        };

        const mSuffix = document.createElement('span');
        mSuffix.className = 'meta';
        mSuffix.textContent = 'meses';
        mLabel.append(mInput, mSuffix);

        const scanBtn = document.createElement('button');
        scanBtn.className = 'primary';
        scanBtn.textContent = state.scanning ? 'Analizando...' : 'Analizar canales';
        scanBtn.disabled = busy;
        scanBtn.onclick = () => actions.scanChannels();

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
        unsubBtn.onclick = () => actions.unsubscribeSelected();

        const stopBtn = document.createElement('button');
        stopBtn.textContent = 'Detener';
        stopBtn.disabled = !busy;
        stopBtn.onclick = () => { state.stopRequested = true; };

        controls.append(mLabel, scanBtn, selectAllBtn, unsubBtn, stopBtn);

        const statusBox = document.createElement('div');
        statusBox.className = 'status-box';

        const statusTop = document.createElement('div');
        statusTop.className = 'status-top';

        const stText = document.createElement('span');
        stText.textContent = state.statusText;

        const stProg = document.createElement('span');
        stProg.className = 'meta';
        const pct = state.progress.total
            ? Math.round((state.progress.current / state.progress.total) * 100)
            : 0;
        stProg.textContent = state.progress.total
            ? `${state.progress.current}/${state.progress.total} (${pct}%)`
            : '';

        statusTop.append(stText, stProg);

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
                const row = document.createElement('div');
                row.className = 'row' + (ch.unsubscribed ? ' done' : '');

                const cb = document.createElement('input');
                cb.type = 'checkbox';
                cb.checked = state.selected.has(ch.id);
                cb.disabled = busy || ch.unsubscribed;
                cb.onchange = () => {
                    if (cb.checked) state.selected.add(ch.id);
                    else state.selected.delete(ch.id);
                    render();
                };

                const info = document.createElement('div');
                info.className = 'info';

                const nameEl = document.createElement('div');
                nameEl.className = 'name';
                nameEl.textContent = ch.name;

                const metaLine = document.createElement('div');
                metaLine.className = 'meta-line';

                const tag = document.createElement('span');
                if (ch.unsubscribed) {
                    tag.className = 'tag ok';
                    tag.textContent = 'Dado de baja';
                } else if (ch.error) {
                    tag.className = 'tag err';
                    tag.textContent = 'Revisar';
                } else if (!ch.hasVideos) {
                    tag.className = 'tag';
                    tag.textContent = 'Sin vídeos';
                } else {
                    tag.className = 'tag';
                    tag.textContent = Number.isFinite(ch.monthsAgo) ? `${ch.monthsAgo} meses` : 'Inactivo';
                }

                const metaEl = document.createElement('span');
                metaEl.className = 'meta';
                metaEl.textContent = ch.unsubscribed ? 'Suscripción eliminada' : formatActivityLabel(ch);

                metaLine.append(tag, metaEl);
                info.append(nameEl, metaLine);

                const link = document.createElement('a');
                link.href = ch.url;
                link.target = '_blank';
                link.rel = 'noreferrer noopener';
                link.textContent = 'Ver canal';

                row.append(cb, info, link);
                list.append(row);
            }
        }

        const foot = document.createElement('div');
        foot.className = 'foot';
        const footLeft = document.createElement('span');
        footLeft.textContent = `Creado por ${author}`;
        const footRight = document.createElement('span');
        footRight.textContent = `${app} · Suscripciones inactivas`;
        foot.append(footLeft, footRight);

        panel.append(head, controls, statusBox, list, foot);
    }

    function show() {
        panel.hidden = false;
        render();
    }

    function hide() {
        panel.hidden = true;
    }

    render();
    return { show, hide, render };
}