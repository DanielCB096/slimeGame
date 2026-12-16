// Controles táctiles para móvil/tablet: botones en pantalla que pulsan las mismas teclas que el teclado.
// Se activa solo en dispositivos táctiles (o con ?touch=1 para probar en escritorio; ?touch=0 lo desactiva).
(function () {
    'use strict';
    let params;
    try { params = new URLSearchParams(location.search); } catch (e) { params = { get: () => null }; }
    const forzar = params.get('touch');
    const coarse = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const fine = Boolean(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
    const appMovil = /SlimeRunApp/.test(navigator.userAgent || ''); // WebView de la app Android
    // En portátiles con pantalla táctil y ratón (pointer: fine) no se muestran; se puede forzar con ?touch=1.
    const esTouch = forzar === '1' || (forzar !== '0' && (appMovil || coarse || (navigator.maxTouchPoints > 0 && !fine)));
    if (!esTouch) return;

    document.body.classList.add('touch-activo');
    const style = document.createElement('style');
    style.id = 'estilos-touch';
    style.textContent = `
        :root { --touch-tam: clamp(46px, 13vw, 62px); --touch-alto: calc(var(--touch-tam) * 2 + 22px); }
        body.touch-activo { overflow-x: hidden; -webkit-tap-highlight-color: transparent; }
        body.touch-activo main { justify-content: flex-start !important; padding-top: max(4px, env(safe-area-inset-top)) !important; padding-bottom: calc(var(--touch-alto) + 14px) !important; gap: 6px !important; }
        body.touch-activo canvas { width: min(100vw, calc((100dvh - var(--touch-alto) - 22px) * 16 / 9)) !important; max-width: 100vw !important; height: auto !important; border-radius: 0 !important; }
        body.touch-activo #controles { display: none !important; }
        body.touch-activo #personajes { font-size: 0.78rem; gap: 5px; }
        body.touch-activo #personajes button { padding: 2px 8px; border-radius: 5px; }
        body.touch-activo #colores { gap: 5px; font-size: 0.78rem; }
        body.touch-activo #colores button { width: 18px; height: 18px; }
        #touch-ui {
            position: fixed; left: 0; right: 0; bottom: 0; z-index: 60;
            display: flex; align-items: flex-end; justify-content: space-between;
            padding: 6px 10px calc(8px + env(safe-area-inset-bottom, 0px));
            pointer-events: none; user-select: none; -webkit-user-select: none;
            font-family: "Trebuchet MS", "Segoe UI", system-ui, sans-serif;
        }
        #touch-ui .touch-grupo { display: flex; align-items: flex-end; gap: 7px; pointer-events: none; }
        #touch-ui .touch-col { display: flex; flex-direction: column; gap: 5px; }
        #touch-ui .touch-btn {
            pointer-events: auto; touch-action: none; -webkit-user-select: none; user-select: none;
            display: inline-flex; align-items: center; justify-content: center;
            width: var(--touch-tam); height: var(--touch-tam); padding: 0;
            border-radius: 50%; border: 2px solid rgba(255,255,255,0.52);
            background: rgba(15, 22, 40, 0.58); color: #f6f8ff;
            font: inherit; font-weight: 900; font-size: calc(var(--touch-tam) * 0.34);
            box-shadow: 0 4px 12px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.18);
            backdrop-filter: blur(5px); -webkit-backdrop-filter: blur(5px);
            transition: transform 0.06s ease, background 0.06s ease, border-color 0.06s ease;
            outline: none;
        }
        #touch-ui .touch-btn.pulsado { background: rgba(255, 208, 82, 0.85); border-color: #fff6c9; color: #2b2310; transform: scale(0.92); }
        #touch-ui .touch-btn.mini { width: calc(var(--touch-tam) * 0.72); height: calc(var(--touch-tam) * 0.72); font-size: calc(var(--touch-tam) * 0.26); }
        #touch-ui .touch-btn.dash { width: calc(var(--touch-tam) * 0.92); height: calc(var(--touch-tam) * 0.92); font-size: calc(var(--touch-tam) * 0.24); background: rgba(33, 72, 100, 0.65); }
        #touch-ui .touch-btn.jump { width: calc(var(--touch-tam) * 1.08); height: calc(var(--touch-tam) * 1.08); font-size: calc(var(--touch-tam) * 0.23); background: rgba(94, 64, 20, 0.67); border-color: rgba(255, 224, 102, 0.8); color: #ffe9a8; }
        #touch-ui .touch-btn.letra { font-size: calc(var(--touch-tam) * 0.3); background: rgba(76, 44, 96, 0.66); }
        @media (max-width: 380px) {
            #touch-ui { padding-left: 5px; padding-right: 5px; }
            #touch-ui .touch-grupo { gap: 5px; }
        }
    `;
    document.head.appendChild(style);

    const ui = document.createElement('div');
    ui.id = 'touch-ui';
    ui.setAttribute('aria-label', 'Controles táctiles');
    ui.innerHTML = `
        <div class="touch-grupo touch-izq">
            <button type="button" class="touch-btn" data-key="ArrowLeft" aria-label="Mover a la izquierda">◀</button>
            <button type="button" class="touch-btn" data-key="ArrowRight" aria-label="Mover a la derecha">▶</button>
        </div>
        <div class="touch-grupo touch-der">
            <div class="touch-col">
                <button type="button" class="touch-btn mini" data-key="ArrowUp" aria-label="Arriba / apuntar">▲</button>
                <button type="button" class="touch-btn mini" data-key="ArrowDown" aria-label="Abajo / caparazón">▼</button>
            </div>
            <button type="button" class="touch-btn mini letra" data-key="KeyE" aria-label="Lengua de Ruperto">E</button>
            <button type="button" class="touch-btn dash" data-key="KeyX" aria-label="Dash">Dash</button>
            <button type="button" class="touch-btn jump" data-key="Space" aria-label="Saltar">Saltar</button>
        </div>
    `;
    document.body.appendChild(ui);

    const activas = new Map(); // code -> nº de punteros pulsando esa tecla
    function emitir(tipo, code) {
        window.dispatchEvent(new KeyboardEvent(tipo, { code, key: code, bubbles: true, cancelable: true }));
    }
    function pulsar(code) {
        const n = (activas.get(code) || 0) + 1;
        activas.set(code, n);
        if (n === 1) emitir('keydown', code);
    }
    function soltar(code) {
        const n = activas.get(code) || 0;
        if (n <= 0) return;
        if (n === 1) { activas.delete(code); emitir('keyup', code); }
        else activas.set(code, n - 1);
    }
    for (const btn of ui.querySelectorAll('.touch-btn')) {
        const code = btn.dataset.key;
        const punteros = new Set();
        const bajar = (e) => {
            e.preventDefault();
            if (e.pointerId != null && btn.setPointerCapture) { try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } }
            punteros.add(e.pointerId == null ? 'p' : e.pointerId);
            btn.classList.add('pulsado');
            pulsar(code);
        };
        const subir = (e) => {
            const id = e.pointerId == null ? 'p' : e.pointerId;
            if (!punteros.has(id)) return;
            punteros.delete(id);
            soltar(code);
            if (!punteros.size) btn.classList.remove('pulsado');
        };
        btn.addEventListener('pointerdown', bajar);
        btn.addEventListener('pointerup', subir);
        btn.addEventListener('pointercancel', subir);
        btn.addEventListener('lostpointercapture', subir);
        btn.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    // Si la pestaña pierde el foco, se sueltan todos los botones táctiles pulsados.
    addEventListener('blur', () => {
        for (const code of [...activas.keys()]) { activas.delete(code); emitir('keyup', code); }
        for (const btn of ui.querySelectorAll('.touch-btn.pulsado')) btn.classList.remove('pulsado');
    });
    // Evita que un gesto táctil sobre los controles haga scroll o zoom.
    for (const ev of ['touchstart', 'touchmove', 'touchend']) {
        ui.addEventListener(ev, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    }
})();
