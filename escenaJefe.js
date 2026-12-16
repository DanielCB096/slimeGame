// Modo jefe (T0-03 + T1-09): arena del castillo y pelea contra el Rey Lancero.
// Reutiliza controller.js, jefes.js, sonido.js, la hoja jefe_lancero.png y los tiles del castillo.
// El dummy de prueba sigue disponible con ?dummy=1 o __njJefe('dummy').
(() => {
    'use strict';
    const { C, createPlayer, step } = window.Controlador;
    const { ARENA_PRUEBA, ARENA_LANCERO, CFG_LANCERO, ARENA_LANZARROCAS, CFG_LANZARROCAS, ARENA_SALTARIN, CFG_SALTARIN, ARENA_GUARDIAN, CFG_GUARDIAN, ARENA_CAPITAN, CFG_CAPITAN, crearJefe, actualizarJefe, tocaJefe, tocaRoca, tocaAcido, tocaPinchos, estadoJefe, infoJefe, solidAtArena, solidAtEscalones, solidoJugadorCapitan, dardoGolpea, dardoGruesoGolpea, astillaGolpea, barrilGolpea, respawnCapitan, posEscalonCapitan } = window.Jefes;
    const Sonido = window.Sonido || {};
    const Particulas = window.Particulas;
    const { R: RUPERTO, crearLengua, dispararLengua, actualizarColgada: actualizarColgadaLengua, cuerpoColgando: cuerpoColgandoLengua, soltarLengua, cancelarLengua, actualizarLengua } = window.Ruperto;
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
    const reySinCoronaImg = new Image(); reySinCoronaImg.src = 'jefe_lancero_sin_corona.png'; // fila derrota sin corona (la corona cae aparte)
    const paredImg = new Image(); paredImg.src = 'pared_pinchos.png'; // T1-02: tiles 48x48 de pared con pinchos
    const madreImg = new Image(); madreImg.src = 'jefe_lanzarrocas.png'; // Jefe 2: 4 col x 6 filas de 112x112
    const rocaImg = new Image(); rocaImg.src = 'roca_gigante.png';      // 8 frames de 64x64
    const pilarImg = new Image(); pilarImg.src = 'pilar.png';           // 5 frames de 32x252
    const saltarinImg = new Image(); saltarinImg.src = 'jefe_saltarin.png'; // Jefe 3: 6 col x 7 filas de 96x96
    const techoImg = new Image(); techoImg.src = 'techo_pinchos.png';       // 2 frames de 48x48 (techo con pinchos)
    const guardianImg = new Image(); guardianImg.src = 'jefe_guardian.png'; // Jefe 4: 4 col x 5 filas de 144x144
    const valvulaImg = new Image(); valvulaImg.src = 'valvula.png';         // 4 frames de 48x48
    const capitanImg = new Image(); capitanImg.src = 'jefe_capitan.png';    // Jefe 5: 5 col x 7 filas de 96x96
    const dardosJefeImg = new Image(); dardosJefeImg.src = 'dardos_jefe.png'; // 6 frames de 48x48
    const brisaImg = new Image(); brisaImg.src = 'brisa.png';       // 10 frames de 48x48
    const rupertoImg = new Image(); rupertoImg.src = 'ruperto.png'; // 12 frames de 48x48
    const tulaImg = new Image(); tulaImg.src = 'tula.png';          // 13 frames de 48x48

    // Protagonistas seleccionables en las salas de jefe. Las cuatro opciones están disponibles
    // para probar cualquier jefe con cada personaje; la elección se guarda en localStorage.
    const CLAVE_PERSONAJE = 'slime-personaje';
    let personaje = 'slime';
    try {
        const g = localStorage.getItem(CLAVE_PERSONAJE);
        if (g === 'brisa' || g === 'ruperto' || g === 'tula') personaje = g;
    } catch (e) { /* sin localStorage */ }
    {
        const mp = location.search.match(/[?&]personaje=(brisa|ruperto|tula|slime)/);
        if (mp) personaje = mp[1];
    }
    const NOMBRES_PERSONAJE = { slime: 'Slime', brisa: 'Brisa', ruperto: 'Ruperto', tula: 'Tula' };
    const botonesPersonaje = {};
    function marcarBotonesPersonaje() {
        for (const k of ['slime', 'brisa', 'ruperto', 'tula']) {
            const b = botonesPersonaje[k];
            if (!b) continue;
            b.classList.toggle('activo', personaje === k);
            b.setAttribute('aria-pressed', personaje === k ? 'true' : 'false');
            if (k === 'brisa') b.title = 'Brisa, la murciélaga planeadora: mantén salto en el aire (P)';
            else if (k === 'ruperto') b.title = 'Ruperto, la rana de lengua-gancho: E/F dispara, ↑↓←→ apunta (P)';
            else if (k === 'tula') b.title = 'Tula, la tortuga del caparazón: abajo se protege de dardos y golpes (P)';
            else b.title = 'Slime, el equilibrado (P)';
        }
    }
    function elegirPersonaje(nombre) {
        if (!NOMBRES_PERSONAJE[nombre]) return false;
        personaje = nombre;
        if (p) { p.personaje = personaje; p.squashed = false; }
        caparazonRebote = 0;
        if (lenguaRuperto) cancelarLengua(lenguaRuperto);
        lenguaPrev = false; colgandoLengua = false; planeabaAntes = false;
        try { localStorage.setItem(CLAVE_PERSONAJE, personaje); } catch (e) { /* sin localStorage */ }
        marcarBotonesPersonaje();
        return true;
    }
    const ORDEN_PERSONAJES = ['slime', 'brisa', 'ruperto', 'tula'];
    function siguientePersonaje() {
        const i = ORDEN_PERSONAJES.indexOf(personaje);
        for (let k = 1; k <= ORDEN_PERSONAJES.length; k++) {
            const otro = ORDEN_PERSONAJES[(i + k) % ORDEN_PERSONAJES.length];
            if (otro) return otro;
        }
        return 'slime';
    }
    {
        const contP = document.getElementById('personajes');
        if (contP) {
            const etiquetaP = document.createElement('span');
            etiquetaP.textContent = 'Personaje:';
            contP.appendChild(etiquetaP);
            for (const [k, texto] of [['slime', 'Slime'], ['brisa', 'Brisa'], ['ruperto', 'Ruperto'], ['tula', 'Tula']]) {
                const b = document.createElement('button');
                b.type = 'button'; b.textContent = texto; b.dataset.personaje = k;
                b.addEventListener('click', () => { b.blur(); if (elegirPersonaje(k) && Sonido.checkpoint) Sonido.checkpoint(); });
                contP.appendChild(b); botonesPersonaje[k] = b;
            }
            marcarBotonesPersonaje();
        }
    }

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
    // Jefe 2: la Madre se dibuja a 0.78x para que la roca en alto quede por debajo del HUD.
    const ESCALA_MADRE = 0.78;
    // Jefe 3: hoja jefe_saltarin.png (6 columnas x 7 filas, cuadros 96x96, ancla pies (48, 90)).
    const SALTARIN = {
        cuadro: 96, ancla: { x: 48, y: 90 }, escala: 1.0,
        anim: {
            sigue: { fila: 0, n: 4, fps: 8, bucle: true },
            salta: { fila: 1, n: 2, fps: 12, bucle: true },
            cae: { fila: 2, n: 2, fps: 10, bucle: true },
            aterriza: { fila: 3, n: 3, fps: 12, bucle: false },
            pinchado: { fila: 4, n: 4, fps: 8, bucle: false },
            aturdido: { fila: 5, n: 2, fps: 6, bucle: true },
            derrota: { fila: 6, n: 6, fps: 3.4, bucle: false }
        }
    };

    // Jefe 4: hoja jefe_guardian.png (4 columnas x 5 filas, cuadros 144x144, ancla pies (72, 138)).
    const GUARDIAN = {
        escala: 1.28, atras: { x: 400, y: 448 },
        anim: {
            amenaza: { fila: 0, n: 4, fps: 6, bucle: true },
            sube: { fila: 1, n: 2, fps: 6, bucle: true },
            deb1: { fila: 2, n: 2, fps: 5, bucle: true },
            deb2: { fila: 3, n: 2, fps: 5, bucle: true },
            derrota: { fila: 4, n: 5, fps: 3.2, bucle: false }
        }
    };

    // Jefe 5: hoja jefe_capitan.png (5 columnas x 7 filas, cuadros 96x96, ancla pies (48, 90)).
    const CAPITAN = {
        cuadro: 96, ancla: { x: 48, y: 90 }, escala: 1.42,
        anim: {
            guardia: { fila: 0, n: 4, fps: 6, bucle: true },
            rafaga: { fila: 1, n: 3, fps: 12, bucle: true },
            doble: { fila: 2, n: 3, fps: 12, bucle: true },
            escalon: { fila: 3, n: 2, fps: 6, bucle: true },
            sinAire: { fila: 4, n: 4, fps: 6, bucle: true },
            recupera: { fila: 5, n: 2, fps: 8, bucle: false },
            derrota: { fila: 6, n: 5, fps: 12, bucle: false }
        }
    };

    const NOMBRES = { dummy: 'Jefe de prueba', lancero: 'Rey Lancero', lanzarrocas: 'Madre Lanzarrocas', saltarin: 'Saltarín Mayor', guardian: 'Guardián del Ácido', capitan: 'Capitán Cerbatana' };
    const CADENA = ['lancero', 'lanzarrocas', 'saltarin', 'guardian', 'capitan'];
    const NOMBRES_NIVEL = { 2: 'Colinas de la Pradera', 3: 'El Acantilado al Atardecer', 4: 'El Bosque Sombrío', 7: 'El Camino a la Fortaleza', 10: 'Cueva luminosa' };
    // Introducción cinematográfica de cada jefe (distinta de los títulos de nivel): más larga y con emblema propio.
    const INTRO_JEFE_DURACION = 2.4;
    const INTRO_JEFE = {
        lancero: { nombre: 'REY LANCERO', epiteto: 'El Rey de la Pradera', color: '#ff6b6b', claro: '#ffe3ad', mundo: 1 },
        lanzarrocas: { nombre: 'MADRE LANZARROCAS', epiteto: 'La Madre de las Rocas', color: '#b993ff', claro: '#f0e4ff', mundo: 1 },
        saltarin: { nombre: 'SALTARÍN MAYOR', epiteto: 'El Saltarín que copia tus saltos', color: '#ffb347', claro: '#fff0c2', mundo: 1 },
        guardian: { nombre: 'GUARDIÁN DEL ÁCIDO', epiteto: 'El Guardián que todo lo derrite', color: '#c17dff', claro: '#e8ffb0', mundo: 2 },
        capitan: { nombre: 'CAPITÁN CERBATANA', epiteto: 'El amo de las Torres y el Tejado', color: '#5ad8ca', claro: '#ffd7a8', mundo: 3 }
    };
    const nombreDerrotado = (tipo) => tipo === 'lanzarrocas' ? 'Madre Lanzarrocas derrotada' : `${NOMBRES[tipo] || tipo} derrotado`;
    const CLAVE_PISO = 'slime-jefes';
    // Modo historia: se entra desde un nivel (escenaJefe.html?jefe=...&historia=1&volver=N);
    // al vencer al jefe se vuelve a los niveles en el mapa N.
    const modoHistoria = /[?&]historia=1/.test(location.search);
    const mVolver = location.search.match(/[?&]volver=(\d+)/);
    const nivelVolver = mVolver ? parseInt(mVolver[1], 10) : 0;

    let p, jefe, arena, solido, lives, invuln, shake, freeze, tiempo, mensaje, msgT, esperaPiso;
    let lenguaRuperto = crearLengua(), lenguaPrev = false, colgandoLengua = false;
    let caparazonRebote = 0, planeabaAntes = false;
    let intentos = 1;
    let enPiso = false;
    let pisoCompletado = false;
    let saliendo = false;
    // Final de jefe: teatro de derrota (~2 s) y después panel compacto con botones (como en los niveles).
    const PANEL_JEFE_RETARDO = 2.0, PANEL_JEFE_ENTRADA = 0.35, AUTO_AVANCE_JEFE = 8.0;
    let secuenciaActiva = false, victoriaT = 0, botonHoverJefe = null, coronaRey = null, camaraLenta = 0, remateVictoriaHecho = false;
    let botonesResultadoJefe = { siguiente: null, repetir: null };
    let introJefeActiva = false, introJefeT = 0;
    // T1-07: partículas, destello y temporizadores de efectos
    const fx = Particulas.crearSistema();
    let flash = 0, polvoT = 0, lineaT = 0, pasoAlt = false;
    let saltAturdido = 0; // T3-07: segundos que el Saltarín Mayor se ve mareado tras soltarse de los pinchos
    let acidSndT = 0, ambSndT = 0; // Jefe 4: temporizadores de los sonidos del ácido y del Guardián
    // Jefe 5: rampa/trampilla de retorno (sin teletransporte), sacudida de la jaula y reacción de los compañeros
    let capRampa = null, capShake = 0, capHurT = 0;
    let pausa = false; // hook de consola __njPausar para verificación y capturas

    // --- Piso de los jefes (T0-04) ----------------------------------------
    const leerPiso = () => { try { const d = JSON.parse(localStorage.getItem(CLAVE_PISO) || '{}'); return Array.isArray(d.derrotados) ? d.derrotados.filter((t) => CADENA.includes(t)) : []; } catch (e) { return []; } };
    const guardarPiso = (derrotados) => { try { localStorage.setItem(CLAVE_PISO, JSON.stringify({ derrotados })); } catch (e) { /* sin almacenamiento */ } };
    const jefePendiente = () => { const hechos = leerPiso(); return CADENA.find((t) => !hechos.includes(t)) || null; };

    function ponerMensaje(texto, dur = 1.8) { mensaje = texto; msgT = dur; }

    function volverANiveles() {
        if (saliendo) return;
        saliendo = true;
        location.href = nivelVolver > 0 ? `index.html?nivel=${nivelVolver}&personaje=${personaje}` : `index.html?personaje=${personaje}`;
    }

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
            ponerMensaje(`¡${nombreDerrotado(tipo)}! Siguiente: ${NOMBRES[siguiente] || siguiente}.`, 3.2);
        } else {
            // Piso completado: se queda la pantalla de derrota del último jefe y Enter vuelve a los niveles.
            enPiso = false;
            pisoCompletado = true;
            ponerMensaje('¡Piso de los jefes completado! Pulsa Enter para volver a los niveles.', 999);
        }
    }

    // Próximo jefe del Piso de los jefes si se da por derrotado el actual (null si era el último).
    function proximoDelPiso() {
        const hechos = leerPiso();
        if (jefe && !hechos.includes(jefe.tipo)) hechos.push(jefe.tipo);
        return CADENA.find((t) => !hechos.includes(t)) || null;
    }
    const resultadoJefeVisible = () => Boolean(jefe && jefe.victoria && secuenciaActiva && victoriaT >= PANEL_JEFE_RETARDO);
    const esCapitanFinal = () => Boolean(jefe && jefe.tipo === 'capitan' && modoHistoria && !enPiso);
    const haySiguienteJefe = () => enPiso ? Boolean(proximoDelPiso()) : Boolean(modoHistoria && (esCapitanFinal() || nivelVolver > 0));
    function textoProximoJefe() {
        if (enPiso) {
            const sig = proximoDelPiso();
            return sig ? `Siguiente: ${NOMBRES[sig] || sig}` : '¡Piso de los jefes completado!';
        }
        if (esCapitanFinal()) return 'Fin de la aventura';
        if (modoHistoria && nivelVolver > 0) return `Siguiente: ${NOMBRES_NIVEL[nivelVolver] || 'los niveles'}`;
        return 'Jefe derrotado';
    }
    function accionSiguienteJefe() {
        if (!jefe || !jefe.victoria || saliendo) return;
        if (enPiso) {
            const sig = proximoDelPiso();
            if (sig) { siguienteDelPiso(); return; }
            siguienteDelPiso(); // marca el último jefe y guarda el piso completado
            saliendo = true; location.href = 'inicio.html'; return;
        }
        if (esCapitanFinal()) {
            if (window.Progreso) window.Progreso.marcarCompletado();
            saliendo = true; location.href = 'final.html'; return;
        }
        if (modoHistoria && nivelVolver > 0) { volverANiveles(); return; }
        saliendo = true; location.href = 'inicio.html';
    }

    // Al ganar, la barra del jefe queda vacía y los contadores cuadran con la derrota (nada de 4/5).
    function sincronizarHudJefeVictoria() {
        if (!jefe) return;
        if (jefe.tipo === 'lancero') { jefe.golpes = CFG_LANCERO.VIDA; jefe.vida = 0; }
        else if (jefe.tipo === 'lanzarrocas') { if (jefe.pilares) jefe.pilares.forEach((pl) => { pl.vida = 0; }); jefe.vida = 0; jefe.golpes = jefe.vidaMax || 0; }
        else if (jefe.tipo === 'saltarin') { jefe.pinchazos = CFG_SALTARIN.VIDAS; jefe.vida = 0; jefe.golpes = jefe.vidaMax || CFG_SALTARIN.VIDAS; }
        else if (jefe.tipo === 'guardian') { jefe.prensadas = CFG_GUARDIAN.VIDAS; if (jefe.valvulas) jefe.valvulas.forEach((v) => { v.estado = 'prensa'; }); jefe.vida = 0; jefe.golpes = jefe.vidaMax || CFG_GUARDIAN.VIDAS; }
        else if (jefe.tipo === 'capitan') { jefe.avances = CFG_CAPITAN.AVANCES; jefe.vida = 0; jefe.golpes = jefe.vidaMax || CFG_CAPITAN.AVANCES; }
        else if (jefe.vida != null) jefe.vida = 0;
    }
    // El slime celebra en el centro de la arena (posición solo visual: la física no se toca).
    function centroFestejoJefe() {
        if (jefe && jefe.tipo === 'guardian') return { x: 435, y: 300 };
        if (jefe && jefe.tipo === 'capitan') return { x: 480, y: 390 };
        return { x: W / 2, y: arena && arena.suelo ? arena.suelo.y : 390 };
    }
    function datosFestejoJugador() {
        const centro = centroFestejoJefe();
        const k = Math.max(0, Math.min(1, victoriaT / 0.35));
        const ease = k * k * (3 - 2 * k);
        const x = p.x + (centro.x - p.x) * ease;
        const y = p.y + (centro.y - p.y) * ease;
        const fase = Math.max(0, victoriaT - 0.35);
        const salto = Math.abs(Math.sin(fase * 6.2)) * 24;
        return { x, y, salto, fase, k };
    }
    function crearCoronaRey() {
        if (!jefe || jefe.tipo !== 'lancero') return;
        const localX = (91 - 150) * 0.62, localY = (121 - 214) * 0.62;
        const dir = jefe.dir || 1;
        coronaRey = {
            x: jefe.x + (dir < 0 ? -localX : localX), y: jefe.y + localY,
            vx: 0, vy: 0, rot: 0.32 * dir, vr: 0,
            cayendo: false, rebotes: 1, enSuelo: false, suelo: jefe.y - 3, dir
        };
    }
    function actualizarCoronaRey(dt) {
        const c = coronaRey;
        if (!c) return;
        if (!c.cayendo) {
            if (jefe.victoria && victoriaT >= 0.35) {
                c.cayendo = true;
                c.vx = -c.dir * 86; c.vy = -42; c.vr = -c.dir * 6.5;
            }
            return;
        }
        if (c.enSuelo) {
            c.x += c.vx * dt;
            c.vx *= Math.max(0, 1 - 1.15 * dt);
            if (Math.abs(c.vx) < 5) c.vx = 0;
            c.rot += c.vx * dt / 9;
        } else {
            c.vy += 640 * dt;
            c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
            if (c.y >= c.suelo) {
                c.y = c.suelo;
                if (c.rebotes > 0 && c.vy > 70) {
                    c.vy = -c.vy * 0.33; c.vx *= 0.74; c.rebotes -= 1; c.vr = c.vx * 0.18;
                } else {
                    c.enSuelo = true; c.vy = 0;
                    if (Math.abs(c.vx) < 24) c.vx = -c.dir * 46;
                    c.vx *= 0.9;
                }
            }
        }
        if (c.x < 48) { c.x = 48; c.vx = Math.abs(c.vx) * 0.45; }
        if (c.x > W - 48) { c.x = W - 48; c.vx = -Math.abs(c.vx) * 0.45; }
    }
    // Arranca el teatro de derrota: cámara lenta breve, impacto, barra vacía, confeti de estrellas y festejo.
    function iniciarSecuenciaVictoria() {
        if (secuenciaActiva) return;
        secuenciaActiva = true; victoriaT = 0;
        mensaje = ''; msgT = 0;
        sincronizarHudJefeVictoria();
        if (lenguaRuperto && lenguaRuperto.estado === 'enganchado') { cancelarLengua(lenguaRuperto); lenguaRuperto.enfriar = 0.25; }
        colgandoLengua = false; lenguaPrev = false;
        camaraLenta = 0.3;
        flash = Math.max(flash, 0.65);
        shake = Math.max(shake, 7);
        const bx = Math.max(60, Math.min(W - 60, jefe.x || 400));
        const by = Math.max(70, Math.min(H - 70, (jefe.y || 390) - 70));
        Particulas.estrellasOrbitales(fx, bx, by, { n: 5, rx: 62, ry: 18, dur: 2.2 });
        const cf = centroFestejoJefe();
        Particulas.estrellasOrbitales(fx, cf.x, cf.y - 26, { n: 4, rx: 36, ry: 12, dur: 2.2 });
        // Teatro propio de cada jefe en el golpe final.
        if (jefe.tipo === 'lanzarrocas') {
            Particulas.polvo(fx, 520, 384, { n: 14, escala: 1.8 });
            Particulas.astillas(fx, 520, 300, 8, { dir: 1 });
        } else if (jefe.tipo === 'saltarin') {
            Particulas.polvo(fx, jefe.x, 388, { n: 12, escala: 1.6 });
            Particulas.estrellasOrbitales(fx, jefe.x, 340, { n: 5, rx: 46, ry: 14, dur: 2.0 });
        } else if (jefe.tipo === 'guardian') {
            Particulas.polvo(fx, 400, 420, { n: 10, escala: 1.5 });
        } else if (jefe.tipo === 'capitan') {
            Particulas.polvo(fx, 720, 190, { n: 10, vx: -30, escala: 1.4 });
            Particulas.polvo(fx, 720, 190, { n: 10, vx: 30, escala: 1.4 });
        }
    }
    // Remate al confirmarse la victoria (cuando termina la animación de derrota de cada jefe).
    function remateVictoriaJefe() {
        if (remateVictoriaHecho) return;
        remateVictoriaHecho = true;
        if (jefe.tipo === 'lanzarrocas') {
            shake = Math.max(shake, 8); flash = Math.max(flash, 0.35);
            Particulas.polvo(fx, 520, 382, { n: 16, escala: 2.0 });
            Particulas.astillas(fx, 520, 376, 8, { dir: 1 });
            Particulas.estrellasOrbitales(fx, 520, 320, { n: 5, rx: 70, ry: 16, dur: 1.6 });
        } else if (jefe.tipo === 'guardian') {
            shake = Math.max(shake, 5);
            Particulas.polvo(fx, 400, 438, { n: 12, escala: 1.6 });
            Particulas.estrellasOrbitales(fx, 400, 390, { n: 5, rx: 90, ry: 18, dur: 1.6 });
        } else if (jefe.tipo === 'capitan') {
            flash = Math.max(flash, 0.3); shake = Math.max(shake, 6);
            Particulas.estrellasOrbitales(fx, 720, 130, { n: 5, rx: 54, ry: 14, dur: 1.8 });
        } else if (jefe.tipo === 'saltarin') {
            shake = Math.max(shake, 6);
            Particulas.estrellasOrbitales(fx, jefe.x, 350, { n: 5, rx: 46, ry: 12, dur: 1.6 });
        }
    }

    // --- Reinicio de arena ---------------------------------------------------
    function reiniciar(tipo = 'lancero', conIntro = true) {
        arena = tipo === 'lancero' ? ARENA_LANCERO : (tipo === 'lanzarrocas' ? ARENA_LANZARROCAS : (tipo === 'saltarin' ? ARENA_SALTARIN : (tipo === 'guardian' ? ARENA_GUARDIAN : (tipo === 'capitan' ? ARENA_CAPITAN : ARENA_PRUEBA))));
        jefe = crearJefe(tipo, arena);
        const baseSolido = solidAtArena(arena);
        solido = tipo === 'capitan'
            ? (x, y) => solidoJugadorCapitan(jefe, x, y, Boolean(p && p.vy < 0), p && p.y)
            : (x, y) => baseSolido(x, y) || solidAtEscalones(jefe, x, y);
        p = createPlayer(arena.spawn.x, arena.spawn.y, personaje);
        lenguaRuperto = crearLengua(); lenguaPrev = false; colgandoLengua = false;
        caparazonRebote = 0; planeabaAntes = false;
        if (tipo === 'dummy') { jefe.x = 420; jefe.y = arena.suelo.y; }
        lives = 3; invuln = 0; shake = 0; freeze = 0; tiempo = 0; esperaPiso = 0; saliendo = false;
        pisoCompletado = false;
        secuenciaActiva = false; victoriaT = 0; botonHoverJefe = null; coronaRey = null; camaraLenta = 0; remateVictoriaHecho = false;
        botonesResultadoJefe = { siguiente: null, repetir: null };
        introJefeT = 0; introJefeActiva = Boolean(conIntro) && tipo !== 'dummy';
        cv.style.cursor = 'default';
        capRampa = null; capShake = 0; capHurT = 0; acidSndT = 0; ambSndT = 0;
        Particulas.limpiar(fx); flash = 0; polvoT = 0; lineaT = 0; pasoAlt = false; saltAturdido = 0;
        mensaje = ''; msgT = 0;
        // Jefe 5: HUD mínimo para el jugador y sin controles/parámetros permanentes en pantalla
        document.body.classList.toggle('modo-capitan', tipo === 'capitan');
        const controles = document.getElementById('controles');
        if (controles) controles.style.display = tipo === 'capitan' ? 'none' : '';
        marcarBotonesPersonaje();
        if (tipo === 'lancero') ponerMensaje('Cuando embista, espera a que se acerque y salta por encima.', 4.5);
        else if (tipo === 'dummy') ponerMensaje('Jefe de prueba: aún no ataca. Acércate para ver su contacto.', 3.5);
        else if (tipo === 'lanzarrocas') ponerMensaje('Ponte junto a un pilar para que las rocas lo golpeen.', 4.8);
        else if (tipo === 'saltarin') ponerMensaje('Copia tus saltos: llévalo bajo los pinchos del techo y salta allí.', 4.8);
        else if (tipo === 'guardian') ponerMensaje('Cae encima de las 3 válvulas con el movimiento hacia abajo; el ácido sube.', 5.2);
        else if (tipo === 'capitan') {
            document.title = 'SlimeRun — El Capitán Cerbatana';
            ponerMensaje('¡El Capitán se ríe! Cuando se quede sin aire, sube por los dardos y tira de la palanca.', CFG_CAPITAN.INTRO);
        }
    }
    function repetirArena() {
        const tipo = jefe.tipo;
        intentos += 1;
        reiniciar(tipo, false); // al reintentar no se repite la intro del jefe
    }
    // Devuelve al slime al suelo por la trampilla/rampa (movimiento continuo, nunca teletransporte)
    function iniciarRampaCapitan() {
        const destinoX = Math.max(185, Math.min(285, p.x - 55));
        capRampa = { t: 0, dur: 0.65, x0: p.x, y0: p.y, x1: destinoX, y1: arena.suelo.y };
        p.vx = 165; p.vy = 130; p.dashTime = 0; p.squashed = false;
    }

    // Arranque: sin parámetros, Rey Lancero libre; ?piso=1, Piso de los jefes; ?dummy=1, jefe de prueba.
    intentos = 1;
    reiniciar('lancero');
    if (/[?&]piso=1/.test(location.search)) iniciarPiso();
    else if (/[?&]dummy=1/.test(location.search)) { enPiso = false; intentos = 1; reiniciar('dummy'); }
    else {
        const mJefe = location.search.match(/[?&]jefe=([a-z]+)/);
        if (mJefe && CADENA.includes(mJefe[1])) { enPiso = false; intentos = 1; reiniciar(mJefe[1]); }
    }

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
    window.__njGanar = () => {
        if (!jefe.victoria) {
            jefe.victoria = true;
            iniciarSecuenciaVictoria();
            if (jefe.tipo === 'lancero' && !coronaRey) crearCoronaRey();
        }
        return estadoJefe(jefe);
    };
    window.__njIr = (x, y) => { p.x = x; p.y = y; p.vx = 0; p.vy = 0; };
    window.__njEstado = () => ({
        jugador: { x: p.x, y: p.y, vx: p.vx, vy: p.vy, vidas: lives, onGround: p.onGround, squashed: Boolean(p.squashed), invuln: Math.round(invuln * 100) / 100, dashTime: p.dashTime,
            personaje, enCaparazon: personaje === 'tula' && Boolean(p.squashed) && p.dashTime <= 0, colgandoLengua: Boolean(colgandoLengua) },
        lengua: lenguaRuperto ? { estado: lenguaRuperto.estado, ax: Math.round(lenguaRuperto.ax), ay: Math.round(lenguaRuperto.ay), largo: Math.round(lenguaRuperto.largo), theta: Math.round(lenguaRuperto.theta * 100) / 100, omega: Math.round(lenguaRuperto.omega * 100) / 100 } : null,
        jefe: { ...infoJefe(jefe), x: Math.round(jefe.x), y: jefe.y, n: jefe.n || 0, acidY: jefe.acidY != null ? Math.round(jefe.acidY * 10) / 10 : null, valvulas: jefe.valvulas ? jefe.valvulas.map((v) => v.estado) : null, prensadas: jefe.prensadas || 0,
            avances: jefe.avances || 0, cicloT: jefe.cicloT != null ? Math.round(jefe.cicloT * 100) / 100 : null,
            estadoT: jefe.estadoT != null ? Math.round(jefe.estadoT * 100) / 100 : null,
            lane: jefe.lane != null ? jefe.lane : null, laneAlto: jefe.laneAlto != null ? jefe.laneAlto : null, laneBajo: jefe.laneBajo != null ? jefe.laneBajo : null,
            rafagaFase: jefe.rafagaFase || 0, espera: jefe.espera || null, orden: jefe.orden || null,
            cajaViva: jefe.tipo === 'capitan' ? jefe.cajaViva !== false : null, cajaVida: jefe.cajaVida != null ? jefe.cajaVida : null,
            jaulaEstado: jefe.jaulaEstado || null, guiaCebo: Boolean(jefe.guiaCebo), escalonDisparos: jefe.escalonDisparos || 0,
            ceboFueraT: jefe.ceboFueraT != null ? Math.round(jefe.ceboFueraT * 100) / 100 : null, capRampa: Boolean(capRampa),
            ticsAire: Boolean(jefe.ticsAire), derrotaT: jefe.derrotaT != null ? Math.round(jefe.derrotaT * 100) / 100 : null,
            dardos: (jefe.dardos || []).map((d) => ({ x: Math.round(d.x), y: Math.round(d.y), tipo: d.tipo })),
            escalones: (jefe.escalones || []).map((e) => ({ idx: e.idx, x: e.x, y: e.y, estado: e.estado, vida: Math.round(e.vida * 100) / 100, aviso: Boolean(e.aviso) })),
            astillas: (jefe.astillas || []).map((a) => ({ x: Math.round(a.x), y: Math.round(a.y), estado: a.estado })),
            barriles: (jefe.barriles || []).map((b) => ({ x: Math.round(b.x), y: Math.round(b.y), estado: b.estado, radio: b.radio })) },
        pilares: jefe.pilares ? jefe.pilares.map((pl) => ({ id: pl.id, vida: pl.vida })) : null,
        rocas: (jefe.rocas || []).map((r) => ({ x: Math.round(r.x), y: Math.round(r.y), estado: r.estado, dir: r.dir, targetX: r.targetX })),
        intentos, tiempo, mensaje, enPiso, pisoCompletado, modoHistoria, nivelVolver,
        secuenciaActiva, victoriaT: Math.round(victoriaT * 100) / 100, camaraLenta: Math.round(camaraLenta * 100) / 100,
        introJefeActiva, introJefeT: Math.round(introJefeT * 100) / 100,
        resultadoVisible: resultadoJefeVisible(),
        botonesResultado: {
            siguiente: botonesResultadoJefe.siguiente ? { ...botonesResultadoJefe.siguiente } : null,
            repetir: botonesResultadoJefe.repetir ? { ...botonesResultadoJefe.repetir } : null
        }
    });
    // Avance rápido de la simulación para depurar estados (T1-11)
    window.__njAvanzar = (seg) => {
        const n = Math.round(seg / C.DT);
        for (let k = 0; k < n; k++) update();
        return window.__njEstado();
    };
    window.__njPausar = (v) => { pausa = v == null ? !pausa : Boolean(v); return pausa; };

    // --- Entrada -------------------------------------------------------------
    const keys = new Set();
    const TECLAS_JUEGO = ['Space', 'KeyZ', 'KeyX', 'KeyE', 'KeyF', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyR'];
    addEventListener('keydown', (e) => {
        if (TECLAS_JUEGO.includes(e.code)) e.preventDefault();
        if (e.repeat) return;
        if (e.code === 'Enter' || e.code === 'NumpadEnter') {
            if (jefe && jefe.victoria) accionSiguienteJefe();
            return;
        }
        if (e.code === 'KeyP') { if (!e.repeat && elegirPersonaje(siguientePersonaje()) && Sonido.checkpoint) Sonido.checkpoint(); return; }
        if (e.code === 'KeyR') { repetirArena(); return; }
        if (e.code === 'KeyM') { if (Sonido.alternarSilencio) Sonido.alternarSilencio(); return; }
        keys.add(e.code);
    });
    addEventListener('keyup', (e) => keys.delete(e.code));
    addEventListener('blur', () => keys.clear());
    document.addEventListener('visibilitychange', () => { if (document.hidden) keys.clear(); });

    // Botones del panel de victoria del jefe: pulsables con ratón/táctil; Enter y R siguen como atajos.
    function puntoCanvasJefe(e) {
        const r = cv.getBoundingClientRect();
        return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
    }
    function dentroDeRectJefe(r, pt) {
        return Boolean(r) && pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
    }
    cv.addEventListener('mousemove', (e) => {
        if (!resultadoJefeVisible()) { botonHoverJefe = null; cv.style.cursor = 'default'; return; }
        const pt = puntoCanvasJefe(e);
        botonHoverJefe = null;
        if (dentroDeRectJefe(botonesResultadoJefe.siguiente, pt)) botonHoverJefe = 'siguiente';
        else if (dentroDeRectJefe(botonesResultadoJefe.repetir, pt)) botonHoverJefe = 'repetir';
        cv.style.cursor = botonHoverJefe ? 'pointer' : 'default';
    });
    cv.addEventListener('mouseleave', () => { botonHoverJefe = null; cv.style.cursor = 'default'; });
    cv.addEventListener('click', (e) => {
        if (!resultadoJefeVisible()) return;
        const pt = puntoCanvasJefe(e);
        if (dentroDeRectJefe(botonesResultadoJefe.siguiente, pt)) accionSiguienteJefe();
        else if (dentroDeRectJefe(botonesResultadoJefe.repetir, pt)) repetirArena();
    });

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
                if (e.vida > 0) ponerMensaje(`¡Estrellado! Vida del rey: ${e.vida}/5`, 1.9);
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
            // --- Jefe 2: La Madre Lanzarrocas ---
            case 'madreApunta':
                if (Sonido.madreApunta) Sonido.madreApunta();
                if (intentos === 1 && tiempo < 10) ponerMensaje('¡Ponte junto a un pilar para que la roca lo golpee!', 2.2);
                break;
            case 'madreLanza':
                if (Sonido.madreLanza) Sonido.madreLanza();
                shake = Math.max(shake, 2.5);
                Particulas.polvo(fx, jefe.x, jefe.y - 6, { n: 3, escala: 0.9, vy: 10 });
                break;
            case 'rocaCae':
                if (Sonido.rocaCae) Sonido.rocaCae();
                shake = Math.max(shake, 4.5);
                Particulas.polvo(fx, e.x, e.y - 2, { n: 7, escala: 1.3 });
                Particulas.astillas(fx, e.x, e.y - 8, 3, { dir: 1 });
                break;
            case 'rocaRueda':
                if (Sonido.rocaRueda) Sonido.rocaRueda();
                Particulas.polvo(fx, e.x, 388, { n: 2, escala: 0.72 });
                break;
            case 'pilarGolpe':
                if (Sonido.pilarGolpe) Sonido.pilarGolpe();
                shake = Math.max(shake, 6);
                Particulas.astillas(fx, e.x, e.y, 6, { dir: 1 });
                Particulas.astillas(fx, e.x, e.y, 3, { dir: -1 });
                Particulas.polvo(fx, e.x, e.y + 44, { n: 5, escala: 1.1 });
                ponerMensaje(`¡Pilar ${e.pilar === 'izq' ? 'izquierdo' : 'derecho'} dañado! (${e.vida}/4)`, 1.7);
                break;
            case 'pilarCae':
                if (Sonido.pilarCae) Sonido.pilarCae();
                shake = Math.max(shake, 9); flash = Math.max(flash, 0.4);
                Particulas.polvo(fx, e.x, 384, { n: 12, escala: 1.7 });
                Particulas.astillas(fx, e.x, e.y, 10, { dir: -1 });
                Particulas.astillas(fx, e.x, e.y, 6, { dir: 1 });
                break;
            case 'madreEnojo':
                if (Sonido.madreEnojo) Sonido.madreEnojo();
                shake = Math.max(shake, 7); flash = Math.max(flash, 0.45);
                ponerMensaje('¡La Madre se enojó! Lanza más seguido.', 2.4);
                break;
            case 'puenteCae':
                if (Sonido.puenteCae) Sonido.puenteCae();
                shake = Math.max(shake, 10); flash = Math.max(flash, 0.55);
                Particulas.polvo(fx, 520, 240, { n: 10, escala: 1.7 });
                Particulas.polvo(fx, 520, 384, { n: 14, escala: 1.9 });
                Particulas.astillas(fx, 520, 360, 8, { dir: 1 });
                break;
            // --- Jefe 3: El Saltarín Mayor ---
            case 'mayorSalta':
                if (Sonido.mayorSalta) Sonido.mayorSalta(e.n);
                Particulas.polvo(fx, jefe.x, jefe.y - 2, { n: 4, escala: 1.0, vy: -18 });
                if (e.n >= 5 && intentos === 1 && tiempo < 14) ponerMensaje('¡Ya salta hasta el techo! Llévalo bajo los pinchos.', 2.2);
                break;
            case 'mayorCae':
                if (Sonido.mayorCae) Sonido.mayorCae();
                break;
            case 'mayorAterriza':
                if (Sonido.mayorAterriza) Sonido.mayorAterriza();
                shake = Math.max(shake, 5.5);
                Particulas.polvo(fx, jefe.x - 20, 389, { n: 5, vx: -46, escala: 1.25 });
                Particulas.polvo(fx, jefe.x + 20, 389, { n: 5, vx: 46, escala: 1.25 });
                Particulas.polvo(fx, jefe.x, 387, { n: 4, escala: 1.0, vy: -22 });
                break;
            case 'mayorBonk':
                if (Sonido.mayorBonk) Sonido.mayorBonk();
                shake = Math.max(shake, 4);
                Particulas.estrellasOrbitales(fx, e.x || jefe.x, 52, { n: 3, rx: 26, ry: 8, dur: 0.5 });
                Particulas.polvo(fx, e.x || jefe.x, 40, { n: 3, escala: 0.8, vy: 16 });
                if (intentos === 1 && tiempo < 12) ponerMensaje('¡Bonk! El techo liso no le hace daño: buscad los pinchos.', 2.0);
                break;
            case 'mayorPinchado': {
                if (Sonido.mayorPinchado) Sonido.mayorPinchado();
                shake = Math.max(shake, 9); freeze = Math.max(freeze, 2); flash = Math.max(flash, 0.55);
                const px = e.x || jefe.x;
                Particulas.chispasImpacto(fx, px, 44, -1, { n: 6 });
                Particulas.chispasImpacto(fx, px, 44, 1, { n: 6 });
                Particulas.astillas(fx, px, 40, 4, { dir: 1 });
                Particulas.estrellasOrbitales(fx, px, 96, { n: 4, rx: 34, ry: 10, dur: 1.0, sigue: true, dy: -70 });
                const quedan = Math.max(0, CFG_SALTARIN.VIDAS - e.golpes);
                ponerMensaje(quedan > 0
                    ? `¡Pinchado! Le ${quedan === 1 ? 'queda 1 resorte' : 'quedan ' + quedan + ' resortes'}.`
                    : '¡Último pinchazo! El Saltarín Mayor se desinfla...', 2.0);
                break;
            }
            case 'mayorAturdido':
                if (Sonido.mayorAturdido) Sonido.mayorAturdido();
                saltAturdido = 0.9;
                Particulas.polvo(fx, jefe.x, 388, { n: 4, escala: 0.9 });
                break;
            case 'mayorDerrota':
                if (Sonido.mayorDerrota) Sonido.mayorDerrota();
                shake = Math.max(shake, 10); flash = Math.max(flash, 0.5);
                Particulas.polvo(fx, jefe.x, 388, { n: 10, escala: 1.6 });
                Particulas.estrellasOrbitales(fx, jefe.x, jefe.y - 40, { n: 5, rx: 42, ry: 12, dur: 1.2 });
                break;
            // --- Jefe 4: El Guardián del Ácido ---
            case 'valvulaPrensa': {
                const paso = e.paso || 1;
                if (Sonido.valvulaPrensa) Sonido.valvulaPrensa();
                if (Sonido.guardianDebil) Sonido.guardianDebil(paso);
                shake = Math.max(shake, 9); freeze = Math.max(freeze, 2); flash = Math.max(flash, 0.5);
                Particulas.polvo(fx, e.x, e.y, { n: 6, escala: 1.1 });
                Particulas.polvo(fx, e.x, e.y - 14, { n: 6, vy: -34, escala: 1.2 });
                Particulas.chispasImpacto(fx, e.x, e.y, 1, { n: 5 });
                Particulas.chispasImpacto(fx, e.x, e.y, -1, { n: 5 });
                if (paso === 1) ponerMensaje('¡Válvula 1! El ácido baja y el Guardián se debilita.', 2.3);
                else if (paso === 2) ponerMensaje('¡Válvula 2! El Guardián se derrite...', 2.3);
                else ponerMensaje('¡Última válvula! El ácido se drena y el Guardián se deshace.', 2.6);
                break;
            }
            case 'guardianDerrota':
                if (Sonido.guardianDerrota) Sonido.guardianDerrota();
                flash = Math.max(flash, 0.5); shake = Math.max(shake, 8);
                Particulas.polvo(fx, 400, 436, { n: 12, escala: 1.6 });
                Particulas.estrellasOrbitales(fx, 400, 400, { n: 5, rx: 110, ry: 22, dur: 1.4 });
                break;
            // --- Jefe 5: El Capitán Cerbatana (spec v1.0) ---
            case 'telegrafiaAimed':
            case 'telegrafiaReaim':
            case 'telegrafiaDoble':
            case 'telegrafiaCorta':
                if (Sonido.dardoAviso) Sonido.dardoAviso();
                break;
            case 'capitanRafaga':
                break;
            case 'dardoSale':
                if (Sonido.dardoDisparo) Sonido.dardoDisparo();
                break;
            case 'capitanDoble':
                if (Sonido.capitanDoble) Sonido.capitanDoble();
                break;
            case 'capitanDoble2':
                if (Sonido.dardoAviso) Sonido.dardoAviso();
                break;
            case 'capitanEscalon':
                if (Sonido.capitanEscalon) Sonido.capitanEscalon();
                Particulas.polvo(fx, 650, 150, { n: 2, vx: -40, escala: 0.8 });
                break;
            case 'escalonClava':
                shake = Math.max(shake, 2);
                if (Sonido.dardoImpacto) Sonido.dardoImpacto();
                Particulas.astillas(fx, e.x, e.y, 4, { dir: 1 });
                Particulas.polvo(fx, e.x, e.y + 2, { n: 2, escala: 0.8, vx: 16 });
                break;
            case 'dardoEscalonAviso':
                if (Sonido.dardoEscalonAviso) Sonido.dardoEscalonAviso();
                break;
            case 'dardoEscalonRoto':
                if (Sonido.dardoEscalonRoto) Sonido.dardoEscalonRoto();
                shake = Math.max(shake, 2);
                Particulas.astillas(fx, e.x, e.y, 5, { dir: -1 });
                Particulas.polvo(fx, e.x, e.y + 4, { n: 2, escala: 0.75 });
                break;
            case 'capitanSinAire':
                if (Sonido.capitanSinAire) Sonido.capitanSinAire();
                break;
            case 'capitanRecupera':
                if (Sonido.capitanRecupera) Sonido.capitanRecupera();
                break;
            case 'escalonesCaen':
                if (Sonido.dardoEscalonAviso) Sonido.dardoEscalonAviso();
                break;
            case 'nuevoCiclo':
                break;
            case 'capitanCebo':
                break;
            case 'ceboFallo':
                shake = Math.max(shake, 3);
                break;
            case 'astillaAviso':
                break;
            case 'astillaCae':
                break;
            case 'astillaRompe':
                Particulas.polvo(fx, e.x, e.y - 2, { n: 3, escala: 0.7 });
                if (Sonido.dardoImpacto) Sonido.dardoImpacto();
                break;
            case 'barrilAviso':
                if (Sonido.barrilAviso) Sonido.barrilAviso();
                break;
            case 'barrilSuelta':
                if (Sonido.barrilLanza) Sonido.barrilLanza();
                Particulas.polvo(fx, e.x, e.y + 14, { n: 4, vx: -30, escala: 1.0 });
                break;
            case 'barrilRompe':
                if (Sonido.barrilRompe) Sonido.barrilRompe();
                shake = Math.max(shake, 5);
                Particulas.astillas(fx, e.x, e.y, 7, { dir: -1 });
                Particulas.polvo(fx, e.x, e.y + 10, { n: 5, escala: 1.1 });
                break;
            case 'dardoCaja':
                if (Sonido.dardoImpacto) Sonido.dardoImpacto();
                Particulas.astillas(fx, e.x, e.y, 3, { dir: -1 });
                break;
            case 'cajaRompe':
                if (Sonido.barrilRompe) Sonido.barrilRompe();
                shake = Math.max(shake, 4);
                Particulas.astillas(fx, e.x, e.y, 8, { dir: -1 });
                Particulas.astillas(fx, e.x, e.y, 5, { dir: 1 });
                Particulas.polvo(fx, e.x, e.y + 14, { n: 6, escala: 1.2 });
                break;
            case 'dardoPared':
                if (Sonido.dardoImpacto) Sonido.dardoImpacto();
                Particulas.astillas(fx, e.x - 4, e.y, 3, { dir: 1 });
                break;
            case 'palanca':
                if (Sonido.capitanPalanca) Sonido.capitanPalanca();
                break;
            case 'jaulaSuelta':
                if (Sonido.capitanPalanca) Sonido.capitanPalanca();
                break;
            case 'jaulaImpacto':
                if (Sonido.capitanJaula) Sonido.capitanJaula();
                capShake = 0.18; flash = Math.max(flash, 0.3);
                Particulas.polvo(fx, 720, 190, { n: 8, vx: -30, escala: 1.2 });
                Particulas.polvo(fx, 720, 190, { n: 8, vx: 30, escala: 1.2 });
                Particulas.estrellasOrbitales(fx, 720, 130, { n: 3, rx: 46, ry: 10, dur: 0.6 });
                if (e.fase < 3 && e.avances < CFG_CAPITAN.AVANCES) iniciarRampaCapitan();
                break;
            case 'curar':
                lives = Math.min(3, lives + (e.cantidad || 1));
                break;
            case 'jaulaRompe':
                if (Sonido.barrilRompe) Sonido.barrilRompe();
                shake = Math.max(shake, 5);
                Particulas.astillas(fx, 720, 150, 8, { dir: -1 });
                Particulas.polvo(fx, 720, 185, { n: 6, escala: 1.2 });
                break;
            case 'nuevaFase':
                break;
            case 'capitanDerrota':
                if (Sonido.capitanDerrota) Sonido.capitanDerrota();
                flash = Math.max(flash, 0.55); shake = Math.max(shake, 9);
                Particulas.polvo(fx, 720, 190, { n: 10, vx: -34, escala: 1.5 });
                Particulas.polvo(fx, 720, 190, { n: 10, vx: 34, escala: 1.5 });
                Particulas.estrellasOrbitales(fx, 720, 136, { n: 5, rx: 52, ry: 13, dur: 1.3 });
                break;
            default:
                break;
            }
        }
    }

    const estaEnCaparazon = () => personaje === 'tula' && Boolean(p.squashed) && p.dashTime <= 0;
    function reboteCaparazon() {
        caparazonRebote = 0.35; shake = Math.max(shake, 2);
        if (Sonido.tulaRebote) Sonido.tulaRebote();
        Particulas.polvo(fx, p.x, p.y - 12, { n: 5, vx: (p.facing || 1) * -30, escala: 0.85, color: 'dorado' });
        Particulas.chispasImpacto(fx, p.x, p.y - 14, p.facing || 1, { n: 6 });
    }
    function bloqueaConCaparazon() {
        if (!estaEnCaparazon()) return false;
        if (caparazonRebote <= 0) reboteCaparazon();
        return true;
    }

    function danar(dir, porPinchos) {
        if (invuln > 0) return;
        if (jefe && (jefe.victoria || secuenciaActiva)) return;
        const esCap = jefe.tipo === 'capitan';
        lives -= 1; invuln = 1.2; shake = Math.max(shake, 8); freeze = 3;
        if (esCap) capHurT = 1.0;
        p.vx = dir * (esCap ? 180 : 200); p.vy = -160;
        if (Sonido.slimeDano) Sonido.slimeDano();
        if (lives <= 0) {
            if (esCap) {
                // Muerte del slime en el Capitán: reaparece en el spawn con 3 corazones, conserva avances y fase;
                // se limpian dardos/astillas/barriles/escalones y la jaula vuelve a colgar (sin reiniciar la fase).
                lives = 3; invuln = 1.4; freeze = 4; capRampa = null; capShake = 0;
                p = createPlayer(arena.spawn.x, arena.spawn.y, personaje);
                lenguaRuperto = crearLengua(); lenguaPrev = false; colgandoLengua = false;
                respawnCapitan(jefe, p);
                Particulas.polvo(fx, arena.spawn.x, arena.spawn.y - 2, { n: 5, escala: 1.0 });
                if (jefe.eventos && jefe.eventos.length) procesarEventos(jefe.eventos);
                jefe.eventos = [];
            } else {
                const tipo = jefe.tipo;
                reiniciar(tipo, false);
                intentos += 1;
                ponerMensaje('El jefe te venció. Arena reiniciada.', 2.6);
            }
        } else if (porPinchos) {
            ponerMensaje('¡Cuidado con los pinchos de las paredes!', 1.8);
        }
    }

    // --- Actualización -------------------------------------------------------
    function update() {
        if (saliendo) return;
        // Introducción del jefe: en los jefes normales la arena espera a que termine el cartel;
        // el Capitán ya tiene su propia intro de 2 s con control, así que el cartel solo acompaña.
        if (introJefeActiva) {
            if (jefe.victoria) {
                introJefeActiva = false;
            } else {
                introJefeT += C.DT;
                if (introJefeT >= INTRO_JEFE_DURACION) {
                    introJefeActiva = false;
                } else if (jefe.tipo !== 'capitan') {
                    return;
                }
            }
        }
        if (invuln > 0) invuln -= C.DT;
        if (caparazonRebote > 0) caparazonRebote = Math.max(0, caparazonRebote - C.DT);
        if (saltAturdido > 0) saltAturdido -= C.DT;
        if (capShake > 0) capShake = Math.max(0, capShake - C.DT);
        if (capHurT > 0) capHurT = Math.max(0, capHurT - C.DT);
        tiempo += C.DT;
        if (msgT > 0) msgT -= C.DT;
        const input = {
            left: keys.has('ArrowLeft') || keys.has('KeyA'),
            right: keys.has('ArrowRight') || keys.has('KeyD'),
            up: keys.has('ArrowUp') || keys.has('KeyW'),
            down: keys.has('ArrowDown') || keys.has('KeyS'),
            jump: keys.has('Space') || keys.has('KeyZ') || (personaje !== 'ruperto' && keys.has('ArrowUp')),
            dash: keys.has('KeyX'),
            lengua: keys.has('KeyE') || keys.has('KeyF')
        };
        // --- Movimiento del jugador (Jefe 5: tirón de palanca y rampa de retorno sin teletransporte) ---
        let pasoJugador = true;
        if (jefe.tipo === 'capitan' && capRampa) {
            pasoJugador = false;
            capRampa.t = Math.min(capRampa.dur, capRampa.t + C.DT);
            const k = capRampa.t / capRampa.dur;
            const easeY = k * k * (3 - 2 * k);
            p.x = capRampa.x0 + (capRampa.x1 - capRampa.x0) * k;
            p.y = capRampa.y0 + (capRampa.y1 - capRampa.y0) * easeY;
            p.vx = (capRampa.x1 - capRampa.x0) / capRampa.dur;
            p.vy = ((capRampa.y1 - capRampa.y0) / capRampa.dur) * (1.2 * k);
            p.dashTime = 0; p.squashed = false;
            const fin = capRampa.t >= capRampa.dur;
            p.onGround = fin;
            if (fin) { p.x = capRampa.x1; p.y = capRampa.y1; p.vx = 0; p.vy = 0; capRampa = null; }
        } else if (jefe.tipo === 'capitan' && jefe.estado === 'palanca') {
            // la palanca bloquea al slime 0,35 s y lo jala hasta el mecanismo
            pasoJugador = false;
            p.vx = 0; p.vy = 0; p.dashTime = 0; p.squashed = false;
            p.x = appr(p.x, 258, 90 * C.DT);
            p.y = appr(p.y, 175, 120 * C.DT);
            p.onGround = true;
        }
        if (pasoJugador) {
            colgandoLengua = false;
            // Ruperto: lengua-gancho (E/F). Se engancha a techos, paredes o plataformas dentro del alcance,
            // se columpia con izquierda/derecha, sube enrollando con abajo y suelta con salto o al soltar E/F.
            if (personaje === 'ruperto') {
                actualizarLengua(lenguaRuperto, C.DT);
                if (lenguaRuperto.estado === 'enganchado') {
                    const salta = Boolean(input.jump) && !p.prevJump;
                    if (invuln > 0) {
                        cancelarLengua(lenguaRuperto);
                        lenguaRuperto.enfriar = 0.3;
                        p.prevJump = Boolean(input.jump);
                    } else if (!input.lengua || salta) {
                        const vel = soltarLengua(lenguaRuperto, { jump: salta });
                        p.vx = vel.vx; p.vy = vel.vy; p.prevJump = Boolean(input.jump); p.coyote = 0; p.onGround = false;
                        if (Sonido.lianaSuelta) Sonido.lianaSuelta();
                    } else {
                        actualizarColgadaLengua(lenguaRuperto, C.DT, input);
                        const c = cuerpoColgandoLengua(lenguaRuperto);
                        if (solido(c.x, c.y) && !solido(p.x, p.y)) {
                            // el columpio chocaría con el suelo o una plataforma: se suelta sin impulso
                            cancelarLengua(lenguaRuperto);
                            lenguaRuperto.enfriar = 0.25;
                            p.prevJump = Boolean(input.jump);
                        } else {
                            p.x = c.x; p.y = c.y; p.vx = 0; p.vy = 0; p.onGround = false; p.squashed = false;
                            p.coyote = 0; p.dashes = C.MAX_DASHES; p.dashTime = 0;
                            p.prevJump = Boolean(input.jump); p.prevDash = Boolean(input.dash);
                            if (Math.abs(lenguaRuperto.omega) > 0.35) p.facing = lenguaRuperto.omega > 0 ? 1 : -1;
                            colgandoLengua = true;
                        }
                    }
                } else if (input.lengua && !lenguaPrev && lenguaRuperto.enfriar <= 0) {
                    if (dispararLengua(lenguaRuperto, p, solido, input)) {
                        actualizarColgadaLengua(lenguaRuperto, C.DT, input);
                        const c = cuerpoColgandoLengua(lenguaRuperto);
                        if (solido(c.x, c.y) && !solido(p.x, p.y)) {
                            cancelarLengua(lenguaRuperto);
                            lenguaRuperto.enfriar = 0.25;
                        } else {
                            p.x = c.x; p.y = c.y; p.vx = 0; p.vy = 0; p.onGround = false; p.squashed = false;
                            p.coyote = 0; p.dashes = C.MAX_DASHES; p.dashTime = 0;
                            p.prevJump = Boolean(input.jump); p.prevDash = Boolean(input.dash);
                            colgandoLengua = true;
                            if (Sonido.lianaAgarra) Sonido.lianaAgarra();
                        }
                    } else if (Sonido.lianaSuelta) {
                        Sonido.lianaSuelta();
                    }
                }
            } else {
                colgandoLengua = false;
            }
            lenguaPrev = Boolean(input.lengua);
            if (!colgandoLengua) {
                const vyAntes = p.vy, dashAntes = p.dashTime;
                step(p, input, solido);
                if (Sonido.slimeSalto && vyAntes >= -30 && p.vy < -150) Sonido.slimeSalto();
                if (Sonido.slimeDash && dashAntes <= 0 && p.dashTime > 0) Sonido.slimeDash();
                // Brisa: planeo al mantener salto mientras cae (el controlador frena la caída a 55 px/s)
                const planeando = personaje === 'brisa' && !p.onGround && p.vy > 1 && p.vy <= C.GLIDE_FALL + 1 && input.jump;
                if (planeando && !planeabaAntes && Sonido.brisaPlaneo) Sonido.brisaPlaneo();
                if (planeando) Particulas.polvo(fx, p.x - p.facing * 8, p.y - 14, { n: 1, vx: -p.facing * 18, vy: 6, escala: 0.45 });
                planeabaAntes = planeando;
            }
        } else {
            if (lenguaRuperto && lenguaRuperto.estado === 'enganchado') cancelarLengua(lenguaRuperto);
            lenguaPrev = Boolean(input.lengua);
            colgandoLengua = false;
            planeabaAntes = false;
        }
        actualizarJefe(jefe, p, C.DT, solido);
        if (jefe.eventos && jefe.eventos.length) procesarEventos(jefe.eventos);
        // Todos los jefes arrancan la secuencia de derrota en cuanto entran en su animación final,
        // antes de que la lógica marque victoria (el Rey en su 5.º estrellón).
        {
            const finalRey = jefe.tipo === 'lancero' && !jefe.victoria && jefe.golpes >= CFG_LANCERO.VIDA && jefe.estado === 'estrellado';
            const derrotaOtros = !jefe.victoria && jefe.estado === 'derrota' && ['lanzarrocas', 'saltarin', 'guardian', 'capitan'].includes(jefe.tipo);
            if (!secuenciaActiva && (finalRey || derrotaOtros)) {
                mensaje = ''; msgT = 0;
                iniciarSecuenciaVictoria();
            }
        }

        // --- Daño y peligros de cada jefe ---
        if (jefe.tipo === 'capitan') {
            const protegido = Boolean(capRampa) || jefe.estado === 'palanca';
            if (!protegido) {
                // cuerpo del Capitán (único que daña por contacto; su plataforma no). El caparazón de Tula lo repele.
                if (tocaJefe(jefe, p)) {
                    if (!bloqueaConCaparazon() && invuln <= 0) danar(p.x < jefe.x ? -1 : 1, false);
                }
                // dardos normales: se rompen al tocar; el caparazón de Tula los repele sin daño
                const golpeD = dardoGolpea(jefe, p);
                if (golpeD) {
                    golpeD.alive = false;
                    Particulas.astillas(fx, golpeD.x, golpeD.y, 3, { dir: 1 });
                    if (Sonido.dardoImpacto) Sonido.dardoImpacto();
                    if (!bloqueaConCaparazon() && invuln <= 0) {
                        if (Sonido.dardoGolpe) Sonido.dardoGolpe();
                        danar(p.x < jefe.x ? -1 : 1, false);
                    }
                }
                // dardos gruesos en vuelo: también se rompen al tocar; durante la invulnerabilidad no dañan
                const golpeG = dardoGruesoGolpea(jefe, p);
                if (golpeG) {
                    const idxG = jefe.escalones.indexOf(golpeG);
                    if (idxG >= 0) jefe.escalones.splice(idxG, 1);
                    Particulas.astillas(fx, golpeG.cx, golpeG.cy, 4, { dir: -1 });
                    if (Sonido.dardoImpacto) Sonido.dardoImpacto();
                    if (!bloqueaConCaparazon() && invuln <= 0) {
                        if (Sonido.dardoGolpe) Sonido.dardoGolpe();
                        danar(p.x < jefe.x ? -1 : 1, false);
                    }
                }
                // astillas que caen (el caparazón de Tula no protege de escombros)
                const golpeA = astillaGolpea(jefe, p);
                if (golpeA && invuln <= 0) {
                    if (Sonido.dardoGolpe) Sonido.dardoGolpe();
                    danar(p.x < jefe.x ? -1 : 1, false);
                }
                // barriles que ruedan: Tula en caparazón los hace volver rodando hacia atrás
                const golpeB = barrilGolpea(jefe, p);
                if (golpeB) {
                    if (bloqueaConCaparazon()) {
                        golpeB.vx = Math.abs(golpeB.vx) || 190;
                        golpeB.x += 2;
                    } else if (invuln <= 0) {
                        if (Sonido.barrilRompe) Sonido.barrilRompe();
                        danar(p.x < golpeB.x ? -1 : 1, false);
                    }
                }
            }
            // barriles rebotados por Tula que salen de la arena se retiran sin dañar
            for (const b of (jefe.barriles || [])) if (b.estado === 'rueda' && b.vx > 0 && b.x > W + 60) b.estado = 'roto';
        } else if (jefe.tipo === 'lanzarrocas') {
            const roca = tocaRoca(jefe, p);
            if (roca && invuln <= 0 && p.dashTime <= 0) {
                const dirRetro = roca.estado === 'rueda' ? (roca.dir || 1) : (p.x < roca.x ? -1 : 1);
                roca.alive = false; roca.golpeo = true;
                Particulas.polvo(fx, roca.x, roca.y + 6, { n: 5, escala: 1.1 });
                Particulas.astillas(fx, roca.x, roca.y, 4, { dir: dirRetro });
                if (Sonido.rocaGolpe) Sonido.rocaGolpe();
                if (bloqueaConCaparazon()) {
                    // el caparazón repele la roca: se rompe sin quitar vida
                } else {
                    danar(dirRetro, false);
                }
            }
        } else if (jefe.tipo === 'guardian') {
            // el ácido del Guardián daña al tocarlo, empuja hacia arriba (vy=-200) y da 1,2 s de invulnerabilidad
            if (invuln <= 0 && !secuenciaActiva && tocaAcido(jefe, p)) {
                lives -= 1; invuln = 1.2; shake = 8; freeze = 3;
                p.vx = 0; p.vy = -200;
                if (Sonido.slimeDano) Sonido.slimeDano();
                if (Sonido.acidoGolpe) Sonido.acidoGolpe();
                Particulas.polvo(fx, p.x, jefe.acidY + 2, { n: 4, escala: 0.9 });
                if (lives <= 0) { const tipo = jefe.tipo; reiniciar(tipo, false); intentos += 1; ponerMensaje('El ácido te alcanzó. Arena reiniciada.', 2.6); }
                else ponerMensaje('¡Cuidado con el ácido!', 1.4);
            }
        } else if (jefe.tipo === 'lancero' && invuln <= 0 && p.dashTime <= 0 && tocaPinchos(arena, p.x, p.y)) {
            const izq = p.x < 400;
            p.x = izq ? 38 + 16 : 762 - 16;
            danar(izq ? 1 : -1, true);
        } else if (tocaJefe(jefe, p) && invuln <= 0 && p.dashTime <= 0) {
            if (!bloqueaConCaparazon()) danar(p.x < jefe.x ? -1 : 1, false);
        }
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
        // Jefe 4: gorgoteo de fondo y burbujeo mientras el ácido sube
        if (jefe.tipo === 'guardian' && !jefe.victoria) {
            acidSndT -= C.DT; ambSndT -= C.DT;
            if (ambSndT <= 0) { ambSndT = 3.2; if (Sonido.guardianAmbiente) Sonido.guardianAmbiente(); }
            if (acidSndT <= 0 && !jefe.acidTarget && jefe.acidY > CFG_GUARDIAN.ACIDO_TOPE + 30) { acidSndT = 2.2; if (Sonido.acidoSube) Sonido.acidoSube(); }
        }
        Particulas.actualizarParticulas(fx, C.DT, { x: jefe.x, y: jefe.y });
        flash = Math.max(0, flash - C.DT * 3.4);
        shake = Math.max(0, shake - 0.4);
        // Caer fuera de la arena: reinicio limpio
        if (p.y > H + 80 && !secuenciaActiva) {
            repetirArena();
            ponerMensaje('Caíste fuera de la arena. Reiniciada.', 2.4);
            return;
        }
        if (jefe.victoria) {
            if (!secuenciaActiva) iniciarSecuenciaVictoria();
            if (!remateVictoriaHecho) remateVictoriaJefe();
            if (jefe.tipo === 'lancero' && !coronaRey) crearCoronaRey();
        }
        if (secuenciaActiva) {
            victoriaT += C.DT;
            if (jefe.tipo === 'lancero') actualizarCoronaRey(C.DT);
        }
        if (jefe.victoria && (enPiso || esCapitanFinal() || (modoHistoria && nivelVolver > 0)) && victoriaT >= AUTO_AVANCE_JEFE) {
            accionSiguienteJefe();
            return;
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
        const usarSinCorona = jefe.estado === 'derrota' && reySinCoronaImg.complete && reySinCoronaImg.naturalWidth;
        const imgRey = usarSinCorona ? reySinCoronaImg : reyImg;
        if (imgRey.complete && imgRey.naturalWidth) {
            const { fila, col } = frameRey(jefe.estado, jefe.estadoT);
            ctx.save();
            ctx.translate(jefe.x, jefe.y);
            if (jefe.dir < 0) ctx.scale(-1, 1);
            ctx.drawImage(imgRey, col * REY.cuadro.w, fila * REY.cuadro.h, REY.cuadro.w, REY.cuadro.h,
                -REY.ancla.x * s, -REY.ancla.y * s, REY.cuadro.w * s, REY.cuadro.h * s);
            ctx.restore();
            return;
        }
        // Respaldo sin imagen: bloque rojo con corona
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(jefe.x, jefe.y + 2, 40, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ea4c4c'; ctx.fillRect(jefe.x - 30, jefe.y - 64, 60, 60);
        if (!usarSinCorona) { ctx.fillStyle = '#f6ba3c'; ctx.fillRect(jefe.x - 20, jefe.y - 78, 40, 14); }
    }

    // Corona del Rey Lancero: se suelta de la cabeza en la derrota, cae, bota y rueda por el suelo.
    function dibujarCoronaRey() {
        if (jefe.tipo !== 'lancero' || !coronaRey || jefe.estado !== 'derrota') return;
        const c = coronaRey;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        // sombra en el suelo cuando está cerca
        if (c.y > c.suelo - 34) {
            ctx.save(); ctx.rotate(-c.rot); ctx.fillStyle = 'rgba(8, 10, 20, 0.22)';
            ctx.beginPath(); ctx.ellipse(0, c.suelo - c.y + 2, 13, 3.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
        ctx.beginPath();
        ctx.moveTo(-14, 7); ctx.lineTo(-17, -8); ctx.lineTo(-7, -1); ctx.lineTo(0, -11); ctx.lineTo(7, -1); ctx.lineTo(17, -8); ctx.lineTo(14, 7);
        ctx.closePath();
        const g = ctx.createLinearGradient(0, -12, 0, 9);
        g.addColorStop(0, '#fff2a8'); g.addColorStop(0.5, '#ffd447'); g.addColorStop(1, '#e9951d');
        ctx.fillStyle = g; ctx.fill();
        ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = '#6b3a10'; ctx.stroke();
        ctx.fillStyle = '#d98a1b'; ctx.fillRect(-14, 3, 28, 4.5);
        ctx.strokeStyle = '#6b3a10'; ctx.lineWidth = 1.6; ctx.strokeRect(-14, 3, 28, 4.5);
        for (const [jx, jc] of [[-8.5, '#ff6b6b'], [0, '#63c7ff'], [8.5, '#ff6b6b']]) {
            ctx.beginPath(); ctx.arc(jx, 5.2, 1.6, 0, Math.PI * 2); ctx.fillStyle = jc; ctx.fill();
        }
        ctx.beginPath(); ctx.ellipse(-5, -3.5, 5, 2.3, -0.5, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fill();
        ctx.restore();
    }

    function trazarEstrellaJefe(c, cx, cy, r, rot = 0) {
        c.beginPath();
        for (let i = 0; i < 10; i++) {
            const rr = i % 2 === 0 ? r : r * 0.45;
            const a = rot + i * Math.PI / 5 - Math.PI / 2;
            const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
            if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.closePath();
    }

    // Estrellitas que giran alrededor del slime mientras festeja en el centro.
    function dibujarEstrellitasFestejo() {
        if (!secuenciaActiva) return;
        const d = datosFestejoJugador();
        const t = victoriaT;
        const cx = d.x, cy = d.y - d.salto - 28;
        ctx.save();
        for (let i = 0; i < 5; i++) {
            const a = t * 1.9 + i * (Math.PI * 2 / 5);
            const rad = 34 + 7 * Math.sin(t * 3.2 + i * 1.3);
            const sx = cx + Math.cos(a) * rad;
            const sy = cy + Math.sin(a) * rad * 0.58;
            const r = Math.max(1.8, 3.4 + 1.6 * Math.sin(t * 5 + i));
            const tw = Math.sin(t * 6 + i * 1.7);
            ctx.globalAlpha = 0.62 + 0.38 * tw * tw;
            trazarEstrellaJefe(ctx, sx, sy, r, t * 1.4 + i);
            ctx.fillStyle = i % 2 ? '#ffe066' : '#fff7d0'; ctx.fill();
            ctx.strokeStyle = 'rgba(90, 50, 10, 0.65)'; ctx.lineWidth = 1; ctx.stroke();
        }
        ctx.restore();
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

    // Ruperto: lengua-gancho dibujada desde la boca hasta el agarre (o estela de fallo/recogida)
    function dibujarLenguaRuperto() {
        if (personaje !== 'ruperto' || !lenguaRuperto) return;
        const l = lenguaRuperto;
        const mx = p.x, my = p.y - 22;
        let tx = null, ty = null, alpha = 1;
        if (l.estado === 'enganchado') {
            const k = Math.max(0, Math.min(1, l.t / 0.07));
            tx = mx + (l.ax - mx) * k; ty = my + (l.ay - my) * k;
        } else if (l.estado === 'fallo') {
            const k = Math.max(0, Math.min(1, l.t / RUPERTO.FALLO_TIEMPO));
            const ext = k < 0.5 ? k * 2 : (1 - k) * 2;
            tx = mx + (l.puntaX - mx) * ext; ty = my + (l.puntaY - my) * ext;
            alpha = Math.max(0.2, 1 - k * 0.4);
        } else if (l.retra > 0 && l.ultimo) {
            const k = Math.max(0, Math.min(1, l.retra / RUPERTO.RETRAE_VISUAL));
            tx = mx + (l.ultimo.ax - mx) * k; ty = my + (l.ultimo.ay - my) * k;
            alpha = k;
        }
        if (tx === null || Math.hypot(tx - mx, ty - my) < 2) return;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#7a2a45'; ctx.lineWidth = 6.5; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.strokeStyle = '#ef7fa4'; ctx.lineWidth = 3.8; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 224, 234, 0.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(mx, my - 1); ctx.lineTo(tx, ty - 1); ctx.stroke();
        ctx.fillStyle = '#d85880'; ctx.beginPath(); ctx.arc(tx, ty, 4.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd9e5'; ctx.beginPath(); ctx.arc(tx - 1.2, ty - 1.2, 1.7, 0, Math.PI * 2); ctx.fill();
        if (l.estado === 'enganchado') {
            ctx.strokeStyle = 'rgba(255, 236, 244, 0.85)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(l.ax, l.ay, 6.5, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
    }

    function dibujarJugador() {
        const fest = secuenciaActiva ? datosFestejoJugador() : null;
        if (fest) {
            const esc = 1 - Math.min(0.3, fest.salto / 90);
            ctx.fillStyle = 'rgba(10, 12, 22, 0.24)';
            ctx.beginPath(); ctx.ellipse(Math.round(fest.x), Math.round(fest.y) + 1, 15 * esc, 4 * esc, 0, 0, Math.PI * 2); ctx.fill();
        } else if (p.onGround) {
            ctx.fillStyle = 'rgba(10, 12, 22, 0.22)';
            ctx.beginPath(); ctx.ellipse(Math.round(p.x), Math.round(p.y) + 1, 15, 4, 0, 0, Math.PI * 2); ctx.fill();
        }
        const cx = Math.round(fest ? fest.x : p.x), cy = Math.round((fest ? fest.y : p.y) - (fest ? fest.salto : 0));
        const esTula = personaje === 'tula';
        const frameFestejo = fest ? (Math.sin(fest.fase * 6.2) > 0 ? 6 : 7) : 0;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(fest ? 1 : (p.facing < 0 ? -1 : 1), 1);
        // Tula no se aplasta: se mete en el caparazón (sus frames ya dibujan la concha)
        if (!fest && p.squashed && p.dashTime <= 0 && !esTula) ctx.scale(1.38, 0.48);
        // parpadeo translúcido durante la invulnerabilidad
        if (!fest && invuln > 0 && Math.floor(tiempo * 20) % 2 === 0) ctx.globalAlpha = 0.4;
        let pintado = false;
        if (esTula && tulaImg.complete && tulaImg.naturalWidth) {
            let f;
            if (p.dashTime > 0) f = 10;
            else if (p.squashed) f = caparazonRebote > 0 ? 9 : (Math.abs(p.vx) > 10 ? 10 : 8);
            else if (!p.onGround) f = p.vy < 0 ? 6 : 7;
            else if (Math.abs(p.vx) > 12) f = 2 + (Math.floor(tiempo / 0.12) % 4);
            else f = Math.floor(tiempo / 0.48) % 2;
            if (fest) f = frameFestejo;
            ctx.drawImage(tulaImg, f * 48, 0, 48, 48, -24, -44, 48, 48);
            if (caparazonRebote > 0 && p.squashed) {
                ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(0, -14, 22 + (0.35 - caparazonRebote) * 18, 0, Math.PI * 2); ctx.stroke();
            }
            pintado = true;
        } else if (personaje === 'brisa' && brisaImg.complete && brisaImg.naturalWidth) {
            let f;
            const planeandoAhora = !p.onGround && p.vy > 1 && p.vy <= C.GLIDE_FALL + 1;
            if (p.dashTime > 0) f = 9;
            else if (!p.onGround) f = p.vy < 0 ? 6 : (planeandoAhora ? 8 : 7);
            else if (Math.abs(p.vx) > 12) f = 2 + (Math.floor(tiempo / 0.09) % 4);
            else f = Math.floor(tiempo / 0.48) % 2;
            if (fest) f = frameFestejo;
            ctx.drawImage(brisaImg, f * 48, 0, 48, 48, -24, -44, 48, 48);
            pintado = true;
        } else if (personaje === 'ruperto' && rupertoImg.complete && rupertoImg.naturalWidth) {
            let f;
            const lenguaActiva = lenguaRuperto && (lenguaRuperto.estado === 'enganchado' || lenguaRuperto.estado === 'fallo');
            if (lenguaActiva) f = 8;
            else if (p.dashTime > 0) f = 10;
            else if (!p.onGround) f = p.vy < 0 ? 6 : 7;
            else if (Math.abs(p.vx) > 12) f = 2 + (Math.floor(tiempo / 0.12) % 4);
            else f = Math.floor(tiempo / 0.48) % 2;
            if (fest) f = frameFestejo;
            ctx.drawImage(rupertoImg, f * 48, 0, 48, 48, -24, -44, 48, 48);
            pintado = true;
        }
        if (!pintado && slimeImg.complete && slimeImg.naturalWidth) {
            let f = 0;
            if (fest) f = frameFestejo; else if (p.dashTime > 0) f = 8; else if (!p.onGround) f = p.vy < 0 ? 6 : 7; else if (Math.abs(p.vx) > 12) f = 2 + (Math.floor(tiempo / 0.09) % 4); else f = Math.floor(tiempo / 0.48) % 2;
            ctx.drawImage(slimeImg, f * 48, paletaIdx * 48, 48, 48, -24, -46, 48, 48);
        } else if (!pintado) { ctx.fillStyle = '#1b2a3a'; ctx.fillRect(-8, -16, 16, 16); }
        ctx.restore();
    }

    // ---- Jefe 2: Madre Lanzarrocas (cueva, pilares, plataforma alta y rocas) ----
    function datosPlataformaMadre() {
        const pm = arena.plataformaMadre || { x: 300, y: 120, w: 440, h: 18 };
        const centro = pm.x + pm.w / 2;
        const izqCaido = jefe.pilares && jefe.pilares[0] && jefe.pilares[0].vida <= 0;
        const derCaido = jefe.pilares && jefe.pilares[1] && jefe.pilares[1].vida <= 0;
        let tilt = (izqCaido ? -0.05 : 0) + (derCaido ? 0.05 : 0);
        let dy = 0;
        if (jefe.estado === 'derrota') {
            const av = Math.min(1, jefe.estadoT / CFG_LANZARROCAS.DERROTA);
            tilt += (izqCaido && !derCaido ? -1 : 1) * 0.26 * av * av;
            dy = 200 * av * av * av;
        }
        return { pm, centro, tilt, dy, cy: pm.y + pm.h / 2 };
    }

    function dibujarArenaMadre(t) {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#1a1430'); g.addColorStop(0.55, '#2c2145'); g.addColorStop(1, '#3c2c4c');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        // siluetas de roca y cristales de la cueva
        ctx.fillStyle = '#231b3c';
        for (const [rx, rw, rh] of [[0, 90, 190], [90, 70, 120], [180, 100, 70], [300, 60, 40], [560, 80, 50], [660, 90, 130], [750, 60, 200]]) {
            ctx.beginPath(); ctx.moveTo(rx, 390); ctx.lineTo(rx + rw * 0.5, 390 - rh); ctx.lineTo(rx + rw, 390); ctx.closePath(); ctx.fill();
        }
        const br = 0.6 + 0.4 * Math.sin(t / 3.4);
        for (const [cx, cy, w, h, col] of [[70, 240, 26, 70, '150,110,235'], [140, 280, 20, 52, '110,190,240'], [250, 310, 22, 46, '170,130,240'], [555, 300, 24, 56, '130,205,240'], [690, 260, 28, 78, '165,120,235'], [760, 300, 20, 54, '115,185,235'], [330, 60, 22, 46, '150,110,235'], [470, 46, 18, 38, '120,195,240'], [612, 64, 24, 52, '175,130,240']]) {
            ctx.fillStyle = `rgba(${col}, ${(0.32 + 0.18 * br).toFixed(3)})`;
            ctx.beginPath(); ctx.moveTo(cx - w / 2, cy + h); ctx.lineTo(cx, cy); ctx.lineTo(cx + w / 2, cy + h); ctx.closePath(); ctx.fill();
            ctx.fillStyle = `rgba(${col}, ${(0.10 + 0.07 * br).toFixed(3)})`;
            ctx.beginPath(); ctx.arc(cx, cy + h * 0.5, w * 2.2, 0, Math.PI * 2); ctx.fill();
        }
        // suelo de piedra
        if (tilesImg.complete && tilesImg.naturalWidth) {
            for (let y = 390; y < 450; y += 32) for (let x = 0; x < 800; x += 32) ctx.drawImage(tilesImg, 5 * 32, 0, 32, 32, x, y, 32, 32);
            ctx.fillStyle = 'rgba(18, 12, 34, 0.42)'; ctx.fillRect(0, 390, 800, 60);
        } else { ctx.fillStyle = '#3d3244'; ctx.fillRect(0, 390, 800, 60); }
        ctx.fillStyle = 'rgba(220, 200, 255, 0.10)'; ctx.fillRect(0, 390, 800, 3);
        // pilares (0..3 grietas, 4 escombros)
        for (const pl of (jefe.pilares || [])) {
            const idx = pl.vida <= 0 ? 4 : Math.max(0, Math.min(3, (pl.vidaMax || 4) - pl.vida));
            if (pilarImg.complete && pilarImg.naturalWidth) ctx.drawImage(pilarImg, idx * 32, 0, 32, 252, pl.x - 4, pl.y, 32, 252);
            else if (pl.vida > 0) { ctx.fillStyle = '#8a8077'; ctx.fillRect(pl.x, pl.y, pl.w, pl.h); }
        }
        // plataforma alta de la Madre (se inclina si cae un pilar y se desploma en derrota)
        const { pm, centro, tilt, dy, cy } = datosPlataformaMadre();
        ctx.save();
        ctx.translate(centro, cy + dy);
        ctx.rotate(tilt);
        ctx.fillStyle = '#5a4a50'; ctx.fillRect(-pm.w / 2, -pm.h / 2, pm.w, pm.h);
        ctx.fillStyle = '#8b7870'; ctx.fillRect(-pm.w / 2, -pm.h / 2, pm.w, 5);
        ctx.fillStyle = '#3e3238'; ctx.fillRect(-pm.w / 2, pm.h / 2 - 4, pm.w, 4);
        ctx.strokeStyle = '#241c2c'; ctx.lineWidth = 2; ctx.strokeRect(-pm.w / 2 + 1, -pm.h / 2 + 1, pm.w - 2, pm.h - 2);
        ctx.fillStyle = '#5c8c50';
        ctx.beginPath(); ctx.ellipse(-pm.w / 2 + 34, -pm.h / 2, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(pm.w / 2 - 44, -pm.h / 2, 16, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    function frameMadre() {
        const CFG = CFG_LANZARROCAS;
        const durApunta = jefe.fase >= 2 ? CFG.APUNTA_2 : CFG.APUNTA;
        let fila = 0, col = 0;
        switch (jefe.estado) {
        case 'reposo': fila = 0; col = Math.floor(jefe.estadoT * 5) % 4; break;
        case 'apunta': fila = 1; col = Math.min(3, Math.floor(jefe.estadoT / durApunta * 4)); break;
        case 'lanza': fila = 2; col = Math.min(3, Math.floor(jefe.estadoT / CFG.LANZA * 4)); break;
        case 'recupera': fila = 3; col = Math.floor(jefe.estadoT * 8 + jefe.fase) % 4; break;
        case 'enojo': fila = 4; col = Math.floor(jefe.estadoT * 8) % 4; break;
        case 'derrota': fila = 5; col = Math.min(3, Math.floor(jefe.estadoT / (CFG.DERROTA / 4))); break;
        default: break;
        }
        return { fila, col };
    }

    function dibujarMadre(t) {
        if (!jefe || jefe.tipo !== 'lanzarrocas') return;
        // sombra pulsante del objetivo en el suelo (mientras apunta o cae una roca)
        const objetivos = [];
        if (jefe.estado === 'apunta') objetivos.push(jefe.sombraX);
        for (const r of (jefe.rocas || [])) if (r.estado === 'vuelo') objetivos.push(r.targetX);
        for (const tx of objetivos) {
            const pulso = 1 + 0.16 * Math.sin(t * 15);
            ctx.save();
            ctx.fillStyle = 'rgba(12, 8, 24, 0.5)';
            ctx.beginPath(); ctx.ellipse(tx, 388, 26 * pulso, 7 * pulso, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = 'rgba(255, 214, 120, 0.55)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(tx, 388, 26 * pulso, 7 * pulso, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        }
        // Madre sobre la plataforma (hereda su inclinación y caída)
        const { centro, tilt, dy, cy } = datosPlataformaMadre();
        const { fila, col } = frameMadre();
        ctx.save();
        ctx.translate(centro, cy + dy);
        ctx.rotate(tilt);
        ctx.translate(jefe.x - centro, jefe.y - cy);
        if (jefe.dir < 0) ctx.scale(-1, 1);
        if (madreImg.complete && madreImg.naturalWidth) {
            ctx.drawImage(madreImg, col * 112, fila * 112, 112, 112, -56 * ESCALA_MADRE, -106 * ESCALA_MADRE, 112 * ESCALA_MADRE, 112 * ESCALA_MADRE);
        } else {
            ctx.fillStyle = '#a8a196'; ctx.fillRect(-28, -78, 56, 78);
            ctx.fillStyle = '#7bb85e'; ctx.beginPath(); ctx.ellipse(-20, -72, 14, 8, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        // rocas gigantes en coordenadas del mundo
        for (const r of (jefe.rocas || [])) {
            const f = ((Math.floor(r.rot * 8 / (Math.PI * 2)) % 8) + 8) % 8;
            const sq = r.estado === 'aterriza' ? 0.86 + 0.14 * (1 - r.timer / CFG_LANZARROCAS.ATERRIZA) : 1;
            ctx.save();
            ctx.translate(Math.round(r.x), Math.round(r.y));
            ctx.scale(1 + (1 - sq) * 0.9, sq);
            if (rocaImg.complete && rocaImg.naturalWidth) ctx.drawImage(rocaImg, f * 64, 0, 64, 64, -24, -24, 48, 48);
            else { ctx.fillStyle = '#8d847c'; ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill(); }
            ctx.restore();
        }
    }

    // ---- Jefe 3: El Saltarín Mayor (techo de pinchos en una arena al atardecer) ----
    function dibujarArenaSaltarin(t) {
        // cielo de atardecer
        const g = ctx.createLinearGradient(0, 0, 0, 390);
        g.addColorStop(0, '#2f2454'); g.addColorStop(0.42, '#8c3f6a'); g.addColorStop(0.72, '#e8784a'); g.addColorStop(1, '#ffc56e');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        // sol bajo
        ctx.fillStyle = 'rgba(255, 226, 150, 0.26)'; ctx.beginPath(); ctx.arc(628, 306, 92, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe2a0'; ctx.beginPath(); ctx.arc(628, 306, 56, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255, 250, 220, 0.55)'; ctx.beginPath(); ctx.arc(612, 290, 16, 0, Math.PI * 2); ctx.fill();
        // nubes cálidas
        for (const [nx, ny, ns] of [[110, 128, 1.0], [350, 104, 0.7], [520, 150, 0.55], [710, 116, 0.8]]) {
            ctx.fillStyle = 'rgba(255, 232, 214, 0.55)';
            ctx.beginPath();
            ctx.ellipse(nx, ny, 36 * ns, 12 * ns, 0, 0, Math.PI * 2);
            ctx.ellipse(nx - 22 * ns, ny + 4 * ns, 20 * ns, 9 * ns, 0, 0, Math.PI * 2);
            ctx.ellipse(nx + 22 * ns, ny + 3 * ns, 22 * ns, 10 * ns, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        // torre lejana (del Saltarín Mayor) en silueta
        ctx.fillStyle = '#432e5c';
        ctx.fillRect(74, 236, 52, 154);
        ctx.beginPath(); ctx.moveTo(62, 238); ctx.lineTo(100, 186); ctx.lineTo(138, 238); ctx.closePath(); ctx.fill();
        for (let bx = 68; bx < 130; bx += 14) ctx.fillRect(bx, 224, 9, 14);
        ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.moveTo(94, 276); ctx.lineTo(94, 262); ctx.quadraticCurveTo(100, 254, 106, 262); ctx.lineTo(106, 276); ctx.closePath(); ctx.fill();
        // colinas
        ctx.fillStyle = '#4c3160';
        ctx.beginPath(); ctx.ellipse(140, 400, 260, 96, 0, Math.PI, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(690, 400, 280, 110, 0, Math.PI, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#36264c';
        ctx.beginPath(); ctx.ellipse(410, 410, 340, 84, 0, Math.PI, Math.PI * 2); ctx.fill();
        // suelo de piedra del atardecer
        if (tilesImg.complete && tilesImg.naturalWidth) {
            for (let y = 390; y < 450; y += 32) for (let x = 0; x < 800; x += 32) ctx.drawImage(tilesImg, 5 * 32, 0, 32, 32, x, y, 32, 32);
            ctx.fillStyle = 'rgba(46, 26, 54, 0.46)'; ctx.fillRect(0, 390, 800, 60);
        } else { ctx.fillStyle = '#3d3048'; ctx.fillRect(0, 390, 800, 60); }
        ctx.fillStyle = 'rgba(255, 206, 150, 0.22)'; ctx.fillRect(0, 390, 800, 3);
        ctx.fillStyle = 'rgba(16, 10, 26, 0.32)'; ctx.fillRect(0, 393, 800, 4);
        // banda del techo (y = 0..34) de piedra, continua
        ctx.fillStyle = '#6f668c'; ctx.fillRect(0, 0, 800, 34);
        ctx.fillStyle = '#9c92b8'; ctx.fillRect(0, 0, 800, 6);
        ctx.fillStyle = '#3b3256'; ctx.fillRect(0, 28, 800, 6);
        ctx.strokeStyle = 'rgba(40, 32, 62, 0.55)'; ctx.lineWidth = 2;
        for (let x = 24; x < 800; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 34); ctx.stroke(); }
        for (let x = 0; x < 800; x += 96) { ctx.fillStyle = 'rgba(210, 202, 232, 0.22)'; ctx.fillRect(x + 12, 16, 18, 4); }
        // tramos de pinchos colgando (x dentro de arena.techoPinchos)
        for (const z of (arena.techoPinchos || [])) {
            ctx.save();
            ctx.beginPath(); ctx.rect(z.x0, 0, z.x1 - z.x0, 48); ctx.clip();
            const cuadro = (t % 1.6) < 0.2 ? 1 : 0;
            if (techoImg.complete && techoImg.naturalWidth) {
                for (let x = Math.floor(z.x0 / 48) * 48; x < z.x1; x += 48) ctx.drawImage(techoImg, cuadro * 48, 0, 48, 48, x, 0, 48, 48);
            } else {
                ctx.fillStyle = '#262036'; ctx.fillRect(z.x0, 0, z.x1 - z.x0, 34);
                ctx.fillStyle = '#c4ccde';
                for (let x = z.x0 + 6; x < z.x1; x += 12) {
                    ctx.beginPath(); ctx.moveTo(x - 5, 34); ctx.lineTo(x, 47); ctx.lineTo(x + 5, 34); ctx.closePath(); ctx.fill();
                }
            }
            ctx.restore();
        }
    }

    function frameSaltarin() {
        let est = jefe.estado;
        if (est === 'sigue' && saltAturdido > 0) est = 'aturdido';
        if (est === 'pinchado') {
            // 4 cuadros en los primeros 0.4 s y luego se queda colgado con el último
            return { fila: SALTARIN.anim.pinchado.fila, col: Math.min(3, Math.floor(jefe.estadoT / 0.1)) };
        }
        const a = SALTARIN.anim[est] || SALTARIN.anim.sigue;
        let f = Math.floor(Math.max(0, jefe.estadoT) * a.fps);
        f = a.bucle ? (f % a.n) : Math.min(a.n - 1, f);
        return { fila: a.fila, col: f };
    }

    function dibujarSaltarin(t) {
        if (!jefe || jefe.tipo !== 'saltarin') return;
        const s = SALTARIN.escala;
        const bx = Math.round(jefe.x), by = Math.round(jefe.y);
        // sombra en el suelo: se encoge cuando el jefe está en lo alto
        const altura = Math.max(0, 390 - jefe.y);
        const sh = Math.max(0.4, 1 - altura / 420);
        ctx.fillStyle = 'rgba(10, 8, 24, 0.28)';
        ctx.beginPath(); ctx.ellipse(bx, 391, 30 * sh, 7 * sh, 0, 0, Math.PI * 2); ctx.fill();
        const { fila, col } = frameSaltarin();
        ctx.save();
        ctx.translate(bx, by);
        if (jefe.dir < 0) ctx.scale(-1, 1);
        if (saltarinImg.complete && saltarinImg.naturalWidth) {
            ctx.drawImage(saltarinImg, col * 96, fila * 96, 96, 96, -48 * s, -90 * s, 96 * s, 96 * s);
        } else {
            // respaldo vectorial sin imagen
            ctx.fillStyle = '#f48428'; ctx.beginPath(); ctx.ellipse(0, -24, 26, 24, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-9, -32, 5, 0, Math.PI * 2); ctx.arc(9, -32, 5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#2c1a16'; ctx.beginPath(); ctx.arc(-9, -32, 2.2, 0, Math.PI * 2); ctx.arc(9, -32, 2.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        // T3-09/T3-12: marcas de resorte sobre la cabeza según n (aviso de altura)
        if (jefe.estado !== 'derrota' && jefe.estado !== 'pinchado') {
            const n = jefe.n || 0;
            const py = Math.max(58, by - 84);
            const x0 = Math.round(bx - 22);
            for (let k = 0; k < 5; k++) {
                ctx.beginPath(); ctx.arc(x0 + k * 10, py, k < n ? 3.4 : 2.4, 0, Math.PI * 2);
                ctx.fillStyle = k < n ? (n >= 5 ? '#ff6a52' : '#ffc247') : 'rgba(22, 14, 38, 0.42)';
                ctx.fill();
                if (k < n) { ctx.strokeStyle = 'rgba(70, 28, 16, 0.7)'; ctx.lineWidth = 1.4; ctx.stroke(); }
            }
        }
    }

    // ---- Jefe 4: El Guardián del Ácido (sala vertical, 3 válvulas y ácido que sube) ----
    function dibujarArenaGuardian(t) {
        // caverna morada con resplandor del ácido
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#120a24'); g.addColorStop(0.5, '#24123e'); g.addColorStop(1, '#3a1c58');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        // estalactitas del techo
        ctx.fillStyle = '#1c1034';
        for (const [sx, sw, sh] of [[20, 50, 96], [120, 34, 60], [240, 56, 110], [400, 40, 74], [520, 60, 120], [660, 42, 82], [750, 46, 100]]) {
            ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx + sw / 2, sh); ctx.lineTo(sx + sw, 0); ctx.closePath(); ctx.fill();
        }
        // cristales lejanos
        const br = 0.55 + 0.45 * Math.sin(t / 2.4);
        for (const [cx, cy, cw, ch, col] of [[70, 210, 26, 90, '150,110,235'], [220, 180, 20, 70, '110,190,240'], [600, 190, 24, 80, '170,130,240'], [740, 220, 22, 76, '130,205,240']]) {
            ctx.fillStyle = `rgba(${col}, ${(0.2 + 0.1 * br).toFixed(3)})`;
            ctx.beginPath(); ctx.moveTo(cx - cw / 2, cy + ch); ctx.lineTo(cx, cy); ctx.lineTo(cx + cw / 2, cy + ch); ctx.closePath(); ctx.fill();
        }
    }

    function frameGuardian(t) {
        const A = GUARDIAN.anim;
        let clave = 'amenaza';
        if (jefe.estado === 'derrota') {
            const col = Math.min(4, Math.floor(Math.min(1, jefe.derrotaT / CFG_GUARDIAN.DRENAJE_TIEMPO) * 5));
            return { fila: A.derrota.fila, col };
        }
        if (jefe.fase === 3) clave = 'deb2';
        else if (jefe.fase === 2) clave = 'deb1';
        else clave = (jefe.acidTarget == null && jefe.acidY > 40) ? 'sube' : 'amenaza';
        const a = A[clave];
        const f = Math.floor(t * a.fps);
        return { fila: a.fila, col: a.bucle ? (f % a.n) : Math.min(a.n - 1, f) };
    }

    function dibujarGuardianFondo(t) {
        if (!jefe || jefe.tipo !== 'guardian') return;
        const { fila, col } = frameGuardian(t);
        const esc = GUARDIAN.escala * (jefe.fase === 2 ? 0.92 : (jefe.fase === 3 || jefe.estado === 'derrota' ? 0.86 : 1));
        const ac = Math.max(0, Math.min(448, jefe.acidY));
        const gy = GUARDIAN.atras.y - Math.max(0, 448 - ac) * 0.2;
        // sombra/resplandor del cuerpo en el fondo
        ctx.save();
        ctx.fillStyle = 'rgba(150, 90, 220, 0.14)';
        ctx.beginPath(); ctx.ellipse(400, gy - 70, 170, 120, 0, 0, Math.PI * 2); ctx.fill();
        ctx.translate(400, gy);
        ctx.scale(esc, esc);
        if (guardianImg.complete && guardianImg.naturalWidth) {
            ctx.drawImage(guardianImg, col * 144, fila * 144, 144, 144, -72, -138, 144, 144);
        } else {
            // respaldo vectorial sin imagen
            ctx.fillStyle = '#58368f'; ctx.beginPath(); ctx.ellipse(0, -52, 46, 42, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(-16, -62, 8, 0, Math.PI * 2); ctx.arc(16, -62, 8, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#2a1a36'; ctx.beginPath(); ctx.arc(-16, -62, 3.4, 0, Math.PI * 2); ctx.arc(16, -62, 3.4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    function dibujarPlataformasGuardian(t) {
        // repisas de piedra
        for (const pl of arena.plataformas) {
            const x = Math.round(pl.x), y = Math.round(pl.y), w = pl.w, h = pl.h;
            ctx.fillStyle = '#241c3a'; ctx.beginPath();
            ctx.moveTo(x, y + 3); ctx.lineTo(x + 6, y); ctx.lineTo(x + w - 6, y); ctx.lineTo(x + w, y + 3);
            ctx.lineTo(x + w - 8, y + h + 5); ctx.lineTo(x + 8, y + h + 5); ctx.lineTo(x, y + 3); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#4a4070'; ctx.fillRect(x + 6, y, w - 12, 5);
            ctx.fillStyle = '#6f62a4'; ctx.fillRect(x + 10, y, w - 24, 2);
            ctx.fillStyle = '#3a315c'; ctx.fillRect(x + 10, y + h - 3, w - 20, 4);
            // musgo verde
            ctx.fillStyle = 'rgba(108, 168, 104, 0.75)';
            ctx.beginPath(); ctx.ellipse(x + w * 0.26, y + 1, Math.min(18, w * 0.18), 3.4, 0, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(x + w * 0.76, y + 1, Math.min(14, w * 0.14), 3, 0, 0, Math.PI * 2); ctx.fill();
        }
        // válvulas (48x48): cerrada / aviso / prensada con vapor / drenando
        for (const v of (jefe.valvulas || [])) {
            let f = 0;
            if (v.estado === 'cerrada') f = ((t * 1.4 + v.x * 0.01) % 1) < 0.2 ? 1 : 0;
            else if (jefe.estado === 'derrota' && jefe.acidTarget != null) f = 3;
            else f = 2;
            const x = Math.round(v.x), y = Math.round(v.y);
            if (v.estado === 'cerrada') {
                const gl = ctx.createRadialGradient(x, y - 26, 2, x, y - 26, 34);
                gl.addColorStop(0, `rgba(255, 222, 140, ${(0.22 + 0.1 * Math.sin(t * 5)).toFixed(3)})`);
                gl.addColorStop(1, 'rgba(255, 222, 140, 0)');
                ctx.fillStyle = gl; ctx.fillRect(x - 36, y - 62, 72, 70);
            }
            if (valvulaImg.complete && valvulaImg.naturalWidth) {
                ctx.drawImage(valvulaImg, f * 48, 0, 48, 48, x - 24, y - 46, 48, 48);
            } else {
                ctx.fillStyle = v.estado === 'cerrada' ? '#7a6c9c' : '#5a5078';
                ctx.fillRect(x - 18, y - 24, 36, 24);
            }
            // flecha «cáele encima» sobre la válvula pendiente
            if (v.estado === 'cerrada') {
                const bob = Math.sin(t * 4 + v.x) * 3;
                ctx.fillStyle = 'rgba(255, 228, 140, 0.9)';
                ctx.beginPath(); ctx.moveTo(x, y - 54 + bob); ctx.lineTo(x - 7, y - 64 + bob); ctx.lineTo(x + 7, y - 64 + bob); ctx.closePath(); ctx.fill();
            }
        }
    }

    function dibujarAcidoGuardian(t) {
        if (!jefe || jefe.tipo !== 'guardian') return;
        const y = jefe.acidY;
        if (y >= 452) return;
        const g = ctx.createLinearGradient(0, y, 0, 450);
        g.addColorStop(0, 'rgba(202, 136, 250, 0.78)');
        g.addColorStop(0.4, 'rgba(150, 86, 220, 0.78)');
        g.addColorStop(1, 'rgba(74, 30, 122, 0.9)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, 450);
        for (let x = 0; x <= W; x += 8) ctx.lineTo(x, y + Math.sin(x / 30 + t * 2.2) * 3.4 + Math.sin(x / 67 - t * 1.4) * 1.8);
        ctx.lineTo(W, 450);
        ctx.closePath(); ctx.fill();
        // doble cresta de espuma
        for (const [des, al, gr] of [[0, 0.8, 2.6], [5, 0.35, 1.6]]) {
            ctx.strokeStyle = `rgba(240, 206, 255, ${al})`;
            ctx.lineWidth = gr;
            ctx.beginPath();
            for (let x = 0; x <= W; x += 8) {
                const yy = y + des + Math.sin(x / 30 + t * 2.2) * 3.4 + Math.sin(x / 67 - t * 1.4) * 1.8;
                if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
            }
            ctx.stroke();
        }
        // burbujas que suben
        for (let k = 0; k < 14; k++) {
            const ciclo = (t / 1.6 + k * 0.31) % 1;
            const bx = (k * 149 + 37) % W + Math.sin(t * 2 + k) * 6;
            const by = 448 - ciclo * Math.max(10, 448 - y - 6);
            ctx.fillStyle = `rgba(230, 196, 255, ${((1 - ciclo) * 0.65).toFixed(3)})`;
            ctx.beginPath(); ctx.arc(bx, by, 2.2 + (k % 3) * 1.2, 0, Math.PI * 2); ctx.fill();
        }
        // destellos verdes ocasionales
        if (Math.floor(t * 2) % 3 === 0) {
            for (let k = 0; k < 4; k++) {
                const bx = (k * 211 + Math.floor(t * 2) * 53) % W;
                ctx.fillStyle = 'rgba(190, 244, 160, 0.55)';
                ctx.fillRect(bx, y + 6 + (k % 2) * 4, 3, 2);
            }
        }
    }

    // ---- Jefe 5: El Capitán Cerbatana (spec v1.0: torre al atardecer, pared izquierda, palanca -> jaula) ----
    function rectJaulaCapitan() {
        if (!jefe || jefe.tipo !== 'capitan') return { x: 650, y: 15, w: 140, h: 70 };
        const base = ARENA_CAPITAN.jaula;
        const est = jefe.jaulaEstado || 'colgando';
        if (est === 'cayendo') {
            const k = Math.max(0, Math.min(1, (jefe.estadoT || 0) / CFG_CAPITAN.DUR_JAULA_CAE));
            const top = base.y + (92 - base.y) * (k * k);
            return { x: base.x, y: top, w: base.w, h: base.h + (98 - base.h) * k };
        }
        if (est === 'atrapada') return { x: base.x, y: 92, w: base.w, h: 98 };
        if (est === 'reponiendo') {
            const k = Math.max(0, Math.min(1, (jefe.estadoT || 0) / CFG_CAPITAN.DUR_REPONE));
            return { x: base.x, y: 92 + (base.y - 92) * k, w: base.w, h: 98 + (base.h - 98) * k };
        }
        return { x: base.x, y: base.y, w: base.w, h: base.h };
    }

    function palancaPulsada() {
        const e = jefe && jefe.estado;
        return e === 'palanca' || e === 'jaulaCae' || e === 'atrapado' || e === 'reponiendo' || e === 'derrota';
    }

    function puntasPalanca() {
        const L = ARENA_CAPITAN.palanca;
        const pul = palancaPulsada();
        const ang = pul ? Math.PI * 0.70 : -Math.PI * 0.72;
        const largo = 23;
        const pivotX = L.x, pivotY = L.y + 4;
        return { pivotX, pivotY, x: pivotX + Math.cos(ang) * largo, y: pivotY + Math.sin(ang) * largo };
    }

    function dibujarArenaCapitan(t) {
        // muro de torre oscuro con ventanal arqueado al atardecer (atardecer oscurecido/desaturado)
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#141828'); g.addColorStop(0.55, '#221f30'); g.addColorStop(1, '#1b1822');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        // juntas de piedra tenues en los muros laterales
        ctx.strokeStyle = 'rgba(126,112,132,0.10)'; ctx.lineWidth = 1.5;
        for (let y = 38; y < 390; y += 36) {
            ctx.beginPath(); ctx.moveTo(10, y); ctx.lineTo(120, y); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(590, y); ctx.lineTo(W - 10, y); ctx.stroke();
            for (let x = (Math.floor(y / 36) % 2 ? 34 : 58); x < 118; x += 46) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 36); ctx.stroke(); }
            for (let x = (Math.floor(y / 36) % 2 ? 626 : 650); x < W - 12; x += 46) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 36); ctx.stroke(); }
        }
        // ventanal arqueado
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(205, 390); ctx.lineTo(205, 165);
        ctx.quadraticCurveTo(205, 26, 395, 26);
        ctx.quadraticCurveTo(585, 26, 585, 165);
        ctx.lineTo(585, 390); ctx.closePath(); ctx.clip();
        const vg = ctx.createLinearGradient(0, 26, 0, 390);
        vg.addColorStop(0, '#1e2348'); vg.addColorStop(0.42, '#68435c'); vg.addColorStop(0.72, '#99654e'); vg.addColorStop(1, '#b59362');
        ctx.fillStyle = vg; ctx.fillRect(200, 20, 392, 374);
        // sol bajo apagado
        ctx.fillStyle = 'rgba(222,192,138,0.32)'; ctx.beginPath(); ctx.arc(455, 265, 82, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#c9b082'; ctx.beginPath(); ctx.arc(455, 265, 46, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(238,224,184,0.32)'; ctx.beginPath(); ctx.arc(443, 250, 14, 0, Math.PI * 2); ctx.fill();
        // torres lejanas
        for (const [tx, tw, th] of [[226, 36, 128], [276, 28, 166], [326, 40, 142], [506, 34, 120], [550, 26, 156], [390, 20, 102]]) {
            ctx.fillStyle = '#302945'; ctx.fillRect(tx, 390 - th, tw, th);
            ctx.fillStyle = '#402e4e'; ctx.beginPath(); ctx.moveTo(tx - 5, 390 - th); ctx.lineTo(tx + tw / 2, 390 - th - tw * 0.72); ctx.lineTo(tx + tw + 5, 390 - th); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#c9a665'; ctx.fillRect(tx + tw / 2 - 2, 390 - th + 16, 4, 7);
        }
        // nubes apagadas
        for (const [nx, ny, ns] of [[260, 120, 1.0], [500, 150, 0.75], [430, 100, 0.55]]) {
            ctx.fillStyle = 'rgba(196,172,176,0.32)';
            ctx.beginPath(); ctx.ellipse(nx + Math.sin(t / 4 + nx) * 5, ny, 34 * ns, 8 * ns, 0, 0, Math.PI * 2); ctx.fill();
        }
        // parteluces finos del ventanal (no son plataformas)
        ctx.strokeStyle = '#231d32'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(395, 30); ctx.lineTo(395, 390); ctx.stroke();
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(205, 190); ctx.lineTo(585, 190); ctx.moveTo(205, 290); ctx.lineTo(585, 290); ctx.stroke();
        ctx.restore();
        // marco del arco
        ctx.strokeStyle = '#2a2338'; ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(205, 390); ctx.lineTo(205, 165); ctx.quadraticCurveTo(205, 26, 395, 26);
        ctx.quadraticCurveTo(585, 26, 585, 165); ctx.lineTo(585, 390); ctx.stroke();
        // travesaños del techo (vigas de madera oscuras, no repisas)
        ctx.fillStyle = '#1b141c'; ctx.fillRect(0, 0, W, 16);
        ctx.fillStyle = '#342633'; ctx.fillRect(0, 15, W, 4);
        ctx.fillStyle = '#241a24';
        ctx.beginPath(); ctx.moveTo(0, 20); ctx.lineTo(0, 76); ctx.lineTo(56, 20); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(W, 20); ctx.lineTo(W, 76); ctx.lineTo(W - 56, 20); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(112,86,98,0.35)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(40, 20); ctx.moveTo(W, 40); ctx.lineTo(W - 40, 20); ctx.stroke();
        // postes oscuros laterales
        ctx.fillStyle = '#17121b'; ctx.fillRect(0, 16, 10, 374); ctx.fillRect(W - 10, 16, 10, 374);
        // suelo de tablones
        ctx.fillStyle = '#39271f'; ctx.fillRect(0, 390, W, 60);
        const sg = ctx.createLinearGradient(0, 390, 0, 450);
        sg.addColorStop(0, 'rgba(92,64,45,0.55)'); sg.addColorStop(1, 'rgba(18,12,14,0.5)');
        ctx.fillStyle = sg; ctx.fillRect(0, 390, W, 60);
        ctx.fillStyle = '#5b3d2c'; ctx.fillRect(0, 390, W, 6);
        ctx.fillStyle = '#7b5740'; ctx.fillRect(0, 390, W, 2);
        ctx.strokeStyle = 'rgba(22,14,12,0.6)'; ctx.lineWidth = 2;
        for (let x = 8; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 396); ctx.lineTo(x, 450); ctx.stroke(); }
        ctx.fillStyle = 'rgba(18,12,14,0.5)'; ctx.fillRect(0, 393, W, 3);
    }

    function dibujarCompaneroCapitan(img, x, pieY, frame, escala, salto) {
        const y = pieY - salto;
        if (img && img.complete && img.naturalWidth) {
            ctx.drawImage(img, frame * 48, 0, 48, 48, x - 24 * escala, y - 44 * escala, 48 * escala, 48 * escala);
        } else {
            ctx.fillStyle = 'rgba(20,14,28,0.6)';
            ctx.beginPath(); ctx.ellipse(x, y - 18, 12, 16, 0, 0, Math.PI * 2); ctx.fill();
        }
    }

    function dibujarBalconCapitan(t) {
        const bx = 350, by = 136, bw = 226;
        // hueco del balcón bajo el ventanal
        ctx.fillStyle = 'rgba(18,14,28,0.58)';
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 44); ctx.quadraticCurveTo(bx + bw / 2, by - 78, bx + bw, by - 44); ctx.lineTo(bx + bw, by); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(70,54,82,0.7)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 44); ctx.quadraticCurveTo(bx + bw / 2, by - 78, bx + bw, by - 44); ctx.lineTo(bx + bw, by); ctx.stroke();
        // losa
        ctx.fillStyle = '#2a2030'; ctx.fillRect(bx - 8, by, bw + 16, 10);
        ctx.fillStyle = '#57445b'; ctx.fillRect(bx - 8, by, bw + 16, 3);
        // reacción de Brisa, Ruperto y Tula
        const e = jefe.estado;
        let animo = 'idle';
        if (capHurT > 0 || e === 'intro') animo = 'preocupado';
        else if (e === 'sinAire' || e === 'stepBarrage' || e === 'palanca' || e === 'jaulaCae' || e === 'atrapado' || e === 'reponiendo' || e === 'derrota' || jefe.victoria) animo = 'animo';
        const idle = Math.floor(t * 2.2) % 2;
        let fB = idle, fR = idle, fT = idle;
        if (animo === 'animo') { fB = [6, 8][Math.floor(t * 5) % 2]; fR = 6; fT = 12; }
        else if (animo === 'preocupado') { fB = 7; fR = 11; fT = 11; }
        const salto = animo === 'animo' ? Math.abs(Math.sin(t * 7)) * 4 : (animo === 'preocupado' ? Math.sin(t * 5) * 0.7 : 0);
        const esc = 1.12;
        dibujarCompaneroCapitan(brisaImg, 404, by, fB, esc, salto + Math.sin(t * 2.2) * 0.8);
        dibujarCompaneroCapitan(rupertoImg, 462, by, fR, esc, salto * 0.8 + Math.sin(t * 2.2 + 1) * 0.8);
        dibujarCompaneroCapitan(tulaImg, 524, by, fT, esc, salto * 0.6 + Math.sin(t * 2.2 + 2) * 0.6);
        // barandilla delantera del balcón
        ctx.fillStyle = '#3b2d3e'; ctx.fillRect(bx - 6, by - 17, bw + 12, 4);
        for (let k = bx + 4; k < bx + bw; k += 24) ctx.fillRect(k, by - 17, 3, 25);
        ctx.fillStyle = '#5f4b61'; ctx.fillRect(bx - 6, by - 18, bw + 12, 1.5);
    }

    function dibujarCuerdaCapitan(t) {
        const jr = rectJaulaCapitan();
        const tip = puntasPalanca();
        const poleaX = tip.x, nudoX = 720, techoY = 9;
        const tensa = jefe.estado === 'palanca' || jefe.estado === 'jaulaCae';
        const ruta = () => {
            ctx.beginPath();
            ctx.moveTo(tip.x, tip.y);
            ctx.lineTo(poleaX, techoY);
            ctx.lineTo(nudoX, techoY);
            ctx.lineTo(nudoX, jr.y);
            ctx.stroke();
        };
        ctx.save();
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(22,15,18,0.8)'; ctx.lineWidth = 4.6; ruta();
        ctx.strokeStyle = tensa ? '#f1d694' : '#b99969'; ctx.lineWidth = 2.4; ruta();
        if (tensa) {
            ctx.strokeStyle = 'rgba(255,238,178,0.55)'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(tip.x - 1, tip.y - 3); ctx.lineTo(poleaX - 1, techoY); ctx.lineTo(nudoX - 1, techoY); ctx.stroke();
        }
        // poleas
        for (const px of [poleaX, nudoX]) {
            ctx.fillStyle = '#4d3d33'; ctx.beginPath(); ctx.arc(px, techoY, 6.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#c9b07c'; ctx.beginPath(); ctx.arc(px, techoY, 3.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#3a2c28'; ctx.beginPath(); ctx.arc(px, techoY, 1.3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    function dibujarParedYPalancaCapitan(t) {
        const A = ARENA_CAPITAN, w = A.paredMadera, pl = A.plataformaPalanca;
        // pared de madera izquierda x=90..170, y=175..390
        ctx.fillStyle = '#4a3024'; ctx.fillRect(w.x, w.y, w.w, w.h);
        for (let x = w.x; x < w.x + w.w; x += 16) {
            ctx.fillStyle = (((x - w.x) / 16) % 2) ? '#54382a' : '#472d22'; ctx.fillRect(x, w.y, 16, w.h);
            ctx.fillStyle = 'rgba(26,16,12,0.55)'; ctx.fillRect(x, w.y, 2, w.h);
            ctx.fillStyle = 'rgba(190,140,96,0.16)'; ctx.fillRect(x + 3, w.y, 2, w.h);
        }
        for (let y = w.y + 46; y < 390; y += 64) {
            ctx.fillStyle = '#33211a'; ctx.fillRect(w.x, y, w.w, 5);
            ctx.fillStyle = '#6a4833'; ctx.fillRect(w.x, y, w.w, 1.5);
        }
        ctx.fillStyle = '#6c4832'; ctx.fillRect(w.x - 4, w.y - 5, w.w + 8, 6);
        ctx.fillStyle = '#99704d'; ctx.fillRect(w.x - 4, w.y - 6, w.w + 8, 2);
        // plataforma de la palanca x=170..300, y=175..193
        ctx.fillStyle = '#5a3b29'; ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
        ctx.fillStyle = '#8a6041'; ctx.fillRect(pl.x, pl.y, pl.w, 4);
        ctx.fillStyle = '#a67b52'; ctx.fillRect(pl.x, pl.y, pl.w, 1.5);
        ctx.fillStyle = '#37231a'; ctx.fillRect(pl.x, pl.y + pl.h - 4, pl.w, 4);
        for (let x = pl.x + 18; x < pl.x + pl.w; x += 26) { ctx.fillStyle = 'rgba(38,24,16,0.5)'; ctx.fillRect(x, pl.y + 5, 2, pl.h - 8); }
        // soporte bajo la plataforma
        ctx.fillStyle = '#2f1e18'; ctx.beginPath(); ctx.moveTo(pl.x + 8, pl.y + pl.h); ctx.lineTo(pl.x + 28, pl.y + pl.h); ctx.lineTo(pl.x + 28, pl.y + pl.h + 36); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#241713'; ctx.fillRect(pl.x + 28, pl.y + pl.h, 6, 70);
        // trampilla abierta y rampa de retorno (sin teletransporte)
        const abierta = jefe.estado === 'atrapado' || jefe.estado === 'reponiendo' || jefe.estado === 'derrota' || Boolean(capRampa);
        if (abierta) {
            ctx.fillStyle = '#110b0f'; ctx.fillRect(232, pl.y - 2, 54, 7);
            ctx.fillStyle = '#3a2418'; ctx.fillRect(232, pl.y, 3, 7); ctx.fillRect(283, pl.y, 3, 7);
        }
        if (capRampa) {
            const y0 = Math.max(capRampa.y0 + 6, 178);
            ctx.save();
            ctx.strokeStyle = '#2a1812'; ctx.lineWidth = 15; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(capRampa.x0, y0); ctx.lineTo(capRampa.x1, capRampa.y1 - 2); ctx.stroke();
            ctx.strokeStyle = '#7b5538'; ctx.lineWidth = 10; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(capRampa.x0, y0); ctx.lineTo(capRampa.x1, capRampa.y1 - 2); ctx.stroke();
            ctx.strokeStyle = 'rgba(214,170,116,0.55)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(capRampa.x0 - 3, y0 - 2); ctx.lineTo(capRampa.x1 - 3, capRampa.y1 - 6); ctx.stroke();
            ctx.restore();
        }
        // palanca metálica con brazo rojo arriba-izquierda
        const L = A.palanca, tip = puntasPalanca();
        ctx.fillStyle = '#242a36'; ctx.fillRect(L.x - 12, pl.y - 7, 24, 7);
        ctx.fillStyle = '#6f7a8d'; ctx.fillRect(L.x - 12, pl.y - 7, 24, 2);
        ctx.fillStyle = '#3a4252'; ctx.fillRect(L.x - 3, tip.pivotY, 6, pl.y - tip.pivotY);
        ctx.fillStyle = '#a8b3c6'; ctx.fillRect(L.x - 3, tip.pivotY, 2, pl.y - tip.pivotY);
        ctx.fillStyle = '#1f2530'; ctx.beginPath(); ctx.arc(tip.pivotX, tip.pivotY, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#9aa6ba'; ctx.beginPath(); ctx.arc(tip.pivotX, tip.pivotY, 3.4, 0, Math.PI * 2); ctx.fill();
        // brazo rojo
        ctx.strokeStyle = '#35161c'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(tip.pivotX, tip.pivotY); ctx.lineTo(tip.x, tip.y); ctx.stroke();
        ctx.strokeStyle = '#c8323a'; ctx.lineWidth = 5.2;
        ctx.beginPath(); ctx.moveTo(tip.pivotX, tip.pivotY); ctx.lineTo(tip.x, tip.y); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,130,120,0.65)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(tip.pivotX - 1, tip.pivotY - 1); ctx.lineTo(tip.x - 1, tip.y - 1); ctx.stroke();
        // empuñadura roja
        ctx.fillStyle = '#8d1f2a'; ctx.beginPath(); ctx.arc(tip.x, tip.y, 7.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e04a4f'; ctx.beginPath(); ctx.arc(tip.x - 0.5, tip.y - 0.8, 5.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,180,166,0.65)'; ctx.beginPath(); ctx.arc(tip.x - 2.2, tip.y - 2.4, 1.8, 0, Math.PI * 2); ctx.fill();
    }

    function dibujarCeboCapitan(t) {
        const Z = ARENA_CAPITAN.zonaCebo, suelo = arena.suelo.y;
        const enAviso = jefe.estado === 'baitTele' || jefe.estado === 'stepBarrage';
        const pul = 0.5 + 0.5 * Math.sin(t * 5);
        const rep = enAviso ? 0.85 : 0.42;
        const gl = ctx.createLinearGradient(0, suelo - 14, 0, suelo + 8);
        gl.addColorStop(0, 'rgba(255,214,120,0)');
        gl.addColorStop(0.75, `rgba(255,214,120,${(rep * (0.28 + 0.25 * pul)).toFixed(3)})`);
        gl.addColorStop(1, 'rgba(255,214,120,0)');
        ctx.fillStyle = gl; ctx.fillRect(Z.x0, suelo - 14, Z.x1 - Z.x0, 22);
        // huellas luminosas: solo durante el primer ciclo (guiaCebo)
        if (jefe.guiaCebo) {
            const xs = [238, 255, 272, 289];
            for (let k = 0; k < xs.length; k++) {
                const x = xs[k], y = suelo - 4 + (k % 2 ? 1 : 0);
                ctx.save(); ctx.translate(x, y); ctx.rotate(k % 2 ? -0.35 : 0.25);
                ctx.fillStyle = `rgba(255,232,150,${(0.55 + 0.3 * pul).toFixed(3)})`;
                ctx.beginPath(); ctx.ellipse(0, 0, 4.2, 7.2, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = `rgba(255,246,200,${(0.35 + 0.2 * pul).toFixed(3)})`;
                ctx.beginPath(); ctx.ellipse(-1, -1.5, 2.6, 4.6, 0, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }
        }
        if (enAviso) {
            ctx.strokeStyle = `rgba(255,224,130,${(0.4 + 0.35 * pul).toFixed(3)})`; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
            ctx.beginPath(); ctx.moveTo(Z.x0, suelo - 1); ctx.lineTo(Z.x1, suelo - 1); ctx.stroke(); ctx.setLineDash([]);
        }
    }

    function dibujarCajaCapitan(t) {
        const c = ARENA_CAPITAN.caja;
        if (jefe.cajaViva !== false) {
            ctx.fillStyle = 'rgba(12,9,14,0.35)'; ctx.beginPath(); ctx.ellipse(c.x + c.w / 2, c.y + c.h + 2, c.w / 2 + 4, 5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#6b452e'; ctx.fillRect(c.x, c.y, c.w, c.h);
            ctx.fillStyle = '#8a5d3c'; ctx.fillRect(c.x, c.y, c.w, 4);
            ctx.fillStyle = '#4a2d1e'; ctx.fillRect(c.x, c.y + c.h - 4, c.w, 4);
            ctx.strokeStyle = 'rgba(46,27,18,0.65)'; ctx.lineWidth = 1.5;
            for (let y = c.y + 10; y < c.y + c.h; y += 10) { ctx.beginPath(); ctx.moveTo(c.x, y); ctx.lineTo(c.x + c.w, y); ctx.stroke(); }
            ctx.strokeStyle = '#3a2217'; ctx.lineWidth = 3; ctx.strokeRect(c.x + 1.5, c.y + 1.5, c.w - 3, c.h - 3);
            ctx.strokeStyle = 'rgba(58,34,23,0.75)'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(c.x + 4, c.y + 4); ctx.lineTo(c.x + c.w - 4, c.y + c.h - 4); ctx.moveTo(c.x + c.w - 4, c.y + 4); ctx.lineTo(c.x + 4, c.y + c.h - 4); ctx.stroke();
            ctx.fillStyle = '#8f96a4';
            for (const [nx, ny] of [[c.x + 4, c.y + 4], [c.x + c.w - 4, c.y + 4], [c.x + 4, c.y + c.h - 4], [c.x + c.w - 4, c.y + c.h - 4]]) { ctx.beginPath(); ctx.arc(nx, ny, 1.8, 0, Math.PI * 2); ctx.fill(); }
            const dano = CFG_CAPITAN.CAJA_VIDA - (jefe.cajaVida != null ? jefe.cajaVida : CFG_CAPITAN.CAJA_VIDA);
            if (dano > 0) {
                ctx.strokeStyle = 'rgba(22,12,10,0.8)'; ctx.lineWidth = 1.4;
                for (let k = 0; k < dano; k++) {
                    const sx = c.x + 6 + ((k * 13) % 28), sy = c.y + 6 + ((k * 17) % 24);
                    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 5, sy + 6); ctx.lineTo(sx + 2, sy + 11); ctx.stroke();
                }
            }
        } else {
            // restos de la caja rota (no sólidos)
            ctx.fillStyle = '#4a2d1e'; ctx.fillRect(c.x + 2, c.y + c.h - 5, 16, 4); ctx.fillRect(c.x + 18, c.y + c.h - 4, 18, 3);
            ctx.fillStyle = '#755038'; ctx.fillRect(c.x + 8, c.y + c.h - 8, 12, 2);
            ctx.save(); ctx.translate(c.x + 30, c.y + c.h - 6); ctx.rotate(-0.35); ctx.fillRect(-8, -2, 16, 3); ctx.restore();
        }
    }

    function dibujarPlataformaCapitan(t) {
        const pc = ARENA_CAPITAN.plataformaCapitan;
        ctx.fillStyle = '#221a26'; ctx.fillRect(pc.x + 10, pc.y + pc.h, pc.w - 20, 10);
        ctx.fillStyle = '#2e2020'; ctx.fillRect(pc.x + 12, pc.y + pc.h, 8, 60);
        ctx.fillStyle = '#4a3024'; ctx.fillRect(pc.x, pc.y, pc.w, pc.h);
        ctx.fillStyle = '#7a5438'; ctx.fillRect(pc.x, pc.y, pc.w, 4);
        ctx.fillStyle = '#9a704b'; ctx.fillRect(pc.x, pc.y, pc.w, 1.5);
        ctx.fillStyle = '#2c1c16'; ctx.fillRect(pc.x, pc.y + pc.h - 4, pc.w, 4);
        for (let x = pc.x + 20; x < pc.x + pc.w; x += 26) { ctx.fillStyle = 'rgba(34,20,16,0.45)'; ctx.fillRect(x, pc.y + 5, 2, pc.h - 9); }
        ctx.fillStyle = '#2a1c18'; ctx.beginPath(); ctx.moveTo(pc.x, pc.y + pc.h); ctx.lineTo(pc.x + 14, pc.y + pc.h); ctx.lineTo(pc.x, pc.y + pc.h + 34); ctx.closePath(); ctx.fill();
    }

    function dibujarJaulaCapitan(t) {
        const r = rectJaulaCapitan();
        const x = r.x, y = r.y, w = r.w, h = r.h;
        const atrapada = jefe.jaulaEstado === 'atrapada';
        ctx.save();
        ctx.fillStyle = '#3b2c26'; ctx.fillRect(x, y, w, 10); ctx.fillRect(x, y + h - 10, w, 10);
        ctx.fillStyle = '#7c6548'; ctx.fillRect(x + 2, y + 2, w - 4, 3); ctx.fillRect(x + 2, y + h - 9, w - 4, 3);
        for (let k = 1; k < 8; k++) {
            const bx = x + (w * k) / 8;
            ctx.fillStyle = 'rgba(26,18,22,0.85)'; ctx.fillRect(bx - 2, y + 8, 4, h - 16);
            ctx.fillStyle = atrapada ? '#f2cc74' : '#927e5d'; ctx.fillRect(bx - 1, y + 8, 2, h - 16);
        }
        ctx.fillStyle = 'rgba(40,28,24,0.75)';
        ctx.fillRect(x + 3, y + h * 0.34, w - 6, 3);
        ctx.fillRect(x + 3, y + h * 0.68, w - 6, 3);
        ctx.fillStyle = '#c9b07a';
        for (const px of [x + 8, x + w - 8]) {
            ctx.beginPath(); ctx.arc(px, y + 5, 2.2, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(px, y + h - 5, 2.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = '#9b855a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x + w / 2, y - 2, 5, Math.PI, 0); ctx.stroke();
        if (atrapada) {
            const pul = 0.5 + 0.5 * Math.sin(t * 10);
            ctx.fillStyle = `rgba(255,214,110,${(0.35 + 0.3 * pul).toFixed(3)})`;
            ctx.fillRect(x + 8, y + h - 22, w - 16, 4);
        }
        ctx.restore();
    }

    function dibujarEscalonesCapitan(t) {
        if (!jefe || jefe.tipo !== 'capitan') return;
        for (const e of (jefe.escalones || [])) {
            if (e.estado === 'vuelo') {
                const pos = posEscalonCapitan(e);
                const ang = Math.atan2(pos.y - e.y0, pos.x - e.x0);
                ctx.strokeStyle = 'rgba(255,214,140,0.35)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(pos.x, pos.y); ctx.lineTo(pos.x + Math.cos(ang) * 20, pos.y + Math.sin(ang) * 20); ctx.stroke();
                ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(ang);
                // dardo grueso en vuelo (vectorial: forma distinta, plumas naranjas y banda blanca)
                ctx.fillStyle = '#2a1610'; ctx.fillRect(-18, -4.5, 35, 9);
                ctx.fillStyle = '#a96c3d'; ctx.fillRect(-17, -3.5, 33, 7);
                ctx.fillStyle = '#d19a62'; ctx.fillRect(-17, -3.5, 33, 2);
                ctx.fillStyle = '#f4f1e8'; ctx.fillRect(7, -5, 4, 10);
                ctx.fillStyle = '#d96a22'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(25, -9); ctx.lineTo(20, 0); ctx.lineTo(25, 9); ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#f28c3a'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(23, -6); ctx.lineTo(20, 0); ctx.lineTo(23, 6); ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#d6dde8'; ctx.beginPath(); ctx.moveTo(-21, 0); ctx.lineTo(-13, -5); ctx.lineTo(-13, 5); ctx.closePath(); ctx.fill();
                ctx.restore();
                continue;
            }
            if (e.estado !== 'clavado' && e.estado !== 'temblando') continue;
            const temblando = e.estado === 'temblando';
            const jx = temblando ? Math.sin(t * 65 + e.idx * 1.7) * 1.6 : 0;
            const jy = temblando ? Math.cos(t * 53 + e.idx) * 1.0 : 0;
            const parpadea = e.aviso && Math.floor(t * 12) % 2 === 0;
            ctx.save();
            ctx.translate(jx, jy);
            if (parpadea) ctx.globalAlpha = 0.55;
            if (e.aviso) {
                const pul = 0.5 + 0.5 * Math.sin(t * 14 + e.idx);
                ctx.fillStyle = `rgba(255,150,70,${(0.18 + 0.22 * pul).toFixed(3)})`;
                ctx.fillRect(e.x - 4, e.y - 4, e.w + 8, e.h + 8);
                ctx.strokeStyle = `rgba(255,226,150,${(0.5 + 0.4 * pul).toFixed(3)})`; ctx.lineWidth = 1.5;
                ctx.strokeRect(e.x - 2.5, e.y - 2.5, e.w + 5, e.h + 5);
            }
            const cy = e.y + e.h / 2;
            // asta de madera dentro del rectángulo sólido
            ctx.fillStyle = '#2a1610'; ctx.fillRect(e.x + 2, cy - 4.5, e.w - 2, 9);
            ctx.fillStyle = '#9a6238'; ctx.fillRect(e.x + 2, cy - 3.5, e.w - 2, 7);
            ctx.fillStyle = '#c79158'; ctx.fillRect(e.x + 2, cy - 3.5, e.w - 2, 2);
            // punta metálica clavada en la pared izquierda
            ctx.fillStyle = '#1f1414'; ctx.beginPath(); ctx.moveTo(e.x - 5, cy); ctx.lineTo(e.x + 8, cy - 6); ctx.lineTo(e.x + 8, cy + 6); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#cfd7e3'; ctx.beginPath(); ctx.moveTo(e.x - 3, cy); ctx.lineTo(e.x + 7, cy - 4.5); ctx.lineTo(e.x + 7, cy + 4.5); ctx.closePath(); ctx.fill();
            // banda blanca
            ctx.fillStyle = '#f4f1e8'; ctx.fillRect(e.x + e.w - 20, cy - 5.5, 5, 11);
            ctx.fillStyle = '#c9c4b6'; ctx.fillRect(e.x + e.w - 20, cy + 2, 5, 2);
            // plumas naranjas grandes a la derecha
            ctx.fillStyle = '#d96a22'; ctx.beginPath(); ctx.moveTo(e.x + e.w - 15, cy); ctx.lineTo(e.x + e.w + 4, cy - 10); ctx.lineTo(e.x + e.w - 1, cy); ctx.lineTo(e.x + e.w + 4, cy + 10); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#f28c3a'; ctx.beginPath(); ctx.moveTo(e.x + e.w - 15, cy); ctx.lineTo(e.x + e.w + 1, cy - 7); ctx.lineTo(e.x + e.w - 1, cy); ctx.lineTo(e.x + e.w + 1, cy + 7); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#5c2c12'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(e.x + e.w - 13, cy); ctx.lineTo(e.x + e.w + 2, cy - 6); ctx.moveTo(e.x + e.w - 13, cy); ctx.lineTo(e.x + e.w + 2, cy + 6); ctx.stroke();
            ctx.strokeStyle = '#2a1610'; ctx.lineWidth = 1.4; ctx.strokeRect(e.x + 2, cy - 4.5, e.w - 2, 9);
            // cara superior sólida
            ctx.fillStyle = 'rgba(255,236,196,0.55)'; ctx.fillRect(e.x + 3, e.y, e.w - 5, 1.6);
            ctx.restore();
        }
    }

    function dibujarDardosCapitan(t) {
        if (!jefe || jefe.tipo !== 'capitan') return;
        for (const d of (jefe.dardos || [])) {
            if (!d.alive) continue;
            const f = d.tipo === 'alto' ? 1 : d.tipo === 'bajo' ? 2 : 0;
            // estela clara
            const grad = ctx.createLinearGradient(d.x + 6, d.y, d.x + 42, d.y);
            grad.addColorStop(0, 'rgba(236,246,255,0.68)');
            grad.addColorStop(1, 'rgba(236,246,255,0)');
            ctx.strokeStyle = grad; ctx.lineWidth = 3; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(d.x + 6, d.y); ctx.lineTo(d.x + 42, d.y); ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,0.32)'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(d.x + 9, d.y - 3); ctx.lineTo(d.x + 30, d.y - 3); ctx.stroke();
            if (dardosJefeImg.complete && dardosJefeImg.naturalWidth) {
                ctx.drawImage(dardosJefeImg, f * 48, 0, 48, 48, Math.round(d.x) - 24, Math.round(d.y) - 24, 48, 48);
            } else {
                ctx.strokeStyle = '#2a1610'; ctx.lineWidth = 5;
                ctx.beginPath(); ctx.moveTo(d.x - 12, d.y); ctx.lineTo(d.x + 12, d.y); ctx.stroke();
                ctx.strokeStyle = f === 1 ? '#8bc4f0' : f === 2 ? '#e8a060' : '#d8c8a0'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.moveTo(d.x - 12, d.y); ctx.lineTo(d.x + 12, d.y); ctx.stroke();
                ctx.fillStyle = '#d6dde8'; ctx.beginPath(); ctx.moveTo(d.x - 18, d.y); ctx.lineTo(d.x - 11, d.y - 3.5); ctx.lineTo(d.x - 11, d.y + 3.5); ctx.closePath(); ctx.fill();
            }
        }
    }

    function dibujarAstillasCapitan(t) {
        if (!jefe || jefe.tipo !== 'capitan') return;
        for (const s of (jefe.astillas || [])) {
            if (s.estado === 'sombra') {
                const k = Math.min(1, (s.t || 0) / CFG_CAPITAN.ASTILLA_AVISO);
                const pul = 0.5 + 0.5 * Math.sin(t * 16);
                ctx.fillStyle = `rgba(14,10,12,${(0.25 + 0.35 * k).toFixed(3)})`;
                ctx.beginPath(); ctx.ellipse(s.x, 389, 4 + 8 * k, 2 + 3 * k, 0, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = `rgba(255,170,90,${(0.4 + 0.4 * pul).toFixed(3)})`; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.ellipse(s.x, 389, 4 + 8 * k, 2 + 3 * k, 0, 0, Math.PI * 2); ctx.stroke();
                ctx.fillStyle = `rgba(255,214,130,${(0.35 + 0.35 * pul).toFixed(3)})`;
                const ty = 346 - 6 * Math.sin(k * Math.PI);
                ctx.beginPath(); ctx.moveTo(s.x, ty); ctx.lineTo(s.x - 5, ty + 10); ctx.lineTo(s.x + 5, ty + 10); ctx.closePath(); ctx.fill();
            } else if (s.estado === 'cae') {
                ctx.fillStyle = 'rgba(14,10,12,0.3)'; ctx.beginPath(); ctx.ellipse(s.x, 389, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = 'rgba(255,220,170,0.25)'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(s.x, s.y - 22); ctx.lineTo(s.x, s.y - 8); ctx.stroke();
                ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(t * 18 + s.x);
                ctx.fillStyle = '#2a1610'; ctx.fillRect(-5.5, -9.5, 11, 19);
                ctx.fillStyle = '#a36a3c'; ctx.fillRect(-4.5, -8.5, 9, 17);
                ctx.fillStyle = '#d6a066'; ctx.fillRect(-4.5, -8.5, 3, 17);
                ctx.fillStyle = '#f0e6d2'; ctx.fillRect(-4.5, -1, 9, 2.2);
                ctx.strokeStyle = '#2a1610'; ctx.lineWidth = 1.2; ctx.strokeRect(-4.5, -8.5, 9, 17);
                ctx.restore();
            }
        }
    }

    function dibujarBarrilCapitan(x, y, r, rot) {
        ctx.save(); ctx.translate(x, y);
        ctx.fillStyle = '#24161a'; ctx.beginPath(); ctx.arc(0, 0, r + 2, 0, Math.PI * 2); ctx.fill();
        ctx.rotate(rot);
        ctx.fillStyle = '#7a5130'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#3d2516'; ctx.lineWidth = 2;
        for (let k = 0; k < 4; k++) {
            const a = k * Math.PI / 4;
            ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(-Math.cos(a) * r, -Math.sin(a) * r); ctx.stroke();
        }
        ctx.strokeStyle = '#9aa4b4'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, r - 3, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#5d6675'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(0, 0, r - 7, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(255,220,170,0.25)'; ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.35, r * 0.35, r * 0.18, -0.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e2c58a'; ctx.beginPath(); ctx.arc(r * 0.55, 0, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    function dibujarBarrilesCapitan(t) {
        if (!jefe || jefe.tipo !== 'capitan') return;
        for (const b of (jefe.barriles || [])) {
            if (b.estado === 'aviso') {
                const k = Math.min(1, (b.t || 0) / CFG_CAPITAN.BARRIL_AVISO);
                const pul = 0.5 + 0.5 * Math.sin(t * 18);
                ctx.fillStyle = `rgba(12,9,12,${(0.28 + 0.3 * k).toFixed(3)})`;
                ctx.beginPath(); ctx.ellipse(b.x, 389, 10 + 10 * k, 4 + 3 * k, 0, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = `rgba(255,150,80,${(0.35 + 0.4 * pul).toFixed(3)})`; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.ellipse(b.x, 389, 10 + 10 * k, 4 + 3 * k, 0, 0, Math.PI * 2); ctx.stroke();
                ctx.save(); ctx.globalAlpha = 0.32 + 0.3 * k;
                dibujarBarrilCapitan(b.x, 390 - b.radio - (1 - k) * 18, b.radio, 0);
                ctx.restore();
            } else if (b.estado === 'rueda') {
                ctx.fillStyle = 'rgba(12,9,12,0.32)'; ctx.beginPath(); ctx.ellipse(b.x, 389, b.radio, 5, 0, 0, Math.PI * 2); ctx.fill();
                dibujarBarrilCapitan(b.x, b.y, b.radio, -b.x / b.radio);
            }
        }
    }

    function dibujarTelegrafiasCapitan(t) {
        if (!jefe || jefe.tipo !== 'capitan') return;
        const drawLane = (y, color, prog) => {
            if (y == null) return;
            const alpha = 0.26 + 0.36 * (0.5 + 0.5 * Math.sin(t * 26));
            ctx.save();
            ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.lineWidth = 2.2; ctx.setLineDash([7, 5]);
            ctx.beginPath(); ctx.moveTo(176, y); ctx.lineTo(648, y); ctx.stroke();
            ctx.setLineDash([]);
            ctx.globalAlpha = Math.min(1, alpha + 0.2); ctx.fillStyle = color;
            ctx.beginPath(); ctx.moveTo(176, y); ctx.lineTo(188, y - 5); ctx.lineTo(188, y + 5); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.arc(648, y, 3.2, 0, Math.PI * 2); ctx.fill();
            const p = Math.max(0, Math.min(1, prog || 0));
            ctx.globalAlpha = 0.85; ctx.fillRect(654, y - 1.5, 22 * p, 3);
            ctx.strokeStyle = 'rgba(10,8,14,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(654, y - 1.5, 22, 3);
            ctx.restore();
        };
        const e = jefe.estado;
        if (e === 'aimedTele') drawLane(jefe.lane, '#ffd166', (jefe.estadoT || 0) / CFG_CAPITAN.TELEGRAFIA);
        else if (e === 'aimedBurst' && jefe.rafagaFase === 1) drawLane(jefe.lane, '#ff9f5a', (jefe.reaimT || 0) / CFG_CAPITAN.REAIM_TELEGRAFIA);
        else if (e === 'doubleTele') {
            drawLane(jefe.laneAlto, '#ffd166', (jefe.estadoT || 0) / CFG_CAPITAN.TELEGRAFIA);
            drawLane(jefe.laneBajo, '#ff9f5a', (jefe.estadoT || 0) / CFG_CAPITAN.TELEGRAFIA);
        } else if (e === 'punishTele') drawLane(jefe.lane, '#ff7c7c', (jefe.estadoT || 0) / CFG_CAPITAN.TELEGRAFIA_CORTA);
        else if (e === 'special' && (jefe.fase === 1 || jefe.fase === 3) && jefe.estadoT < CFG_CAPITAN.TELEGRAFIA_CORTA) {
            drawLane(jefe.especialLane, '#ff7c7c', (jefe.estadoT || 0) / CFG_CAPITAN.TELEGRAFIA_CORTA);
        }
    }

    function frameCapitan(t) {
        const A = CAPITAN.anim;
        const F = CFG_CAPITAN.FASES[(jefe.fase || 1) - 1] || CFG_CAPITAN.FASES[0];
        const e = jefe.estado;
        let clave = 'guardia';
        if (e === 'aimedBurst' || e === 'punishBurst') clave = 'rafaga';
        else if (e === 'doubleLane1' || e === 'doubleGap' || e === 'doubleLane2') clave = 'doble';
        else if (e === 'special') clave = F.especial === 'rafagaCorta' ? 'rafaga' : 'doble';
        else if (e === 'stepBarrage') clave = 'escalon';
        else if (e === 'sinAire') clave = 'sinAire';
        else if (e === 'recover') clave = 'recupera';
        else if (e === 'derrota') clave = 'derrota';
        const a = A[clave] || A.guardia;
        let col;
        if (e === 'derrota') col = Math.min(a.n - 1, Math.floor(Math.min(1, (jefe.derrotaT || 0) / CFG_CAPITAN.DERROTA) * a.n));
        else if (e === 'recover') col = Math.min(a.n - 1, Math.floor(Math.min(1, (jefe.estadoT || 0) / CFG_CAPITAN.DUR_RECUPERA) * a.n));
        else if (e === 'palanca' || e === 'jaulaCae' || e === 'atrapado' || e === 'reponiendo') col = 0;
        else if (e === 'intro') col = Math.floor((jefe.estadoT || t) * 4) % a.n;
        else col = Math.floor(Math.max(0, jefe.estadoT || 0) * a.fps) % a.n;
        return { fila: a.fila, col };
    }

    function dibujarCapitan(t) {
        if (!jefe || jefe.tipo !== 'capitan') return;
        const { fila, col } = frameCapitan(t);
        const bx = Math.round(jefe.x), by = Math.round(jefe.y);
        ctx.fillStyle = 'rgba(10,8,14,0.3)';
        ctx.beginPath(); ctx.ellipse(bx, by + 1, 48, 7, 0, 0, Math.PI * 2); ctx.fill();
        if (jefe.estado === 'sinAire') {
            const pul = 0.5 + 0.5 * Math.sin(t * 7);
            ctx.fillStyle = `rgba(170,116,238,${(0.12 + 0.10 * pul).toFixed(3)})`;
            ctx.beginPath(); ctx.ellipse(bx, by - 52, 64, 58, 0, 0, Math.PI * 2); ctx.fill();
        }
        let mx = 0, my = 0;
        if (jefe.estado === 'intro') { mx = Math.sin(t * 23) * 1.6; my = -Math.abs(Math.sin(t * 12)) * 2.2; }
        if (jefe.estado === 'atrapado' && jefe.estadoT > 1.1) { mx = Math.sin(t * 55) * 1.5; }
        ctx.save();
        ctx.translate(bx + mx, by + my);
        ctx.scale(CAPITAN.escala, CAPITAN.escala);
        if (capitanImg.complete && capitanImg.naturalWidth) {
            ctx.drawImage(capitanImg, col * 96, fila * 96, 96, 96, -48, -90, 96, 96);
        } else {
            const colBody = jefe.estado === 'sinAire' || jefe.estado === 'derrota' ? '#9666c4' : '#4abeb0';
            ctx.fillStyle = colBody; ctx.beginPath(); ctx.ellipse(0, -28, 24, 26, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#c8323a'; ctx.beginPath(); ctx.moveTo(-24, -42); ctx.lineTo(22, -48); ctx.lineTo(28, -32); ctx.lineTo(-22, -26); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#8d1f2a'; ctx.beginPath(); ctx.moveTo(-24, -34); ctx.lineTo(-38, -22); ctx.lineTo(-28, -20); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#9c6a40'; ctx.fillRect(-46, -34, 36, 7);
            ctx.fillStyle = '#fcf8f0'; ctx.beginPath(); ctx.arc(-9, -30, 5, 0, Math.PI * 2); ctx.arc(8, -30, 5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#1e1824'; ctx.beginPath(); ctx.arc(-9, -30, 2.3, 0, Math.PI * 2); ctx.arc(8, -30, 2.3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        // jadeo en Sin aire
        if (jefe.estado === 'sinAire') {
            const pul = (t * 1.6) % 1;
            ctx.fillStyle = `rgba(214,190,246,${(0.5 * (1 - pul)).toFixed(3)})`;
            ctx.beginPath(); ctx.arc(bx - 44 - pul * 14, by - 54 - pul * 8, 4 + pul * 3, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(bx - 54 - pul * 16, by - 62 - pul * 10, 2.6 + pul * 2, 0, Math.PI * 2); ctx.fill();
        }
    }

    function dibujarIntroCapitan(t) {
        if (!jefe || jefe.tipo !== 'capitan' || jefe.estado !== 'intro') return;
        const pul = 0.5 + 0.5 * Math.sin(t * 7);
        const jr = rectJaulaCapitan();
        const L = ARENA_CAPITAN.palanca;
        ctx.save();
        // destaca la jaula
        ctx.strokeStyle = `rgba(255,220,120,${(0.55 + 0.35 * pul).toFixed(3)})`; ctx.lineWidth = 3; ctx.setLineDash([7, 5]);
        ctx.strokeRect(jr.x - 6, jr.y - 6, jr.w + 12, jr.h + 12);
        ctx.setLineDash([]);
        const fy = jr.y - 22 - Math.sin(t * 6) * 3;
        ctx.fillStyle = `rgba(255,224,132,${(0.7 + 0.25 * pul).toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(jr.x + jr.w / 2, fy + 12); ctx.lineTo(jr.x + jr.w / 2 - 8, fy); ctx.lineTo(jr.x + jr.w / 2 + 8, fy); ctx.closePath(); ctx.fill();
        // destaca la palanca
        ctx.strokeStyle = `rgba(255,220,120,${(0.5 + 0.35 * pul).toFixed(3)})`; ctx.lineWidth = 3; ctx.setLineDash([6, 4]);
        ctx.strokeRect(L.x - 26, 136, 52, 44);
        ctx.setLineDash([]);
        const fy2 = 122 - Math.sin(t * 6 + 1) * 3;
        ctx.fillStyle = `rgba(255,224,132,${(0.7 + 0.25 * pul).toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(L.x, fy2 + 12); ctx.lineTo(L.x - 8, fy2); ctx.lineTo(L.x + 8, fy2); ctx.closePath(); ctx.fill();
        // bocadillo de risa del Capitán
        const bx = 548, by = 56 + Math.sin(t * 9) * 2;
        ctx.fillStyle = 'rgba(20,14,26,0.86)'; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') ctx.roundRect(bx, by, 90, 32, 8); else ctx.rect(bx, by, 90, 32);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffd166'; ctx.font = 'italic bold 15px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('¡JA JA JA!', bx + 45, by + 16);
        ctx.beginPath(); ctx.moveTo(bx + 72, by + 31); ctx.lineTo(bx + 84, by + 45); ctx.lineTo(bx + 58, by + 31); ctx.closePath();
        ctx.fillStyle = 'rgba(20,14,26,0.86)'; ctx.fill(); ctx.strokeStyle = '#ffd166'; ctx.stroke();
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.restore();
    }

    function dibujarFondoPrueba() {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#7fb6de'); g.addColorStop(1, '#d9eef7');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#a8d5c8'; ctx.beginPath(); ctx.ellipse(640, 430, 300, 150, 0, Math.PI, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8cc4a8'; ctx.beginPath(); ctx.ellipse(120, 440, 260, 110, 0, Math.PI, Math.PI * 2); ctx.fill();
    }

    // HUD mínimo del Jefe 5: solo corazones, 3 iconos de jaula (avances) y barra de aire del Capitán.
    function dibujarCorazonHUD(cx, cy, s, lleno) {
        ctx.save(); ctx.translate(cx, cy);
        ctx.beginPath();
        ctx.moveTo(0, s * 0.38);
        ctx.bezierCurveTo(-s * 1.25, -s * 0.25, -s * 0.55, -s * 1.15, 0, -s * 0.45);
        ctx.bezierCurveTo(s * 0.55, -s * 1.15, s * 1.25, -s * 0.25, 0, s * 0.38);
        ctx.closePath();
        ctx.fillStyle = lleno ? '#ff5f6d' : 'rgba(20,16,28,0.68)';
        ctx.fill();
        ctx.strokeStyle = lleno ? '#5a1720' : 'rgba(230,230,245,0.42)';
        ctx.lineWidth = 2; ctx.stroke();
        if (lleno) {
            ctx.fillStyle = 'rgba(255,214,214,0.55)';
            ctx.beginPath(); ctx.ellipse(-s * 0.38, -s * 0.42, s * 0.2, s * 0.13, -0.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    function dibujarIconoJaulaHUD(cx, cy, s, lleno, t) {
        ctx.save(); ctx.translate(cx, cy);
        ctx.strokeStyle = lleno ? '#ffe08a' : 'rgba(230,230,245,0.45)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, -s * 1.02, s * 0.28, Math.PI, 0); ctx.stroke();
        ctx.fillStyle = lleno ? 'rgba(255,209,102,0.95)' : 'rgba(20,16,28,0.68)';
        ctx.fillRect(-s * 0.82, -s * 0.78, s * 1.64, s * 1.55);
        ctx.strokeStyle = lleno ? '#8a4b12' : 'rgba(230,230,245,0.45)'; ctx.lineWidth = 2;
        ctx.strokeRect(-s * 0.82, -s * 0.78, s * 1.64, s * 1.55);
        ctx.strokeStyle = lleno ? '#6b3a10' : 'rgba(230,230,245,0.4)'; ctx.lineWidth = 1.4;
        for (const px of [-s * 0.34, 0, s * 0.34]) { ctx.beginPath(); ctx.moveTo(px, -s * 0.72); ctx.lineTo(px, s * 0.7); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(-s * 0.76, -s * 0.12); ctx.lineTo(s * 0.76, -s * 0.12); ctx.moveTo(-s * 0.76, s * 0.32); ctx.lineTo(s * 0.76, s * 0.32); ctx.stroke();
        if (lleno) {
            const pul = 0.5 + 0.5 * Math.sin(t * 6 + cx);
            ctx.fillStyle = `rgba(255,246,200,${(0.5 + 0.4 * pul).toFixed(3)})`;
            ctx.beginPath(); ctx.arc(0, -s * 0.1, s * 0.16, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    function dibujarHUDCapitan() {
        const t = tiempo;
        for (let k = 0; k < 3; k++) dibujarCorazonHUD(30 + k * 32, 26, 11, k < lives);
        for (let k = 0; k < 3; k++) dibujarIconoJaulaHUD(132 + k * 34, 26, 10, k < (jefe.avances || 0), t);
        // barra de aire del Capitán (se vacía en Sin aire y se rellena al recuperarse)
        const F = CFG_CAPITAN.FASES[(jefe.fase || 1) - 1] || CFG_CAPITAN.FASES[0];
        let aire = 1, colBar = '#63d8c8', borde = 'rgba(230,246,244,0.55)';
        if (jefe.estado === 'sinAire') {
            aire = Math.max(0, Math.min(1, 1 - (jefe.estadoT || 0) / F.sinAire));
            colBar = '#b47cf2'; borde = '#ecd6ff';
        } else if (jefe.estado === 'recover') {
            aire = Math.max(0, Math.min(1, (jefe.estadoT || 0) / CFG_CAPITAN.DUR_RECUPERA));
            colBar = '#7fd6ff'; borde = 'rgba(220,240,255,0.6)';
        }
        const bw = 132, bh = 12, bx = Math.round(W / 2 - bw / 2), by = 18;
        const pul = 0.5 + 0.5 * Math.sin(t * 10);
        if (jefe.estado === 'sinAire') {
            ctx.fillStyle = `rgba(180,124,242,${(0.16 + 0.14 * pul).toFixed(3)})`;
            ctx.fillRect(bx - 10, by - 8, bw + 20, bh + 16);
        }
        // icono de aire (tres trazos ondulados)
        ctx.save();
        ctx.strokeStyle = jefe.estado === 'sinAire' ? '#e0c4ff' : '#a8e8dd'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        for (let k = 0; k < 3; k++) {
            const yy = by + 2 + k * 3.5, x0 = bx - 24;
            ctx.beginPath(); ctx.moveTo(x0, yy); ctx.quadraticCurveTo(x0 + 5, yy - 3, x0 + 10, yy); ctx.quadraticCurveTo(x0 + 14, yy + 2.5, x0 + 17, yy - 1); ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = 'rgba(14,12,22,0.72)'; ctx.fillRect(bx, by, bw, bh);
        const aw = Math.max(0, bw * aire);
        if (aw > 0) {
            const grad = ctx.createLinearGradient(bx, by, bx, by + bh);
            grad.addColorStop(0, colBar); grad.addColorStop(1, jefe.estado === 'sinAire' ? '#7a4cc4' : '#3a9d9a');
            ctx.fillStyle = grad; ctx.fillRect(bx, by, aw, bh);
            ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(bx, by, aw, 3);
        }
        ctx.strokeStyle = borde; ctx.lineWidth = jefe.estado === 'sinAire' ? 2 : 1.2;
        ctx.strokeRect(bx, by, bw, bh);
        // mensaje transitorio (intro) y banner de victoria; nunca parámetros debug ni controles permanentes
        if (mensaje && msgT > 0 && !jefe.victoria && !secuenciaActiva) {
            ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            const tw = ctx.measureText(mensaje).width;
            const mx = W / 2 - tw / 2 - 14, my = H - 58;
            ctx.fillStyle = 'rgba(16,14,26,0.78)'; ctx.fillRect(mx, my, tw + 28, 26);
            ctx.fillStyle = '#f4f1e8'; ctx.fillText(mensaje, W / 2, my + 14);
            ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        }
    }

    function dibujarHUD() {
        if (jefe.tipo === 'capitan') { dibujarHUDCapitan(); return; }
        const info = infoJefe(jefe);
        const esRey = jefe.tipo === 'lancero';
        const esMadre = jefe.tipo === 'lanzarrocas';
        const esSaltarin = jefe.tipo === 'saltarin';
        const esGuardian = jefe.tipo === 'guardian';
        const esCapitan = jefe.tipo === 'capitan';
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
        texto(`Jefe ${num}`, '#f2f5fb', fBold15, esCapitan ? 10 : 16);
        texto((NOMBRES[jefe.tipo] || jefe.tipo).toUpperCase(), ((esRey || esMadre) && info.fase >= 2) || esGuardian ? '#ff9a78' : (esCapitan && jefe.estado === 'sinAire' ? '#d0a8ff' : '#ffe066'), esMadre || esCapitan ? 'bold 14px system-ui, sans-serif' : fBold15, esCapitan ? 12 : (esMadre ? 14 : 18));
        const max = info.vidaMax || 3;
        const bw = 12, bh = 12, gap = 4;
        if (esMadre) {
            texto('pilares:', '#dfe6f4', fBold13, 8);
            for (const pl of jefe.pilares) {
                ctx.fillStyle = '#c7d0e2'; ctx.font = 'bold 11px system-ui, sans-serif';
                const et = pl.id === 'izq' ? 'IZQ' : 'DER';
                ctx.fillText(et, x, y + 1); x += ctx.measureText(et).width + 5;
                for (let k = 0; k < (pl.vidaMax || 4); k++) {
                    const lleno = k < pl.vida;
                    ctx.fillStyle = lleno ? (info.fase >= 2 ? '#ffb199' : '#e8edf8') : 'rgba(255,255,255,0.16)';
                    ctx.fillRect(x + k * 13, y - 5, 10, 11);
                    if (lleno) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(x + k * 13, y - 5, 10, 3); }
                }
                x += (pl.vidaMax || 4) * 13 + 8;
            }
            texto(`${info.vida}/${max}`, '#dfe6f4', fBold13, 12);
            texto(`intentos: ${intentos}`, '#c7d0e2', fBold13, 12);
            texto(`t: ${tiempo.toFixed(1)} s`, '#c7d0e2', fBold13, 12);
        } else {
            if (!esGuardian && !esCapitan) {
                texto('vida:', '#dfe6f4', fBold13, 8);
                for (let k = 0; k < max; k++) {
                    const lleno = k < info.vida;
                    ctx.fillStyle = lleno ? (esRey && info.fase >= 2 ? '#ffb199' : '#e8edf8') : 'rgba(255,255,255,0.16)';
                    ctx.fillRect(x + k * (bw + gap), y - bh / 2, bw, bh);
                    if (lleno) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(x + k * (bw + gap), y - bh / 2, bw, 3); }
                }
                x += max * (bw + gap) + 8;
                texto(`${info.vida}/${max}`, '#dfe6f4', fBold13, 18);
            }
            if (esSaltarin) {
                texto('saltos:', '#dfe6f4', fBold13, 6);
                const n = jefe.n || 0;
                for (let k = 0; k < 5; k++) {
                    ctx.fillStyle = k < n ? (n >= 5 ? '#ff6a52' : '#ffc247') : 'rgba(255,255,255,0.16)';
                    ctx.fillRect(x + k * 9, y - 4, 6, 9);
                }
                x += 5 * 9 + 12;
            }
            if (esGuardian) {
                texto('válvulas:', '#dfe6f4', fBold13, 6);
                for (let k = 0; k < 3; k++) {
                    const usada = jefe.valvulas && jefe.valvulas[k] && jefe.valvulas[k].estado === 'prensa';
                    ctx.fillStyle = usada ? '#9be28a' : 'rgba(255,255,255,0.16)';
                    ctx.fillRect(x + k * 14, y - 5, 11, 11);
                    if (usada) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(x + k * 14, y - 5, 11, 3); }
                }
                x += 3 * 14 + 10;
                texto('ácido:', '#dfe6f4', fBold13, 6);
                const pct = Math.max(0, Math.min(1, (CFG_GUARDIAN.DRENAJE_Y - jefe.acidY) / (CFG_GUARDIAN.DRENAJE_Y - CFG_GUARDIAN.ACIDO_TOPE)));
                ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x, y - 5, 56, 10);
                ctx.fillStyle = '#b06cf2'; ctx.fillRect(x, y - 5, 56 * pct, 10);
                ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x, y - 5, 56 * pct, 3);
                x += 62;
            }
            if (esCapitan) {
                texto('avances:', '#dfe6f4', fBold13, 5);
                for (let k = 0; k < CFG_CAPITAN.AVANCES; k++) {
                    const hecho = k < (jefe.avances || 0);
                    ctx.fillStyle = hecho ? '#ffd166' : 'rgba(255,255,255,0.16)';
                    ctx.fillRect(x + k * 13, y - 5, 10, 11);
                    if (hecho) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(x + k * 13, y - 5, 10, 3); }
                }
                x += CFG_CAPITAN.AVANCES * 13 + 10;
                const enSin = jefe.estado === 'sinAire';
                const pct = enSin ? Math.max(0, Math.min(1, 1 - (jefe.estadoT || 0) / CFG_CAPITAN.SIN_AIRE)) : Math.max(0, Math.min(1, (jefe.cicloT || 0) / CFG_CAPITAN.CICLO));
                texto(enSin ? '¡SIN AIRE!' : 'ciclo:', enSin ? '#d6b0ff' : '#dfe6f4', fBold13, 5);
                ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x, y - 5, 48, 10);
                ctx.fillStyle = enSin ? '#b47cf2' : '#7fd6ff'; ctx.fillRect(x, y - 5, 48 * pct, 10);
                ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x, y - 5, 48 * pct, 3);
                x += 54;
            }
            texto(`intentos: ${intentos}`, '#c7d0e2', fBold13, esCapitan ? 10 : 16);
            texto(`t: ${tiempo.toFixed(1)} s`, '#c7d0e2', fBold13, esCapitan ? 10 : 16);
        }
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
        if (mensaje && msgT > 0 && !jefe.victoria && !secuenciaActiva) {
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

    function rectRedondeadoJefe(c, x, y, w, h, r) {
        const rad = Math.min(r, w / 2, h / 2);
        c.beginPath();
        c.moveTo(x + rad, y);
        c.lineTo(x + w - rad, y);
        c.quadraticCurveTo(x + w, y, x + w, y + rad);
        c.lineTo(x + w, y + h - rad);
        c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
        c.lineTo(x + rad, y + h);
        c.quadraticCurveTo(x, y + h, x, y + h - rad);
        c.lineTo(x, y + rad);
        c.quadraticCurveTo(x, y, x + rad, y);
        c.closePath();
    }

    function dibujarIconoRelojJefe(cx, cy, r) {
        ctx.save(); ctx.translate(cx, cy);
        ctx.fillStyle = 'rgba(170,215,255,0.18)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#bfe6ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fff4c2'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r * 0.55); ctx.moveTo(0, 0); ctx.lineTo(r * 0.42, r * 0.18); ctx.stroke();
        ctx.restore();
    }

    function dibujarBotonResultadoJefe(r, texto, primario, hover) {
        ctx.save();
        ctx.fillStyle = primario ? '#7a4a0c' : '#0b1224';
        rectRedondeadoJefe(ctx, r.x, r.y + 3, r.w, r.h, 10); ctx.fill();
        const grad = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
        if (primario) {
            grad.addColorStop(0, hover ? '#fff6ba' : '#ffe88c');
            grad.addColorStop(0.52, hover ? '#ffdb63' : '#ffd052');
            grad.addColorStop(1, hover ? '#ffbf3d' : '#f3a921');
        } else {
            grad.addColorStop(0, hover ? '#49609c' : '#344572');
            grad.addColorStop(1, hover ? '#30457a' : '#26355a');
        }
        ctx.fillStyle = grad;
        rectRedondeadoJefe(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
        ctx.lineWidth = primario ? 2 : 1.5;
        ctx.strokeStyle = primario ? (hover ? '#fffbe0' : 'rgba(255,246,206,0.9)') : (hover ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.26)');
        rectRedondeadoJefe(ctx, r.x + 0.75, r.y + 0.75, r.w - 1.5, r.h - 1.5, 9.5); ctx.stroke();
        ctx.font = '800 15px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = primario ? '#2c2410' : '#f2f6ff';
        ctx.fillText(texto, r.x + r.w / 2, r.y + r.h / 2 + 1, r.w - 12);
        ctx.restore();
    }

    function colorConAlfa(hex, a) {
        const h = (hex || '#ffffff').replace('#', '');
        const r = parseInt(h.substring(0, 2), 16), g = parseInt(h.substring(2, 4), 16), b = parseInt(h.substring(4, 6), 16);
        return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, a)).toFixed(3)})`;
    }

    // Emblema vectorial de cada jefe para el medallón de su intro.
    function dibujarEmblemaJefe(tipo, cx, cy, tam, data) {
        ctx.save();
        ctx.translate(cx, cy);
        const s = tam / 22;
        ctx.scale(s, s);
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        if (tipo === 'lancero') {
            ctx.beginPath();
            ctx.moveTo(-16, 9); ctx.lineTo(-18, -9); ctx.lineTo(-8, -2); ctx.lineTo(0, -14); ctx.lineTo(8, -2); ctx.lineTo(18, -9); ctx.lineTo(16, 9); ctx.closePath();
            const g = ctx.createLinearGradient(0, -14, 0, 10); g.addColorStop(0, '#fff2a8'); g.addColorStop(0.55, '#ffd447'); g.addColorStop(1, '#e7951d');
            ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#5a300c'; ctx.lineWidth = 2.6; ctx.stroke();
            ctx.fillStyle = '#d8891a'; ctx.fillRect(-15, 4, 30, 4.5); ctx.strokeRect(-15, 4, 30, 4.5);
            ctx.fillStyle = '#ff6b6b'; ctx.beginPath(); ctx.arc(0, 6.2, 1.8, 0, Math.PI * 2); ctx.fill();
        } else if (tipo === 'lanzarrocas') {
            let g = ctx.createLinearGradient(0, -18, 0, 16); g.addColorStop(0, '#f2e4ff'); g.addColorStop(0.5, '#b993ff'); g.addColorStop(1, '#6b46c9');
            ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(11, -3); ctx.lineTo(7, 16); ctx.lineTo(-8, 16); ctx.lineTo(-12, -3); ctx.closePath();
            ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#3a1d68'; ctx.lineWidth = 2.4; ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.moveTo(-3, -12); ctx.lineTo(-5, 8); ctx.stroke();
            ctx.fillStyle = '#84d8ff'; ctx.strokeStyle = '#24456b'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(15, -4); ctx.lineTo(20, 5); ctx.lineTo(14, 13); ctx.lineTo(10, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-16, 2); ctx.lineTo(-11, 8); ctx.lineTo(-15, 14); ctx.lineTo(-20, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (tipo === 'saltarin') {
            // muelle naranja con resorte
            ctx.strokeStyle = '#8a4714'; ctx.lineWidth = 5.2;
            ctx.beginPath(); ctx.moveTo(-12, 15); ctx.lineTo(12, 15); ctx.stroke();
            ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3;
            for (let k = 0; k < 3; k++) {
                const yy = 11 - k * 4;
                ctx.beginPath(); ctx.moveTo(-11, yy); ctx.lineTo(11, yy - 2); ctx.stroke();
            }
            const g = ctx.createRadialGradient(-4, -9, 2, 0, -5, 14); g.addColorStop(0, '#fff0b0'); g.addColorStop(0.55, '#ffa63d'); g.addColorStop(1, '#e2671b');
            ctx.fillStyle = g; ctx.strokeStyle = '#6b2f0e'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.ellipse(0, -5, 13, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#2c1a12';
            ctx.beginPath(); ctx.arc(-4.5, -7, 1.8, 0, Math.PI * 2); ctx.arc(4.5, -7, 1.8, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#6b2f0e'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(0, -1.5, 4, 0.15, Math.PI - 0.15); ctx.stroke();
        } else if (tipo === 'guardian') {
            const g = ctx.createLinearGradient(0, -18, 0, 16); g.addColorStop(0, '#f0ffb8'); g.addColorStop(0.45, '#c8ee68'); g.addColorStop(1, '#7bc43a');
            ctx.beginPath(); ctx.moveTo(0, -19); ctx.bezierCurveTo(12, -4, 16, 4, 10, 13); ctx.quadraticCurveTo(0, 21, -10, 13); ctx.bezierCurveTo(-16, 4, -12, -4, 0, -19); ctx.closePath();
            ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#2f4315'; ctx.lineWidth = 2.6; ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.62)'; ctx.beginPath(); ctx.ellipse(-5, 0, 2.8, 5.2, -0.35, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.arc(5, 8, 2.2, 0, Math.PI * 2); ctx.fill();
        } else {
            // Capitán Cerbatana: cerbatana diagonal con pañuelo rojo
            ctx.save(); ctx.rotate(-0.55);
            const g = ctx.createLinearGradient(0, -4, 0, 4); g.addColorStop(0, '#9af0e3'); g.addColorStop(0.5, '#39b8a8'); g.addColorStop(1, '#176b68');
            ctx.fillStyle = g; ctx.strokeStyle = '#0d3338'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.rect(-20, -3.5, 38, 7); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffd166'; ctx.fillRect(10, -3.5, 3, 7); ctx.fillRect(-10, -3.5, 3, 7);
            ctx.fillStyle = '#f7fbff'; ctx.beginPath(); ctx.arc(-20, 0, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#e84c4c'; ctx.strokeStyle = '#5a1414'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(16, -2); ctx.lineTo(24, -8); ctx.lineTo(22, 0); ctx.lineTo(25, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();
        }
        ctx.restore();
    }

    // Introducción cinematográfica del jefe: bandas de cine, medallón, nombre enorme y epíteto.
    function dibujarIntroJefe() {
        if (!introJefeActiva || jefe.tipo === 'dummy') return;
        const data = INTRO_JEFE[jefe.tipo];
        if (!data) return;
        const t = introJefeT, D = INTRO_JEFE_DURACION, D_SALIDA = 0.6;
        const salida = t > D - D_SALIDA ? Math.max(0, 1 - (t - (D - D_SALIDA)) / D_SALIDA) : 1;
        const easeSalida = salida * salida * (3 - 2 * salida);
        const aGlobal = Math.min(1, t / 0.25) * easeSalida;
        if (aGlobal <= 0) return;
        const clamp01 = (v) => Math.max(0, Math.min(1, v));
        const easeOut = (k) => 1 - Math.pow(1 - k, 3);
        const aK = clamp01((t - 0.08) / 0.3) * easeSalida;
        const aE = clamp01((t - 0.02) / 0.38) * easeSalida;
        const aN = clamp01((t - 0.16) / 0.38) * easeSalida;
        const aL = clamp01((t - 0.36) / 0.35) * easeSalida;
        const aP = clamp01((t - 0.46) / 0.35) * easeSalida;
        const desliz = (1 - easeSalida) * -8;
        ctx.save();
        const velo = ctx.createLinearGradient(0, 0, 0, H);
        velo.addColorStop(0, `rgba(6, 9, 20, ${(0.76 * aGlobal).toFixed(3)})`);
        velo.addColorStop(0.45, `rgba(6, 9, 20, ${(0.36 * aGlobal).toFixed(3)})`);
        velo.addColorStop(1, `rgba(6, 9, 20, ${(0.78 * aGlobal).toFixed(3)})`);
        ctx.fillStyle = velo; ctx.fillRect(0, 0, W, H);
        const banda = 30 * easeOut(clamp01(t / 0.3)) * Math.max(easeSalida, 0.001);
        ctx.fillStyle = 'rgba(3, 5, 12, 0.94)';
        ctx.fillRect(0, 0, W, banda); ctx.fillRect(0, H - banda, W, banda);
        ctx.strokeStyle = colorConAlfa(data.color, 0.85 * easeSalida); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, banda); ctx.lineTo(W, banda); ctx.moveTo(0, H - banda); ctx.lineTo(W, H - banda); ctx.stroke();
        const pulso = 0.85 + 0.15 * Math.sin(t * 3.4);
        const rg = ctx.createRadialGradient(W / 2, 188, 12, W / 2, 188, 280);
        rg.addColorStop(0, colorConAlfa(data.color, 0.28 * pulso * aGlobal));
        rg.addColorStop(0.45, colorConAlfa(data.color, 0.10 * pulso * aGlobal));
        rg.addColorStop(1, colorConAlfa(data.color, 0));
        ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
        const cx = W / 2;
        const idx = CADENA.indexOf(jefe.tipo);
        const kicker = enPiso ? `PISO DE LOS JEFES · ${idx + 1} / 5` : `JEFE ${idx + 1} DE 5 · MUNDO ${data.mundo || 1}`;
        ctx.globalAlpha = aK;
        ctx.font = '800 13px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(6, 9, 18, 0.9)'; ctx.strokeText(kicker, cx, 68 + desliz);
        ctx.fillStyle = data.claro; ctx.fillText(kicker, cx, 68 + desliz);
        const ecx = cx, ecy = 124 + desliz;
        const eE = easeOut(aE);
        const rMed = 36 * (0.72 + 0.28 * eE);
        ctx.globalAlpha = aE;
        const glow = ctx.createRadialGradient(ecx, ecy, 4, ecx, ecy, 68);
        glow.addColorStop(0, colorConAlfa(data.color, 0.5)); glow.addColorStop(1, colorConAlfa(data.color, 0));
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(ecx, ecy, 70, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(8, 12, 24, 0.86)';
        ctx.beginPath(); ctx.arc(ecx, ecy, rMed, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = data.color; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(ecx, ecy, rMed, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = colorConAlfa(data.claro, 0.55); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(ecx, ecy, Math.max(2, rMed - 6), 0, Math.PI * 2); ctx.stroke();
        dibujarEmblemaJefe(jefe.tipo, ecx, ecy, 22 * (0.75 + 0.25 * eE), data);
        // Nombre enorme con degradado del color del jefe
        ctx.globalAlpha = aN;
        let fs = 58;
        const fuente = (px) => `900 ${px}px "Arial Black", "Trebuchet MS", system-ui, sans-serif`;
        ctx.font = fuente(fs);
        while (ctx.measureText(data.nombre).width > W - 110 && fs > 30) { fs -= 2; ctx.font = fuente(fs); }
        const escalaN = 0.9 + 0.1 * easeOut(aN);
        ctx.save();
        ctx.translate(cx, 220 + desliz);
        ctx.scale(escalaN, escalaN);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(7, fs * 0.14); ctx.strokeStyle = 'rgba(8, 10, 20, 0.95)';
        ctx.strokeText(data.nombre, 0, 0);
        const ng = ctx.createLinearGradient(0, -fs * 0.55, 0, fs * 0.45);
        ng.addColorStop(0, '#ffffff'); ng.addColorStop(0.48, data.claro); ng.addColorStop(1, data.color);
        ctx.fillStyle = ng; ctx.fillText(data.nombre, 0, 0);
        ctx.restore();
        // Línea con rombo
        ctx.globalAlpha = aL;
        const lw = 170 * easeOut(aL);
        ctx.strokeStyle = colorConAlfa(data.color, 0.9); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(cx - lw, 268 + desliz); ctx.lineTo(cx - 14, 268 + desliz); ctx.moveTo(cx + 14, 268 + desliz); ctx.lineTo(cx + lw, 268 + desliz); ctx.stroke();
        ctx.fillStyle = data.claro;
        ctx.beginPath(); ctx.moveTo(cx, 260 + desliz); ctx.lineTo(cx + 8, 268 + desliz); ctx.lineTo(cx, 276 + desliz); ctx.lineTo(cx - 8, 268 + desliz); ctx.closePath(); ctx.fill();
        // Epíteto en píldora
        ctx.globalAlpha = aP;
        ctx.font = '700 16px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
        const tw = ctx.measureText(data.epiteto).width;
        const pillW = tw + 36, pillH = 30, pillY = 298 + desliz;
        ctx.fillStyle = 'rgba(8, 12, 24, 0.72)';
        rectRedondeadoJefe(ctx, cx - pillW / 2, pillY - pillH / 2, pillW, pillH, 15); ctx.fill();
        ctx.strokeStyle = colorConAlfa(data.color, 0.75); ctx.lineWidth = 1.5;
        rectRedondeadoJefe(ctx, cx - pillW / 2 + 0.75, pillY - pillH / 2 + 0.75, pillW - 1.5, pillH - 1.5, 14.25); ctx.stroke();
        ctx.fillStyle = '#fff6dc'; ctx.fillText(data.epiteto, cx, pillY + 1);
        ctx.restore();
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }

    // Celebración de victoria sobre la arena: halo dorado y confeti de estrellitas cayendo unos segundos.
    function dibujarFiestaJefe() {
        if (!secuenciaActiva) return;
        const t = victoriaT;
        const fade = Math.min(1, t / 0.3) * Math.max(0, Math.min(1, (5.5 - t) / 1.3));
        if (fade <= 0) return;
        ctx.save();
        ctx.globalAlpha = fade;
        const cx = jefe.tipo === 'capitan' ? 680 : 400, cy = 230;
        const rg = ctx.createRadialGradient(cx, cy, 10, cx, cy, 250);
        rg.addColorStop(0, 'rgba(255,238,150,0.18)'); rg.addColorStop(1, 'rgba(255,220,100,0)');
        ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
        const colores = ['#ffe066', '#ffd23f', '#ffb347', '#bfe6ff', '#f7a8ff', '#fff2b0', '#a8e65c'];
        for (let i = 0; i < 30; i++) {
            const x = ((i * 137.5) % 760) + 18 + Math.sin(t * 1.3 + i) * 20;
            const speed = 38 + (i % 6) * 10;
            const y = ((t * speed + i * 47) % 510) - 24;
            const size = 4.5 + (i % 4) * 1.8;
            const rot = t * (1.2 + (i % 3) * 0.45) + i;
            ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
            trazarEstrellaJefe(ctx, 0, 0, size * 1.35, 0);
            ctx.fillStyle = colores[i % colores.length]; ctx.fill();
            ctx.lineJoin = 'round'; ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(90, 55, 12, 0.45)'; ctx.stroke();
            ctx.restore();
        }
        ctx.restore();
    }

    // Panel compacto de victoria del jefe (mismo lenguaje que el final de los niveles).
    function dibujarPanelResultadoJefe() {
        if (!resultadoJefeVisible()) { botonesResultadoJefe = { siguiente: null, repetir: null }; return; }
        const x0 = 18, ancho = 332, pad = 16, inner = ancho - pad * 2;
        const alto = 14 + 26 + 8 + 24 + 18 + 8 + 20 + 8 + 38 + 14;
        const y0 = 74;
        const ta = Math.max(0, Math.min(1, (victoriaT - PANEL_JEFE_RETARDO) / PANEL_JEFE_ENTRADA));
        const ease = 1 - Math.pow(1 - ta, 3);
        ctx.save();
        ctx.globalAlpha = ta;
        ctx.translate(-(1 - ease) * 26, 0);
        ctx.fillStyle = 'rgba(4, 8, 18, 0.28)';
        rectRedondeadoJefe(ctx, x0 + 4, y0 + 6, ancho, alto, 16); ctx.fill();
        const bg = ctx.createLinearGradient(0, y0, 0, y0 + alto);
        bg.addColorStop(0, 'rgba(20, 32, 58, 0.88)'); bg.addColorStop(1, 'rgba(12, 20, 38, 0.86)');
        ctx.fillStyle = bg; rectRedondeadoJefe(ctx, x0, y0, ancho, alto, 16); ctx.fill();
        ctx.strokeStyle = 'rgba(255, 224, 102, 0.82)'; ctx.lineWidth = 2;
        rectRedondeadoJefe(ctx, x0 + 1, y0 + 1, ancho - 2, alto - 2, 15); ctx.stroke();
        const cx = x0 + ancho / 2;
        let y = y0 + 14;
        const titulo = `¡${nombreDerrotado(jefe.tipo)}!`;
        let fsTitulo = 23;
        ctx.font = `900 ${fsTitulo}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
        while (ctx.measureText(titulo).width > inner && fsTitulo > 15) {
            fsTitulo -= 1;
            ctx.font = `900 ${fsTitulo}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
        }
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(12, 18, 32, 0.9)'; ctx.strokeText(titulo, cx, y + 13);
        const tg = ctx.createLinearGradient(0, y - 1, 0, y + 27);
        tg.addColorStop(0, '#fff8d0'); tg.addColorStop(0.55, '#ffe066'); tg.addColorStop(1, '#f4b334');
        ctx.fillStyle = tg; ctx.fillText(titulo, cx, y + 13);
        y += 26 + 8;
        // Datos con icono: corazón (vidas) y reloj (tiempo)
        const datos = [['corazon', `${lives}/3`], ['reloj', `${tiempo.toFixed(1)} s`]];
        const celdaW = inner / datos.length;
        for (let i = 0; i < datos.length; i++) {
            const [tipo, valor] = datos[i];
            const cxc = x0 + pad + celdaW * (i + 0.5);
            ctx.font = '800 16px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
            const tw = ctx.measureText(valor).width;
            const iconW = 18, gap = 5;
            const totalW = iconW + gap + tw;
            const ix = cxc - totalW / 2 + iconW / 2;
            const tx = cxc - totalW / 2 + iconW + gap;
            const yy = y + 12;
            if (tipo === 'corazon') dibujarCorazonHUD(ix, yy + 0.5, 7, true);
            else dibujarIconoRelojJefe(ix, yy, 8.5);
            ctx.font = '800 16px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillStyle = '#f5f8ff'; ctx.fillText(valor, tx, yy + 1);
        }
        y += 24;
        let meta = intentos === 1 ? '1 intento' : `${intentos} intentos`;
        if (enPiso) meta += `  ·  Piso de los jefes ${CADENA.indexOf(jefe.tipo) + 1}/5`;
        ctx.font = '700 12px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#c9d8f2';
        ctx.fillText(meta, cx, y + 8, inner);
        y += 18 + 8;
        const siguiente = textoProximoJefe();
        let fsSig = 14;
        ctx.font = `800 ${fsSig}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
        while (ctx.measureText(siguiente).width > inner && fsSig > 11) {
            fsSig -= 1;
            ctx.font = `800 ${fsSig}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
        }
        ctx.fillStyle = '#fff4c2';
        ctx.fillText(siguiente, cx, y + 9);
        y += 20 + 8;
        const btnH = 38, gapBtn = 10, btnW = (inner - gapBtn) / 2;
        const rSig = { x: x0 + pad, y, w: btnW, h: btnH };
        const rRep = { x: x0 + pad + btnW + gapBtn, y, w: btnW, h: btnH };
        botonesResultadoJefe = { siguiente: rSig, repetir: rRep };
        const etiquetaSig = esCapitanFinal() ? 'Ver final ▶' : (haySiguienteJefe() ? 'Siguiente ▶' : 'Inicio ▶');
        dibujarBotonResultadoJefe(rSig, etiquetaSig, true, botonHoverJefe === 'siguiente');
        dibujarBotonResultadoJefe(rRep, 'Repetir', false, botonHoverJefe === 'repetir');
        ctx.restore();
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }

    function draw() {
        ctx.clearRect(0, 0, W, H);
        let ox = shake ? (Math.random() - 0.5) * shake * 2 : 0;
        let oy = shake ? (Math.random() - 0.5) * shake * 2 : 0;
        if (capShake > 0) { ox += (Math.random() - 0.5) * 8; oy += (Math.random() - 0.5) * 8; }
        ctx.save(); ctx.translate(ox, oy);
        if (jefe.tipo === 'lancero') {
            dibujarArena(tiempo);
            dibujarRey();
            dibujarCoronaRey();
        } else if (jefe.tipo === 'lanzarrocas') {
            dibujarArenaMadre(tiempo);
            dibujarMadre(tiempo);
        } else if (jefe.tipo === 'saltarin') {
            dibujarArenaSaltarin(tiempo);
            dibujarSaltarin(tiempo);
        } else if (jefe.tipo === 'guardian') {
            dibujarArenaGuardian(tiempo);
            dibujarGuardianFondo(tiempo);
            dibujarPlataformasGuardian(tiempo);
            dibujarAcidoGuardian(tiempo);
        } else if (jefe.tipo === 'capitan') {
            dibujarArenaCapitan(tiempo);
            dibujarBalconCapitan(tiempo);
            dibujarCuerdaCapitan(tiempo);
            dibujarCeboCapitan(tiempo);
            dibujarParedYPalancaCapitan(tiempo);
            dibujarCajaCapitan(tiempo);
            dibujarPlataformaCapitan(tiempo);
            dibujarCapitan(tiempo);
            dibujarJaulaCapitan(tiempo);
            dibujarTelegrafiasCapitan(tiempo);
            dibujarEscalonesCapitan(tiempo);
            dibujarAstillasCapitan(tiempo);
            dibujarBarrilesCapitan(tiempo);
            dibujarDardosCapitan(tiempo);
            dibujarIntroCapitan(tiempo);
        } else {
            dibujarFondoPrueba();
            bloqueRect(arena.suelo);
            for (const pl of arena.plataformas || []) bloqueRect(pl);
            for (const pa of arena.paredes || []) bloqueRect(pa);
            dibujarJefeDummy();
        }
        dibujarLenguaRuperto();
        dibujarJugador();
        dibujarEstrellitasFestejo();
        dibujarParticulas();
        dibujarFinta();
        ctx.restore();
        if (flash > 0) {
            ctx.fillStyle = `rgba(255, 244, 214, ${(flash * 0.28).toFixed(3)})`;
            ctx.fillRect(0, 0, W, H);
        }
        dibujarFiestaJefe();
        dibujarHUD();
        dibujarPanelResultadoJefe();
        dibujarIntroJefe();
    }

    let acc = 0, last = performance.now();
    function loop(now) {
        const deltaReal = Math.min(0.1, (now - last) / 1000); last = now;
        let delta = deltaReal;
        if (camaraLenta > 0) {
            // Cámara lenta breve del último golpe (0,3 s reales): la simulación avanza ~4,5 veces más despacio.
            camaraLenta = Math.max(0, camaraLenta - deltaReal);
            delta = deltaReal * 0.22;
        }
        acc += delta;
        while (acc >= C.DT) { acc -= C.DT; if (pausa) { acc = 0; break; } if (freeze > 0) { freeze -= 1; continue; } update(); }
        draw();
        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
})();
