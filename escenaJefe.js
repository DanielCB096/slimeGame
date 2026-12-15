// Modo jefe (T0-03 + T1-09): arena del castillo y pelea contra el Rey Lancero.
// Reutiliza controller.js, jefes.js, sonido.js, la hoja jefe_lancero.png y los tiles del castillo.
// El dummy de prueba sigue disponible con ?dummy=1 o __njJefe('dummy').
(() => {
    'use strict';
    const { C, createPlayer, step } = window.Controlador;
    const { ARENA_PRUEBA, ARENA_LANCERO, CFG_LANCERO, crearJefe, actualizarJefe, tocaJefe, tocaPinchos, estadoJefe, infoJefe, solidAtArena } = window.Jefes;
    const Sonido = window.Sonido || {};
    const Particulas = window.Particulas;
    const azar = (a, b) => a + Math.random() * (b - a);

    const cv = document.getElementById('lienzo');
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;

    const slimeImg = new Image(); slimeImg.src = 'slime.png';
    // slime.png: 10 paletas (filas) x 9 frames de 48x48 (idle 0-1, correr 2-5, salto 6, caída 7, dash 8)
    const PALETAS = ['Verde', 'Azul', 'Rosa', 'Naranja', 'Morado', 'Rojo', 'Amarillo', 'Turquesa', 'Blanco', 'Negro'];
    let paletaIdx = 0;
    try { const g = localStorage.getItem('slime-color'); const i = PALETAS.indexOf(g); if (i >= 0) paletaIdx = i; } catch (e) { /* sin localStorage */ }
    const bloquesImg = new Image(); bloquesImg.src = 'bloques.png';
    const tilesImg = new Image(); tilesImg.src = 'arena_castillo.png';
    const reyImg = new Image(); reyImg.src = 'jefe_lancero.png';
    const paredImg = new Image(); paredImg.src = 'pared_pinchos.png'; // T1-02: tiles 48x48 de pared con pinchos

    // Hoja jefe_lancero.png: espejo de jefe_lancero.json (4 columnas x 6 filas, cuadros 320x240).
    const REY = {
        cuadro: { w: 320, h: 240 },
        ancla: { x: 150, y: 214 },
        escala: 0.62, // se dibuja a 0.62x para que el slime pueda saltar por encima (hitbox 44x42)
        anim: {
            patrulla: { fila: 0, n: 4, fps: 8, bucle: true },
            aviso: { fila: 1, n: 4, fps: 6.6, bucle: true },
            embestida: { fila: 2, n: 4, fps: 12, bucle: true },
            estrellado: { fila: 3, n: 4, fps: 3.3, bucle: true },
            enojo: { fila: 4, n: 4, fps: 5, bucle: false },
            derrota: { fila: 5, n: 4, fps: 3, bucle: true }
        }
    };
    const ANIM_ESTADO = { patrulla: 'patrulla', aviso: 'aviso', embestida: 'embestida', estrellado: 'estrellado', enojo: 'enojo', derrota: 'derrota', vuelve: 'patrulla', finta: 'patrulla' };

    const NOMBRES = { dummy: 'Jefe de prueba', lancero: 'Rey Lancero', lanzarrocas: 'Madre Lanzarrocas', saltarin: 'Saltarín Mayor', guardian: 'Guardián del Ácido', capitan: 'Capitán Cerbatana' };
    const CADENA = ['lancero', 'lanzarrocas', 'saltarin', 'guardian', 'capitan'];
    const CLAVE_PISO = 'slime-jefes';

    let p, jefe, arena, solido, lives, invuln, shake, freeze, tiempo, mensaje, msgT, esperaPiso;
    let intentos = 1;
    let enPiso = false;
    let pisoCompletado = false;
    // T1-07: partículas, destello y temporizadores de efectos
    const fx = Particulas.crearSistema();
    let flash = 0, polvoT = 0, lineaT = 0, pasoAlt = false;

    // --- Piso de los jefes (T0-04) ----------------------------------------
    const leerPiso = () => { try { const d = JSON.parse(localStorage.getItem(CLAVE_PISO) || '{}'); return Array.isArray(d.derrotados) ? d.derrotados.filter((t) => CADENA.includes(t)) : []; } catch (e) { return []; } };
    const guardarPiso = (derrotados) => { try { localStorage.setItem(CLAVE_PISO, JSON.stringify({ derrotados })); } catch (e) { /* sin almacenamiento */ } };
    const jefePendiente = () => { const hechos = leerPiso(); return CADENA.find((t) => !hechos.includes(t)) || null; };

    function ponerMensaje(texto, dur = 1.8) { mensaje = texto; msgT = dur; }

    function iniciarPiso(jefeForzado) {
        enPiso = true;
        pisoCompletado = false;
        intentos = 1;
        let tipo = jefeForzado || jefePendiente();
        if (!tipo) {
            // Todos superados: al volver a entrar desde los niveles, el piso se reabre desde el principio.
            guardarPiso([]);
            tipo = CADENA[0];
        }
        reiniciar(tipo);
        const hechos = leerPiso();
        ponerMensaje(`Piso de los jefes · ${CADENA.indexOf(tipo) + 1}/5 · ${NOMBRES[tipo] || tipo}${hechos.length ? ` · ${hechos.length} superado(s)` : ''}`, 3.2);
    }
    function siguienteDelPiso() {
        const tipo = jefe.tipo;
        const hechos = leerPiso();
        if (!hechos.includes(tipo)) { hechos.push(tipo); guardarPiso(hechos); }
        const siguiente = jefePendiente();
        intentos = 1;
        if (siguiente) {
            iniciarPiso(siguiente);
            ponerMensaje(`¡${NOMBRES[tipo] || tipo} derrotado! Siguiente: ${NOMBRES[siguiente] || siguiente}.`, 3.2);
        } else {
            // Piso completado: se queda la pantalla de derrota del último jefe y Enter vuelve a los niveles.
            enPiso = false;
            pisoCompletado = true;
            ponerMensaje('¡Piso de los jefes completado! Pulsa Enter para volver a los niveles.', 999);
        }
    }

    // --- Reinicio de arena ---------------------------------------------------
    function reiniciar(tipo = 'lancero') {
        arena = tipo === 'lancero' ? ARENA_LANCERO : ARENA_PRUEBA;
        solido = solidAtArena(arena);
        p = createPlayer(arena.spawn.x, arena.spawn.y);
        jefe = crearJefe(tipo, arena);
        if (tipo !== 'lancero') { jefe.x = 420; jefe.y = arena.suelo.y; }
        lives = 3; invuln = 0; shake = 0; freeze = 0; tiempo = 0; esperaPiso = 0;
        pisoCompletado = false;
        Particulas.limpiar(fx); flash = 0; polvoT = 0; lineaT = 0; pasoAlt = false;
        mensaje = ''; msgT = 0;
        if (tipo === 'lancero') ponerMensaje('Cuando embista, espera a que se acerque y salta por encima.', 4.5);
        else if (tipo === 'dummy') ponerMensaje('Jefe de prueba: aún no ataca. Acércate para ver su contacto.', 3.5);
    }
    function repetirArena() {
        const tipo = jefe.tipo;
        intentos += 1;
        reiniciar(tipo);
    }

    // Arranque: sin parámetros, Rey Lancero libre; ?piso=1, Piso de los jefes; ?dummy=1, jefe de prueba.
    intentos = 1;
    reiniciar('lancero');
    if (/[?&]piso=1/.test(location.search)) iniciarPiso();
    else if (/[?&]dummy=1/.test(location.search)) { enPiso = false; intentos = 1; reiniciar('dummy'); }

    // Hooks de consola
    window.__njJefe = (tipo) => {
        if (typeof tipo === 'number' || /^[1-5]$/.test(String(tipo))) {
            enPiso = true; intentos = 1;
            reiniciar(CADENA[Number(tipo) - 1]);
            ponerMensaje(`Piso de los jefes · ${Number(tipo)}/5 · ${NOMBRES[jefe.tipo] || jefe.tipo}`, 2.5);
        } else if (CADENA.includes(tipo)) {
            iniciarPiso(tipo);
        } else {
            enPiso = false; intentos = 1;
            reiniciar(tipo || 'lancero');
        }
        return { ...estadoJefe(jefe), piso: enPiso, completado: pisoCompletado, intentos };
    };
    window.__njGanar = () => { if (!jefe.victoria) jefe.victoria = true; return estadoJefe(jefe); };
    window.__njIr = (x, y) => { p.x = x; p.y = y; p.vx = 0; p.vy = 0; };
    window.__njEstado = () => ({ jugador: { x: p.x, y: p.y, vidas: lives, onGround: p.onGround }, jefe: { ...infoJefe(jefe), x: Math.round(jefe.x), y: jefe.y }, intentos, tiempo, mensaje, enPiso, pisoCompletado });
    // Avance rápido de la simulación para depurar estados (T1-11)
    window.__njAvanzar = (seg) => {
        const n = Math.round(seg / C.DT);
        for (let k = 0; k < n; k++) update();
        return window.__njEstado();
    };

    // --- Entrada -------------------------------------------------------------
    const keys = new Set();
    addEventListener('keydown', (e) => {
        if (e.repeat) return;
        if (e.code === 'Enter' || e.code === 'NumpadEnter') {
            if (pisoCompletado) location.href = 'index.html';
            return;
        }
        if (e.code === 'KeyR') { repetirArena(); return; }
        if (e.code === 'KeyM') { if (Sonido.alternarSilencio) Sonido.alternarSilencio(); return; }
        keys.add(e.code);
    });
    addEventListener('keyup', (e) => keys.delete(e.code));
    addEventListener('blur', () => keys.clear());

    // --- Eventos del jefe: sonidos, sacudida y mensajes ----------------------
    function procesarEventos(eventos) {
        for (const e of eventos) {
            switch (e.tipo) {
            case 'aviso':
                if (Sonido.reyAviso) Sonido.reyAviso();
                if (intentos === 1 && tiempo < 9) ponerMensaje('¡Aviso! Espera a que se acerque y salta por encima.', 1.6);
                break;
            case 'embestida':
                if (Sonido.reyCarga) Sonido.reyCarga();
                // arranque de la carga: polvo en los pies y primeras líneas de velocidad
                Particulas.polvo(fx, jefe.x - jefe.dir * 20, jefe.y - 2, { n: 4, vx: -jefe.dir * 65, escala: 1.1 });
                for (let k = 0; k < 3; k++) {
                    Particulas.lineaVelocidad(fx, jefe.x + jefe.dir * azar(-30, 50), jefe.y - azar(16, 100), -jefe.dir);
                }
                break;
            case 'paso':
                pasoAlt = !pasoAlt;
                if (Sonido.reyPaso) Sonido.reyPaso(pasoAlt);
                // pisada pesada: polvo hacia atrás y una línea de velocidad
                Particulas.polvo(fx, jefe.x - jefe.dir * 20, jefe.y - 2, { n: 2, vx: -jefe.dir * 55, escala: 1.0 });
                Particulas.lineaVelocidad(fx, jefe.x + jefe.dir * azar(-20, 60), jefe.y - azar(14, 104), -jefe.dir);
                break;
            case 'finta':
                if (Sonido.reyFinta) Sonido.reyFinta();
                Particulas.polvo(fx, jefe.x, jefe.y - 2, { n: 2, escala: 0.7 });
                Particulas.polvo(fx, jefe.x + jefe.dir * 20, jefe.y - 100, { n: 2, vy: -26, vx: jefe.dir * 18, escala: 0.7 });
                ponerMensaje('¡Finta! Era un amago: no saltes.', 1.7);
                break;
            case 'estrellada':
                shake = Math.max(shake, 11); freeze = Math.max(freeze, 2); flash = Math.max(flash, 1);
                if (Sonido.reyEstrella) Sonido.reyEstrella();
                // impacto contra los pinchos: polvo, chispas, astillas y estrellas orbitando la corona
                Particulas.polvo(fx, jefe.x + jefe.dir * 16, jefe.y - 2, { n: 6, vx: -jefe.dir * 40, escala: 1.25 });
                Particulas.chispasImpacto(fx, jefe.x + jefe.dir * 26, jefe.y - 54, -jefe.dir, { n: 9 });
                Particulas.astillas(fx, jefe.x + jefe.dir * 20, jefe.y - 40, 5, { dir: -jefe.dir });
                Particulas.estrellasOrbitales(fx, jefe.x, jefe.y - 96, {
                    n: 4, rx: 50, ry: 15, dur: CFG_LANCERO.ESTRELLADO - 0.05, sigue: true, dy: -96
                });
                break;
            case 'golpe':
                if (Sonido.reyAturdido) Sonido.reyAturdido();
                ponerMensaje(`¡Estrellado! Vida del rey: ${e.vida}/5`, 1.9);
                break;
            case 'enojo':
                shake = Math.max(shake, 8); flash = Math.max(flash, 0.6);
                if (Sonido.reyEnojo) Sonido.reyEnojo();
                Particulas.polvo(fx, jefe.x, jefe.y - 2, { n: 8, escala: 1.5 });
                Particulas.chispasImpacto(fx, jefe.x, jefe.y - 50, 1, { n: 6 });
                Particulas.chispasImpacto(fx, jefe.x, jefe.y - 50, -1, { n: 6 });
                ponerMensaje('¡Se enojó! Corona chueca, embiste más rápido y a veces finta.', 2.6);
                break;
            case 'derrota':
                flash = Math.max(flash, 0.45);
                Particulas.polvo(fx, jefe.x, jefe.y - 2, { n: 7, escala: 1.35 });
                Particulas.astillas(fx, jefe.x, jefe.y - 26, 4, { dir: 1 });
                if (Sonido.reyDerrota) Sonido.reyDerrota();
                break;
            default:
                break;
            }
        }
    }

    function danar(dir, porPinchos) {
        if (invuln > 0) return;
        lives -= 1; invuln = 1.2; shake = 8; freeze = 3;
        p.vx = dir * 200; p.vy = -160;
        if (Sonido.slimeDano) Sonido.slimeDano();
        if (lives <= 0) {
            const tipo = jefe.tipo;
            reiniciar(tipo);
            intentos += 1;
            ponerMensaje('El jefe te venció. Arena reiniciada.', 2.6);
        } else if (porPinchos) {
            ponerMensaje('¡Cuidado con los pinchos de las paredes!', 1.8);
        }
    }

    // --- Actualización -------------------------------------------------------
    function update() {
        if (invuln > 0) invuln -= C.DT;
        tiempo += C.DT;
        if (msgT > 0) msgT -= C.DT;
        const input = {
            left: keys.has('ArrowLeft') || keys.has('KeyA'),
            right: keys.has('ArrowRight') || keys.has('KeyD'),
            up: keys.has('ArrowUp') || keys.has('KeyW'),
            down: keys.has('ArrowDown') || keys.has('KeyS'),
            jump: keys.has('Space') || keys.has('KeyZ'),
            dash: keys.has('KeyX')
        };
        const vyAntes = p.vy, dashAntes = p.dashTime;
        step(p, input, solido);
        if (Sonido.slimeSalto && vyAntes >= -30 && p.vy < -150) Sonido.slimeSalto();
        if (Sonido.slimeDash && dashAntes <= 0 && p.dashTime > 0) Sonido.slimeDash();
        actualizarJefe(jefe, p, C.DT, solido);
        if (jefe.eventos && jefe.eventos.length) procesarEventos(jefe.eventos);
        // Daño por contacto con el cuerpo del rey (T1-05)
        if (tocaJefe(jefe, p) && invuln <= 0 && p.dashTime <= 0) {
            danar(p.x < jefe.x ? -1 : 1, false);
        }
        // Pinchos laterales de la arena del Rey Lancero
        if (jefe.tipo === 'lancero' && invuln <= 0 && p.dashTime <= 0 && tocaPinchos(arena, p.x, p.y)) {
            const izq = p.x < 400;
            p.x = izq ? 38 + 16 : 762 - 16;
            danar(izq ? 1 : -1, true);
        }
        // T1-07: efectos continuos del Rey Lancero (polvo de pisadas, líneas de velocidad)
        if (jefe.tipo === 'lancero') {
            polvoT -= C.DT; lineaT -= C.DT;
            if (jefe.estado === 'embestida') {
                if (lineaT <= 0) {
                    lineaT = 0.05;
                    Particulas.lineaVelocidad(fx, jefe.x + jefe.dir * azar(-50, 70), jefe.y - azar(14, 104), -jefe.dir);
                    if (Math.random() < 0.5) Particulas.lineaVelocidad(fx, jefe.x + jefe.dir * azar(-70, 40), jefe.y - azar(14, 104), -jefe.dir);
                }
                if (polvoT <= 0) {
                    polvoT = 0.11;
                    Particulas.polvo(fx, jefe.x - jefe.dir * 22, jefe.y - 2, { n: 1, vx: -jefe.dir * 45, escala: 0.9 });
                }
            } else if (jefe.estado === 'aviso') {
                if (polvoT <= 0) {
                    polvoT = 0.13;
                    Particulas.polvo(fx, jefe.x + jefe.dir * (32 + azar(-4, 8)), jefe.y - 3, { n: 1, vx: jefe.dir * 24, escala: 0.72 });
                }
            } else if (jefe.estado === 'patrulla' || jefe.estado === 'vuelve') {
                if (polvoT <= 0) {
                    polvoT = jefe.estado === 'vuelve' ? 0.24 : 0.36;
                    Particulas.polvo(fx, jefe.x - jefe.dir * (14 + azar(0, 6)), jefe.y - 1, { n: 1, vx: -jefe.dir * 10, escala: 0.62 });
                }
            }
        }
        Particulas.actualizarParticulas(fx, C.DT, { x: jefe.x, y: jefe.y });
        flash = Math.max(0, flash - C.DT * 3.4);
        shake = Math.max(0, shake - 0.4);
        // Caer fuera de la arena: reinicio limpio
        if (p.y > H + 80) {
            repetirArena();
            ponerMensaje('Caíste fuera de la arena. Reiniciada.', 2.4);
            return;
        }
        if (jefe.victoria) {
            if (pisoCompletado) {
                // Pantalla de piso completado: se conserva el mensaje con Enter.
            } else if (enPiso) {
                esperaPiso += C.DT;
                mensaje = `¡${NOMBRES[jefe.tipo] || jefe.tipo} derrotado!`;
                if (esperaPiso >= 1.2) { esperaPiso = 0; siguienteDelPiso(); }
            } else {
                esperaPiso += C.DT;
                mensaje = `¡${NOMBRES[jefe.tipo] || jefe.tipo} derrotado! Pulsa R para repetir.`;
            }
        }
    }

    // --- Dibujo --------------------------------------------------------------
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

    function dibujarAntorcha(tx, ty, t) {
        const flick = Math.sin(t * 11 + tx) * 0.5 + Math.sin(t * 17 + tx * 0.7) * 0.5;
        const g = ctx.createRadialGradient(tx + 16, ty + 10, 2, tx + 16, ty + 10, 48 + flick * 4);
        g.addColorStop(0, 'rgba(255, 176, 66, 0.40)');
        g.addColorStop(1, 'rgba(255, 120, 30, 0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(tx + 16, ty + 10, 52, 0, Math.PI * 2); ctx.fill();
        if (tilesImg.complete && tilesImg.naturalWidth) ctx.drawImage(tilesImg, 64, 0, 32, 32, tx, ty, 32, 32);
        const fx = tx + 16, fy = ty + 5;
        ctx.fillStyle = '#ff8a2a'; ctx.beginPath(); ctx.ellipse(fx + flick * 1.5, fy - 5, 4.2, 7 + flick, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd35c'; ctx.beginPath(); ctx.ellipse(fx + flick, fy - 4, 2.3, 4 + flick * 0.6, 0, 0, Math.PI * 2); ctx.fill();
    }

    function dibujarPinchos(t) {
        // T1-02: tiles de pared con pinchos (48x48, 2 cuadros: normal / destello) de pared_pinchos.png.
        // La arena de pinchos ocupa y=300..390: dos tiles apilados (300..396; el suelo tapa el borde inferior).
        if (paredImg.complete && paredImg.naturalWidth) {
            const cuadro = (t % 2.2) < 0.22 ? 1 : 0;
            const cuadroDer = ((t + 1.1) % 2.2) < 0.22 ? 1 : 0;
            // pared izquierda: los pinchos apuntan a la derecha, tal cual el tile
            for (let k = 0; k < 2; k++) ctx.drawImage(paredImg, cuadro * 48, 0, 48, 48, 0, 300 + k * 48, 48, 48);
            // pared derecha: el mismo tile volteado en horizontal
            ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1);
            for (let k = 0; k < 2; k++) ctx.drawImage(paredImg, cuadroDer * 48, 0, 48, 48, 0, 300 + k * 48, 48, 48);
            ctx.restore();
            return;
        }
        // Respaldo vectorial si la imagen aún no ha cargado
        ctx.fillStyle = '#1d1c28'; ctx.fillRect(0, 296, 10, 94); ctx.fillRect(790, 296, 10, 94);
        const filas = [314, 338, 362, 386];
        for (const cy of filas) {
            for (const lado of [0, 1]) {
                const base = lado === 0 ? 8 : 792;
                const tip = lado === 0 ? 41 : 759;
                ctx.fillStyle = '#565c75';
                ctx.beginPath(); ctx.moveTo(base, cy - 9); ctx.lineTo(tip, cy); ctx.lineTo(base, cy + 9); ctx.closePath(); ctx.fill();
                ctx.strokeStyle = '#22243a'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.moveTo(base, cy - 9); ctx.lineTo(tip, cy); ctx.lineTo(base, cy + 9); ctx.closePath(); ctx.stroke();
            }
        }
    }

    function dibujarTelaranas() {
        const esquina = (ox, oy, sx, sy) => {
            ctx.save(); ctx.translate(ox, oy); ctx.scale(sx, sy);
            const angs = [0.18, 0.55, 0.95, 1.38];
            ctx.strokeStyle = 'rgba(226, 232, 244, 0.36)'; ctx.lineWidth = 1.1;
            for (const a of angs) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 62, Math.sin(a) * 62); ctx.stroke(); }
            for (const r of [20, 32, 44, 55]) {
                ctx.beginPath();
                for (let k = 0; k < angs.length; k++) {
                    const x = Math.cos(angs[k]) * r, y = Math.sin(angs[k]) * r;
                    if (k === 0) ctx.moveTo(x, y);
                    else { const am = (angs[k - 1] + angs[k]) / 2; ctx.quadraticCurveTo(Math.cos(am) * r * 0.86, Math.sin(am) * r * 0.86, x, y); }
                }
                ctx.stroke();
            }
            ctx.restore();
        };
        esquina(0, H, 1, -1);
        esquina(W, H, -1, -1);
    }

    function dibujarArena(t) {
        ctx.fillStyle = '#1c2236'; ctx.fillRect(0, 0, W, H);
        if (!(tilesImg.complete && tilesImg.naturalWidth)) {
            ctx.fillStyle = '#565061'; ctx.fillRect(0, 0, W, 390);
            ctx.fillStyle = '#6d5a4c'; ctx.fillRect(0, 390, W, 60);
            ctx.fillStyle = '#9aa3b8'; ctx.fillRect(0, 300, 38, 90); ctx.fillRect(762, 300, 38, 90);
            return;
        }
        const T = (idx, x, y, w = 32, h = 32) => ctx.drawImage(tilesImg, idx * 32, 0, 32, 32, x, y, w, h);
        // muro de ladrillo
        for (let y = 0; y < 390; y += 32) for (let x = 0; x < 800; x += 32) T(0, x, y);
        ctx.fillStyle = 'rgba(16, 20, 38, 0.38)'; ctx.fillRect(0, 0, 800, 390);
        // columnas
        for (const cx of [104, 292, 508, 696]) for (let y = 0; y < 390; y += 32) T(1, cx, y);
        // estandartes con corona
        for (const bx of [166, 414, 604]) {
            ctx.fillStyle = 'rgba(20, 16, 24, 0.55)'; ctx.fillRect(bx + 6, 56, 32, 4);
            T(3, bx, 60, 44, 44);
        }
        // antorchas
        for (const tx of [236, 466, 676]) dibujarAntorcha(tx, 96, t);
        // pinchos de las paredes
        dibujarPinchos(t);
        // suelo de piedra
        for (let y = 390; y < 450; y += 32) for (let x = 0; x < 800; x += 32) T(5, x, y);
        ctx.fillStyle = 'rgba(255, 228, 190, 0.14)'; ctx.fillRect(0, 390, 800, 3);
        ctx.fillStyle = 'rgba(10, 10, 18, 0.32)'; ctx.fillRect(0, 393, 800, 4);
        // telarañas en las esquinas inferiores
        dibujarTelaranas();
    }

    function frameRey(estado, estadoT) {
        const clave = ANIM_ESTADO[estado] || 'patrulla';
        const a = REY.anim[clave];
        let f = Math.floor(Math.max(0, estadoT) * a.fps);
        f = a.bucle ? (f % a.n) : Math.min(a.n - 1, f);
        return { fila: a.fila, col: f };
    }

    function dibujarRey() {
        const s = REY.escala;
        if (reyImg.complete && reyImg.naturalWidth) {
            const { fila, col } = frameRey(jefe.estado, jefe.estadoT);
            ctx.save();
            ctx.translate(jefe.x, jefe.y);
            if (jefe.dir < 0) ctx.scale(-1, 1);
            ctx.drawImage(reyImg, col * REY.cuadro.w, fila * REY.cuadro.h, REY.cuadro.w, REY.cuadro.h,
                -REY.ancla.x * s, -REY.ancla.y * s, REY.cuadro.w * s, REY.cuadro.h * s);
            ctx.restore();
            return;
        }
        // Respaldo sin imagen: bloque rojo con corona
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(jefe.x, jefe.y + 2, 40, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ea4c4c'; ctx.fillRect(jefe.x - 30, jefe.y - 64, 60, 60);
        ctx.fillStyle = '#f6ba3c'; ctx.fillRect(jefe.x - 20, jefe.y - 78, 40, 14);
    }

    function dibujarJefeDummy() {
        if (!jefe.activo) return;
        const bx = Math.round(jefe.x), by = Math.round(jefe.y);
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(bx, by + 2, 44, 8, 0, 0, Math.PI * 2); ctx.fill();
        if (slimeImg.complete && slimeImg.naturalWidth) {
            ctx.save();
            if (p.x < jefe.x) { ctx.translate(bx, 0); ctx.scale(-1, 1); ctx.translate(-bx, 0); }
            ctx.drawImage(slimeImg, 0, paletaIdx * 48, 48, 48, bx - 48, by - 96 + (Math.sin(tiempo * 3) > 0 ? 2 : 0), 96, 96);
            ctx.restore();
        } else { ctx.fillStyle = '#2e8c54'; ctx.fillRect(bx - 40, by - 80, 80, 80); }
    }

    function dibujarJugador() {
        // sombra bajo el slime
        if (p.onGround) {
            ctx.fillStyle = 'rgba(10, 12, 22, 0.22)';
            ctx.beginPath(); ctx.ellipse(Math.round(p.x), Math.round(p.y) + 1, 15, 4, 0, 0, Math.PI * 2); ctx.fill();
        }
        const cx = Math.round(p.x), cy = Math.round(p.y);
        let f = 0;
        if (p.dashTime > 0) f = 8; else if (!p.onGround) f = p.vy < 0 ? 6 : 7; else if (Math.abs(p.vx) > 12) f = 2 + (Math.floor(tiempo / 0.09) % 4); else f = Math.floor(tiempo / 0.48) % 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(p.facing < 0 ? -1 : 1, 1);
        // parpadeo translúcido durante la invulnerabilidad
        if (invuln > 0 && Math.floor(tiempo * 20) % 2 === 0) ctx.globalAlpha = 0.4;
        if (slimeImg.complete && slimeImg.naturalWidth) {
            ctx.drawImage(slimeImg, f * 48, paletaIdx * 48, 48, 48, -24, -46, 48, 48);
        } else { ctx.fillStyle = '#1b2a3a'; ctx.fillRect(-8, -16, 16, 16); }
        ctx.restore();
    }

    function dibujarFondoPrueba() {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#7fb6de'); g.addColorStop(1, '#d9eef7');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#a8d5c8'; ctx.beginPath(); ctx.ellipse(640, 430, 300, 150, 0, Math.PI, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8cc4a8'; ctx.beginPath(); ctx.ellipse(120, 440, 260, 110, 0, Math.PI, Math.PI * 2); ctx.fill();
    }

    function dibujarHUD() {
        const info = infoJefe(jefe);
        const esRey = jefe.tipo === 'lancero';
        // barra superior estilo concepto: Jefe / nombre / vida / intentos / tiempo / vidas
        ctx.fillStyle = 'rgba(40, 48, 68, 0.90)'; ctx.fillRect(0, 0, W, 34);
        ctx.fillStyle = 'rgba(255,255,255,0.09)'; ctx.fillRect(0, 33, W, 1);
        ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
        const y = 18;
        let x = 14;
        const texto = (str, color, font, sep = 14) => {
            ctx.fillStyle = color; ctx.font = font; ctx.fillText(str, x, y); x += ctx.measureText(str).width + sep;
        };
        const fBold15 = 'bold 15px system-ui, sans-serif';
        const fBold13 = 'bold 13px system-ui, sans-serif';
        const f13 = '13px system-ui, sans-serif';
        const num = enPiso ? `${CADENA.indexOf(jefe.tipo) + 1}/5` : '1/1';
        texto(`Jefe ${num}`, '#f2f5fb', fBold15, 16);
        texto((NOMBRES[jefe.tipo] || jefe.tipo).toUpperCase(), esRey && info.fase >= 2 ? '#ff9a78' : '#ffe066', fBold15, 18);
        texto('vida:', '#dfe6f4', fBold13, 8);
        const max = info.vidaMax || 3;
        const bw = 12, bh = 12, gap = 4;
        for (let k = 0; k < max; k++) {
            const lleno = k < info.vida;
            ctx.fillStyle = lleno ? (esRey && info.fase >= 2 ? '#ffb199' : '#e8edf8') : 'rgba(255,255,255,0.16)';
            ctx.fillRect(x + k * (bw + gap), y - bh / 2, bw, bh);
            if (lleno) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(x + k * (bw + gap), y - bh / 2, bw, 3); }
        }
        x += max * (bw + gap) + 8;
        texto(`${info.vida}/${max}`, '#dfe6f4', fBold13, 18);
        texto(`intentos: ${intentos}`, '#c7d0e2', fBold13, 16);
        texto(`t: ${tiempo.toFixed(1)} s`, '#c7d0e2', fBold13, 16);
        ctx.fillStyle = '#ff6b6b'; ctx.font = fBold15;
        ctx.fillText('♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives)), x, y);
        ctx.fillStyle = '#e8eefc'; ctx.font = fBold13; ctx.textAlign = 'right';
        ctx.fillText('R reiniciar', W - 14, y);
        // barra fina inferior: vida restante del jefe (como el concepto)
        const bx0 = W / 2 - 110, by0 = H - 7, bwid = 220;
        ctx.fillStyle = 'rgba(16, 22, 36, 0.55)'; ctx.fillRect(bx0, by0, bwid, 3);
        ctx.fillStyle = info.fase >= 2 ? '#ff9a78' : '#7fb6ff';
        ctx.fillRect(bx0, by0, bwid * (info.vida / max), 3);
        ctx.fillStyle = '#ffd166'; ctx.fillRect(bx0 + bwid * (info.vida / max) - 1.5, by0 - 2, 3, 7);
        // mensaje inferior
        if (mensaje && msgT > 0) {
            ctx.font = fBold13; ctx.textAlign = 'center';
            const tw = ctx.measureText(mensaje).width;
            const bx = W / 2 - tw / 2 - 14, by = H - 62;
            ctx.fillStyle = 'rgba(16, 22, 38, 0.76)'; ctx.fillRect(bx, by, tw + 28, 26);
            ctx.fillStyle = '#f4f7fc'; ctx.fillText(mensaje, W / 2, by + 14);
        }
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }

    // T1-07: dibujo de las partículas (polvo, líneas de velocidad, chispas, astillas y estrellas)
    function dibujarParticulas() {
        for (const p of fx.items) {
            const t = Math.min(1, p.vida / p.dur);
            if (p.tipo === 'polvo') {
                const a = (1 - t) * 0.5;
                ctx.fillStyle = `rgba(226, 220, 208, ${a.toFixed(3)})`;
                ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = `rgba(255, 252, 244, ${(a * 0.55).toFixed(3)})`;
                ctx.beginPath(); ctx.arc(p.x - p.r * 0.22, p.y - p.r * 0.26, p.r * 0.55, 0, Math.PI * 2); ctx.fill();
            } else if (p.tipo === 'linea') {
                const a = (1 - t) * 0.62;
                ctx.strokeStyle = `rgba(238, 244, 252, ${a.toFixed(3)})`;
                ctx.lineWidth = p.grosor; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(p.x - p.largo / 2, p.y); ctx.lineTo(p.x + p.largo / 2, p.y); ctx.stroke();
                ctx.lineCap = 'butt';
            } else if (p.tipo === 'chispa') {
                const a = 1 - t;
                const long = Math.hypot(p.vx, p.vy) || 1;
                ctx.strokeStyle = `rgba(255, 224, 120, ${(a * 0.95).toFixed(3)})`;
                ctx.lineWidth = 2.4; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx / long * p.largo, p.y - p.vy / long * p.largo); ctx.stroke();
                ctx.lineCap = 'butt';
            } else if (p.tipo === 'astilla') {
                ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
                ctx.fillStyle = p.color === 'madera' ? '#a0683a' : '#8f95a8';
                ctx.fillRect(-p.tam / 2, -p.tam / 3, p.tam, p.tam * 0.66);
                ctx.strokeStyle = 'rgba(30, 32, 46, 0.85)'; ctx.lineWidth = 1.2;
                ctx.strokeRect(-p.tam / 2, -p.tam / 3, p.tam, p.tam * 0.66);
                ctx.restore();
            } else if (p.tipo === 'estrella') {
                const pos = Particulas.posicionEstrella(p);
                const alpha = t > 0.8 ? (1 - t) / 0.2 : 1;
                ctx.save(); ctx.globalAlpha = Math.max(0, alpha);
                const pts = Particulas.puntosEstrella(pos.x, pos.y, pos.r, pos.giro);
                ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
                for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
                ctx.closePath();
                ctx.fillStyle = '#ffd64e'; ctx.fill();
                ctx.strokeStyle = '#844c14'; ctx.lineWidth = 1.6; ctx.stroke();
                ctx.fillStyle = '#fff4b4'; ctx.beginPath(); ctx.arc(pos.x, pos.y, pos.r * 0.22, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }
        }
    }

    // T1-12: bocadillo "¡JA!" para que la finta se entienda a la primera
    function dibujarFinta() {
        if (jefe.tipo !== 'lancero' || jefe.estado !== 'finta') return;
        const bob = Math.abs(Math.sin(jefe.estadoT * 18)) * 5;
        const x = jefe.x + jefe.dir * 16;
        const y = jefe.y - 128 - bob;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(jefe.dir * 0.1);
        ctx.font = 'italic bold 22px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 5; ctx.lineJoin = 'round';
        ctx.strokeStyle = '#3a1220'; ctx.strokeText('¡JA!', 0, 0);
        ctx.fillStyle = '#ffe066'; ctx.fillText('¡JA!', 0, 0);
        ctx.restore();
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }

    function draw() {
        ctx.clearRect(0, 0, W, H);
        const ox = shake ? (Math.random() - 0.5) * shake * 2 : 0;
        const oy = shake ? (Math.random() - 0.5) * shake * 2 : 0;
        ctx.save(); ctx.translate(ox, oy);
        if (jefe.tipo === 'lancero') {
            dibujarArena(tiempo);
            dibujarRey();
        } else {
            dibujarFondoPrueba();
            bloqueRect(arena.suelo);
            for (const pl of arena.plataformas || []) bloqueRect(pl);
            for (const pa of arena.paredes || []) bloqueRect(pa);
            dibujarJefeDummy();
        }
        dibujarJugador();
        dibujarParticulas();
        dibujarFinta();
        ctx.restore();
        if (flash > 0) {
            ctx.fillStyle = `rgba(255, 244, 214, ${(flash * 0.28).toFixed(3)})`;
            ctx.fillRect(0, 0, W, H);
        }
        dibujarHUD();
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
