// Controles táctiles para móvil/tablet: joystick de movimiento a la izquierda + botones de acción a la derecha.
// Pulsan las mismas teclas que el teclado. Se activa en dispositivos táctiles, en la app Android (SlimeRunApp)
// o con ?touch=1 para probar en escritorio; ?touch=0 lo desactiva.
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
        :root { --touch-tam: clamp(44px, 12.5vmin, 60px); --stick-size: calc(var(--touch-tam) * 2.15); }
        body.touch-activo { overflow: hidden; -webkit-tap-highlight-color: transparent; }
        /* El canvas ocupa todo el alto posible y los controles flotan encima, un poco hacia adentro. */
        body.touch-activo main { justify-content: center !important; padding: 0 !important; gap: 0 !important; min-height: 100dvh !important; }
        body.touch-activo canvas { width: min(100vw, calc(100dvh * 16 / 9)) !important; max-width: 100vw !important; height: auto !important; border-radius: 0 !important; }
        body.touch-activo #controles, body.touch-activo #colores { display: none !important; }
        body.touch-activo #personajes {
            position: fixed; left: 50%; bottom: max(8px, env(safe-area-inset-bottom, 0px)); transform: translateX(-50%);
            z-index: 59; background: rgba(10, 15, 28, 0.6); border: 1px solid rgba(255, 255, 255, 0.22);
            padding: 3px 7px; border-radius: 10px; font-size: 0.72rem; gap: 4px; white-space: nowrap;
            opacity: 0.94; backdrop-filter: blur(5px); -webkit-backdrop-filter: blur(5px);
        }
        body.touch-activo #personajes span { display: none; }
        body.touch-activo #personajes button { padding: 2px 7px; border-radius: 5px; border-width: 1px; }
        #touch-ui {
            position: fixed; left: 0; right: 0; bottom: 0; z-index: 60;
            display: flex; align-items: flex-end; justify-content: space-between;
            padding: 6px max(30px, calc(env(safe-area-inset-right, 0px) + 18px)) calc(14px + env(safe-area-inset-bottom, 0px)) max(30px, calc(env(safe-area-inset-left, 0px) + 18px));
            pointer-events: none; user-select: none; -webkit-user-select: none;
            font-family: "Trebuchet MS", "Segoe UI", system-ui, sans-serif;
        }
        #touch-ui .touch-grupo { display: flex; align-items: flex-end; gap: 10px; pointer-events: none; }
        /* Joystick de movimiento (4 direcciones) */
        #touch-ui .touch-joystick {
            position: relative; width: var(--stick-size); height: var(--stick-size); border-radius: 50%;
            pointer-events: auto; touch-action: none; -webkit-user-select: none; user-select: none;
            background: radial-gradient(circle at 50% 45%, rgba(34, 46, 78, 0.62), rgba(12, 18, 34, 0.52));
            border: 2px solid rgba(255, 255, 255, 0.4);
            box-shadow: 0 6px 16px rgba(0, 0, 0, 0.4), inset 0 2px 10px rgba(0, 0, 0, 0.35);
            backdrop-filter: blur(5px); -webkit-backdrop-filter: blur(5px);
        }
        #touch-ui .touch-joystick::before {
            content: ''; position: absolute; inset: 20%; border-radius: 50%;
            border: 1px dashed rgba(255, 255, 255, 0.2);
        }
        #touch-ui .touch-joystick .touch-stick-knob {
            position: absolute; left: 50%; top: 50%; width: 46%; height: 46%; margin-left: -23%; margin-top: -23%;
            border-radius: 50%; pointer-events: none; will-change: transform; transition: transform 0.05s linear;
            background: radial-gradient(circle at 36% 30%, #fff7d6 0%, #ffd25a 46%, #d9952e 100%);
            border: 2px solid rgba(255, 246, 206, 0.92);
            box-shadow: 0 4px 10px rgba(0, 0, 0, 0.45), inset 0 2px 4px rgba(255, 255, 255, 0.45);
        }
        #touch-ui .touch-joystick.activo .touch-stick-knob { transition: none; }
        #touch-ui .touch-joystick .touch-flecha {
            position: absolute; color: rgba(255, 255, 255, 0.55); font-size: calc(var(--touch-tam) * 0.26);
            font-weight: 900; line-height: 1; pointer-events: none;
        }
        #touch-ui .touch-joystick .touch-flecha.arriba { left: 50%; top: 8%; transform: translateX(-50%); }
        #touch-ui .touch-joystick .touch-flecha.abajo { left: 50%; bottom: 8%; transform: translateX(-50%); }
        #touch-ui .touch-joystick .touch-flecha.izq { left: 8%; top: 50%; transform: translateY(-50%); }
        #touch-ui .touch-joystick .touch-flecha.der { right: 8%; top: 50%; transform: translateY(-50%); }
        #touch-ui .touch-btn {
            pointer-events: auto; touch-action: none; -webkit-user-select: none; user-select: none;
            display: inline-flex; align-items: center; justify-content: center;
            width: var(--touch-tam); height: var(--touch-tam); padding: 0;
            border-radius: 50%; border: 2px solid rgba(255,255,255,0.52);
            background: rgba(15, 22, 40, 0.62); color: #f6f8ff;
            font: inherit; font-weight: 900; font-size: calc(var(--touch-tam) * 0.28);
            box-shadow: 0 4px 12px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.18);
            backdrop-filter: blur(5px); -webkit-backdrop-filter: blur(5px);
            transition: transform 0.06s ease, background 0.06s ease, border-color 0.06s ease;
            outline: none;
        }
        #touch-ui .touch-btn.pulsado { background: rgba(255, 208, 82, 0.85); border-color: #fff6c9; color: #2b2310; transform: scale(0.92); }
        #touch-ui .touch-btn.mini { width: calc(var(--touch-tam) * 0.82); height: calc(var(--touch-tam) * 0.82); font-size: calc(var(--touch-tam) * 0.26); }
        #touch-ui .touch-btn.dash { width: calc(var(--touch-tam) * 1.02); height: calc(var(--touch-tam) * 1.02); font-size: calc(var(--touch-tam) * 0.23); background: rgba(33, 72, 100, 0.7); }
        #touch-ui .touch-btn.jump { width: calc(var(--touch-tam) * 1.18); height: calc(var(--touch-tam) * 1.18); font-size: calc(var(--touch-tam) * 0.22); background: rgba(94, 64, 20, 0.74); border-color: rgba(255, 224, 102, 0.8); color: #ffe9a8; }
        #touch-ui .touch-btn.letra { background: rgba(76, 44, 96, 0.7); }
        @media (max-width: 420px) {
            #touch-ui { padding-left: 22px; padding-right: 22px; }
            #touch-ui .touch-grupo { gap: 7px; }
        }
    `;
    document.head.appendChild(style);

    const ui = document.createElement('div');
    ui.id = 'touch-ui';
    ui.setAttribute('aria-label', 'Controles táctiles');
    ui.innerHTML = `
        <div class="touch-grupo touch-izq">
            <div class="touch-joystick" id="touch-joystick" role="application" aria-label="Joystick de movimiento">
                <span class="touch-flecha arriba" aria-hidden="true">▲</span>
                <span class="touch-flecha abajo" aria-hidden="true">▼</span>
                <span class="touch-flecha izq" aria-hidden="true">◀</span>
                <span class="touch-flecha der" aria-hidden="true">▶</span>
                <div class="touch-stick-knob" id="touch-knob"></div>
            </div>
        </div>
        <div class="touch-grupo touch-der">
            <button type="button" class="touch-btn mini letra" data-key="KeyE" aria-label="Lengua de Ruperto">E</button>
            <button type="button" class="touch-btn dash" data-key="KeyX" aria-label="Dash">Dash</button>
            <button type="button" class="touch-btn jump" data-key="Space" aria-label="Saltar">Saltar</button>
        </div>
    `;
    document.body.appendChild(ui);

    function emitir(tipo, code) {
        window.dispatchEvent(new KeyboardEvent(tipo, { code, key: code, bubbles: true, cancelable: true }));
    }

    // --- Botones de acción (E, Dash, Saltar) ---
    const activas = new Map(); // code -> nº de punteros pulsando esa tecla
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

    // --- Joystick de movimiento: izquierda/derecha y arriba/abajo (apuntar, caparazón de Tula, lengua) ---
    const stick = document.getElementById('touch-joystick');
    const knob = document.getElementById('touch-knob');
    const stickKeys = new Set();
    let stickPointer = null;
    function emitirStick(code, on) {
        if (on && !stickKeys.has(code)) { stickKeys.add(code); emitir('keydown', code); }
        else if (!on && stickKeys.has(code)) { stickKeys.delete(code); emitir('keyup', code); }
    }
    function actualizarStick(dx, dy) {
        const rect = stick.getBoundingClientRect();
        const radio = rect.width * 0.29;
        const len = Math.hypot(dx, dy);
        let ox = dx, oy = dy;
        if (len > radio) { ox = dx / len * radio; oy = dy / len * radio; }
        knob.style.transform = `translate(${ox.toFixed(1)}px, ${oy.toFixed(1)}px)`;
        const nx = radio ? ox / radio : 0, ny = radio ? oy / radio : 0;
        emitirStick('ArrowLeft', nx < -0.38);
        emitirStick('ArrowRight', nx > 0.38);
        emitirStick('ArrowUp', ny < -0.55);
        emitirStick('ArrowDown', ny > 0.55);
    }
    function moverStick(e) {
        const rect = stick.getBoundingClientRect();
        actualizarStick(e.clientX - (rect.left + rect.width / 2), e.clientY - (rect.top + rect.height / 2));
    }
    function soltarStick() {
        stickPointer = null;
        knob.style.transform = 'translate(0px, 0px)';
        stick.classList.remove('activo');
        for (const code of [...stickKeys]) emitirStick(code, false);
    }
    stick.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (stickPointer !== null) return;
        stickPointer = e.pointerId;
        try { stick.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        stick.classList.add('activo');
        moverStick(e);
    });
    stick.addEventListener('pointermove', (e) => {
        if (stickPointer !== e.pointerId) return;
        e.preventDefault();
        moverStick(e);
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        stick.addEventListener(ev, (e) => { if (stickPointer === e.pointerId) soltarStick(); });
    }
    stick.addEventListener('contextmenu', (e) => e.preventDefault());

    // Si la pestaña pierde el foco, se sueltan todos los controles pulsados.
    addEventListener('blur', () => {
        for (const code of [...activas.keys()]) { activas.delete(code); emitir('keyup', code); }
        for (const btn of ui.querySelectorAll('.touch-btn.pulsado')) btn.classList.remove('pulsado');
        if (stickPointer !== null || stickKeys.size) soltarStick();
    });
    // Evita que un gesto táctil sobre los controles haga scroll o zoom.
    for (const ev of ['touchstart', 'touchmove', 'touchend']) {
        ui.addEventListener(ev, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    }
})();
