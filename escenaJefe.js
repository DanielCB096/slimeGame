// Modo jefe (T0-03): arena de pantalla fija con el jefe dummy.
// Reutiliza controller.js, jefes.js, el slime y los bloques; sin enemigos, meta ni récords.
(() => {
    'use strict';
    const { C, createPlayer, step } = window.Controlador;
    const { ARENA_PRUEBA, crearJefe, actualizarJefe, tocaJefe, estadoJefe, solidAtArena } = window.Jefes;
    const cv = document.getElementById('lienzo');
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    const arena = ARENA_PRUEBA;
    const solido = solidAtArena(arena);

    const slimeImg = new Image(); slimeImg.src = 'slime.png';
    const bloquesImg = new Image(); bloquesImg.src = 'bloques.png';
    const NOMBRES = { dummy: 'Jefe de prueba', lancero: 'Rey Lancero', lanzarrocas: 'Madre Lanzarrocas', saltarin: 'Saltarín Mayor', guardian: 'Guardián del Ácido', capitan: 'Capitán Cerbatana' };

    let p, jefe, lives, invuln, shake, freeze, tiempo, mensaje, esperaPiso = 0;
    // T0-04: Piso de los jefes (cadena 1→5) con progreso persistente
    const CADENA = ['lancero', 'lanzarrocas', 'saltarin', 'guardian', 'capitan'];
    const CLAVE_PISO = 'slime-jefes';
    let enPiso = false;
    const leerPiso = () => { try { const d = JSON.parse(localStorage.getItem(CLAVE_PISO) || '{}'); return Array.isArray(d.derrotados) ? d.derrotados.filter((t) => CADENA.includes(t)) : []; } catch (e) { return []; } };
    const guardarPiso = (derrotados) => { try { localStorage.setItem(CLAVE_PISO, JSON.stringify({ derrotados })); } catch (e) { /* sin almacenamiento */ } };
    const jefePendiente = () => { const hechos = leerPiso(); return CADENA.find((t) => !hechos.includes(t)) || null; };
    function iniciarPiso(jefeForzado) {
        enPiso = true;
        const tipo = jefeForzado || jefePendiente();
        if (!tipo) { reiniciar(CADENA[CADENA.length - 1]); mensaje = '¡Piso de los jefes completado! Pulsa R para repetir el último.'; return; }
        reiniciar(tipo);
        const hechos = leerPiso();
        mensaje = `Piso de los jefes · ${CADENA.indexOf(tipo) + 1}/5 · ${NOMBRES[tipo] || tipo}${hechos.length ? ` · ${hechos.length} superado(s)` : ''}`;
    }
    function siguienteDelPiso() {
        const tipo = jefe.tipo;
        const hechos = leerPiso();
        if (!hechos.includes(tipo)) { hechos.push(tipo); guardarPiso(hechos); }
        const siguiente = jefePendiente();
        if (siguiente) { iniciarPiso(siguiente); mensaje = `¡${NOMBRES[tipo] || tipo} derrotado! Siguiente: ${NOMBRES[siguiente] || siguiente}.`; }
        else { enPiso = false; reiniciar(tipo); mensaje = '¡Piso de los jefes completado!'; }
    }

    function reiniciar(tipo = 'dummy') {
        p = createPlayer(arena.spawn.x, arena.spawn.y);
        jefe = crearJefe(tipo, arena);
        jefe.x = 420; jefe.y = arena.suelo.y;
        lives = 3; invuln = 0; shake = 0; freeze = 0; tiempo = 0; esperaPiso = 0;
        mensaje = 'Jefe de prueba: aún no ataca. Acércate para ver su contacto.';
    }
    reiniciar('dummy');
    // Arranque: ?piso=1 entra al Piso de los jefes; sin parámetro, jefe dummy libre.
    if (/[?&]piso=1/.test(location.search)) iniciarPiso(); else reiniciar('dummy');
    // Hook de consola: número 1..5 = jefe del piso; texto = tipo suelto (dummy, lancero...)
    window.__njJefe = (tipo) => {
        if (typeof tipo === 'number' || /^[1-5]$/.test(String(tipo))) { enPiso = true; reiniciar(CADENA[Number(tipo) - 1]); }
        else if (CADENA.includes(tipo)) { iniciarPiso(tipo); }
        else { enPiso = false; reiniciar(tipo || 'dummy'); }
        return { ...estadoJefe(jefe), piso: enPiso };
    };
    window.__njGanar = () => { if (!jefe.victoria) jefe.victoria = true; return estadoJefe(jefe); };
    window.__njIr = (x, y) => { p.x = x; p.y = y; p.vy = 0; };
    window.__njEstado = () => ({ jugador: { x: p.x, y: p.y, vidas: lives }, jefe: estadoJefe(jefe) });

    const keys = new Set();
    const jumpKeys = ['Space', 'KeyZ', 'ArrowUp'];
    addEventListener('keydown', (e) => {
        if (e.repeat) return;
        if (e.code === 'KeyR') reiniciar(jefe.tipo);
        keys.add(e.code);
    });
    addEventListener('keyup', (e) => keys.delete(e.code));

    function update() {
        if (invuln > 0) invuln -= C.DT;
        tiempo += C.DT;
        const input = {
            left: keys.has('ArrowLeft') || keys.has('KeyA'),
            right: keys.has('ArrowRight') || keys.has('KeyD'),
            up: keys.has('ArrowUp') || keys.has('KeyW'),
            down: keys.has('ArrowDown') || keys.has('KeyS'),
            jump: keys.has('Space') || keys.has('KeyZ'),
            dash: keys.has('KeyX')
        };
        const vyAntes = p.vy;
        step(p, input, solido);
        actualizarJefe(jefe, p, C.DT, solido);
        // contacto con el jefe: daño con invulnerabilidad de 1 s y retroceso
        if (tocaJefe(jefe, p) && invuln <= 0 && p.dashTime <= 0) {
            lives -= 1; invuln = 1; shake = 6; freeze = 3;
            p.vx = (jefe.x > p.x ? -1 : 1) * 160; p.vy = -150;
            if (lives <= 0) { reiniciar(jefe.tipo); mensaje = 'El jefe te venció. Arena reiniciada.'; }
        }
        shake = Math.max(0, shake - 0.25);
        // caer fuera de la arena: reinicio limpio
        if (p.y > H + 80) { reiniciar(jefe.tipo); mensaje = 'Caíste fuera de la arena. Reiniciada.'; }
        if (jefe.victoria) {
            if (enPiso) {
                esperaPiso += C.DT; mensaje = `¡${NOMBRES[jefe.tipo] || jefe.tipo} derrotado!`;
                if (esperaPiso >= 1.2) { esperaPiso = 0; siguienteDelPiso(); }
            } else { mensaje = '¡Jefe derrotado! Pulsa R para repetir.'; }
        }
    }

    function bloqueRect(r) {
        if (bloquesImg.complete && bloquesImg.naturalWidth) {
            ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
            for (let ty = r.y; ty < r.y + r.h; ty += 32) for (let tx = r.x; tx < r.x + r.w; tx += 32) {
                const idx = ty === r.y ? 0 : (r.x === 640 || r.x === 1450 ? 2 : 1);
                ctx.drawImage(bloquesImg, idx * 32, 0, 32, 32, tx, ty, 32, 32);
            }
            ctx.restore();
        } else { ctx.fillStyle = '#5b4636'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.fillStyle = '#6fbf5a'; ctx.fillRect(r.x, r.y, r.w, 5); }
    }

    function draw() {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#7fb6de'); g.addColorStop(1, '#d9eef7');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#a8d5c8'; ctx.beginPath(); ctx.ellipse(640, 430, 300, 150, 0, Math.PI, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8cc4a8'; ctx.beginPath(); ctx.ellipse(120, 440, 260, 110, 0, Math.PI, Math.PI * 2); ctx.fill();
        const ox = shake ? (Math.random() - 0.5) * shake * 2 : 0, oy = shake ? (Math.random() - 0.5) * shake * 2 : 0;
        ctx.save(); ctx.translate(ox, oy);
        bloqueRect(arena.suelo);
        for (const pl of arena.plataformas) bloqueRect(pl);
        for (const pa of arena.paredes || []) bloqueRect(pa);
        // jefe dummy dibujado con el sprite del slime ampliado a 96x96 (3x), mirando al jugador
        if (jefe.activo) {
            const bx = Math.round(jefe.x), by = Math.round(jefe.y);
            ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(bx, by + 2, 44, 8, 0, 0, Math.PI * 2); ctx.fill();
            if (slimeImg.complete && slimeImg.naturalWidth) {
                ctx.save();
                if (p.x < jefe.x) { ctx.translate(bx, 0); ctx.scale(-1, 1); ctx.translate(-bx, 0); }
                ctx.drawImage(slimeImg, 0, 0, 32, 32, bx - 48, by - 96 + (Math.sin(tiempo * 3) > 0 ? 2 : 0), 96, 96);
                ctx.restore();
            } else { ctx.fillStyle = '#2e8c54'; ctx.fillRect(bx - 40, by - 80, 80, 80); }
        }
        // slime jugador 32x32, parpadea durante la invulnerabilidad
        if (!(invuln > 0 && Math.floor(tiempo * 20) % 2 === 0)) {
            const cx = Math.round(p.x), cy = Math.round(p.y);
            let f = 0;
            if (p.dashTime > 0) f = 8; else if (!p.onGround) f = p.vy < 0 ? 6 : 7; else if (Math.abs(p.vx) > 12) f = 2 + (Math.floor(tiempo / 0.09) % 4); else f = Math.floor(tiempo / 0.48) % 2;
            if (slimeImg.complete && slimeImg.naturalWidth) {
                ctx.save(); if (p.facing < 0) { ctx.translate(cx, 0); ctx.scale(-1, 1); ctx.translate(-cx, 0); }
                ctx.drawImage(slimeImg, f * 32, 0, 32, 32, cx - 16, cy - 32, 32, 32); ctx.restore();
            } else { ctx.fillStyle = '#1b2a3a'; ctx.fillRect(cx - 8, cy - 16, 16, 16); }
        }
        ctx.restore();

        // HUD de jefe (T0-05 básico): nombre, vida, fase, corazones y mensaje
        const est = estadoJefe(jefe);
        ctx.fillStyle = 'rgba(20,30,45,0.72)'; ctx.fillRect(0, 0, W, 40);
        ctx.fillStyle = '#ffe066'; ctx.font = 'bold 16px system-ui'; ctx.textAlign = 'left';
        ctx.fillText(`${NOMBRES[jefe.tipo] || jefe.tipo}`, 14, 26);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui';
        ctx.fillText(`vida ${est.vida}/3 · fase ${est.fase}`, 230, 26);
        ctx.fillStyle = '#ff6b6b'; ctx.font = 'bold 16px system-ui';
        ctx.fillText('♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives)), 430, 26);
        ctx.fillStyle = '#ffe066'; ctx.fillText(`t ${tiempo.toFixed(1)} s`, 520, 26);
        ctx.fillStyle = '#e8eefc'; ctx.font = 'bold 12px system-ui'; ctx.fillText('R reiniciar', 640, 26);
        if (mensaje) {
            ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(20,30,45,0.6)'; ctx.fillRect(W / 2 - 270, H - 44, 540, 26);
            ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui'; ctx.fillText(mensaje, W / 2, H - 26);
        }
        ctx.textAlign = 'left';
    }

    let acc = 0, last = performance.now();
    function loop(now) {
        acc += Math.min(0.1, (now - last) / 1000); last = now;
        while (acc >= C.DT) { acc -= C.DT; if (freeze > 0) { freeze -= 1; continue; } update(); }
        draw();
        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
})();
