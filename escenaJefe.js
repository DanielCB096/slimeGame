// Modo jefe (T0-03 + T1-09): arena del castillo y pelea contra el Rey Lancero.
// Reutiliza controller.js, jefes.js, sonido.js, la hoja jefe_lancero.png y los tiles del castillo.
// El dummy de prueba sigue disponible con ?dummy=1 o __njJefe('dummy').
(() => {
    'use strict';
    const { C, createPlayer, step } = window.Controlador;
    const { ARENA_PRUEBA, ARENA_LANCERO, CFG_LANCERO, ARENA_LANZARROCAS, CFG_LANZARROCAS, ARENA_SALTARIN, CFG_SALTARIN, ARENA_GUARDIAN, CFG_GUARDIAN, ARENA_CAPITAN, CFG_CAPITAN, crearJefe, actualizarJefe, tocaJefe, tocaRoca, tocaAcido, tocaPinchos, estadoJefe, infoJefe, solidAtArena, solidAtEscalones, dardoGolpea } = window.Jefes;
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
    const madreImg = new Image(); madreImg.src = 'jefe_lanzarrocas.png'; // Jefe 2: 4 col x 6 filas de 112x112
    const rocaImg = new Image(); rocaImg.src = 'roca_gigante.png';      // 8 frames de 64x64
    const pilarImg = new Image(); pilarImg.src = 'pilar.png';           // 5 frames de 32x252
    const saltarinImg = new Image(); saltarinImg.src = 'jefe_saltarin.png'; // Jefe 3: 6 col x 7 filas de 96x96
    const techoImg = new Image(); techoImg.src = 'techo_pinchos.png';       // 2 frames de 48x48 (techo con pinchos)
    const guardianImg = new Image(); guardianImg.src = 'jefe_guardian.png'; // Jefe 4: 4 col x 5 filas de 144x144
    const valvulaImg = new Image(); valvulaImg.src = 'valvula.png';         // 4 frames de 48x48
    const capitanImg = new Image(); capitanImg.src = 'jefe_capitan.png';    // Jefe 5: 5 col x 7 filas de 96x96
    const dardosJefeImg = new Image(); dardosJefeImg.src = 'dardos_jefe.png'; // 6 frames de 48x48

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
        cuadro: 96, ancla: { x: 48, y: 90 }, escala: 1.3,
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
    const nombreDerrotado = (tipo) => tipo === 'lanzarrocas' ? 'Madre Lanzarrocas derrotada' : `${NOMBRES[tipo] || tipo} derrotado`;
    const CLAVE_PISO = 'slime-jefes';
    // Modo historia: se entra desde un nivel (escenaJefe.html?jefe=...&historia=1&volver=N);
    // al vencer al jefe se vuelve a los niveles en el mapa N.
    const modoHistoria = /[?&]historia=1/.test(location.search);
    const mVolver = location.search.match(/[?&]volver=(\d+)/);
    const nivelVolver = mVolver ? parseInt(mVolver[1], 10) : 0;

    let p, jefe, arena, solido, lives, invuln, shake, freeze, tiempo, mensaje, msgT, esperaPiso;
    let intentos = 1;
    let enPiso = false;
    let pisoCompletado = false;
    let saliendo = false;
    // T1-07: partículas, destello y temporizadores de efectos
    const fx = Particulas.crearSistema();
    let flash = 0, polvoT = 0, lineaT = 0, pasoAlt = false;
    let saltAturdido = 0; // T3-07: segundos que el Saltarín Mayor se ve mareado tras soltarse de los pinchos
    let acidSndT = 0, ambSndT = 0; // Jefe 4: temporizadores de los sonidos del ácido y del Guardián

    // --- Piso de los jefes (T0-04) ----------------------------------------
    const leerPiso = () => { try { const d = JSON.parse(localStorage.getItem(CLAVE_PISO) || '{}'); return Array.isArray(d.derrotados) ? d.derrotados.filter((t) => CADENA.includes(t)) : []; } catch (e) { return []; } };
    const guardarPiso = (derrotados) => { try { localStorage.setItem(CLAVE_PISO, JSON.stringify({ derrotados })); } catch (e) { /* sin almacenamiento */ } };
    const jefePendiente = () => { const hechos = leerPiso(); return CADENA.find((t) => !hechos.includes(t)) || null; };

    function ponerMensaje(texto, dur = 1.8) { mensaje = texto; msgT = dur; }

    function volverANiveles() {
        if (saliendo) return;
        saliendo = true;
        location.href = nivelVolver > 0 ? `index.html?nivel=${nivelVolver}` : 'index.html';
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

    // --- Reinicio de arena ---------------------------------------------------
    function reiniciar(tipo = 'lancero') {
        arena = tipo === 'lancero' ? ARENA_LANCERO : (tipo === 'lanzarrocas' ? ARENA_LANZARROCAS : (tipo === 'saltarin' ? ARENA_SALTARIN : (tipo === 'guardian' ? ARENA_GUARDIAN : (tipo === 'capitan' ? ARENA_CAPITAN : ARENA_PRUEBA))));
        jefe = crearJefe(tipo, arena);
        const baseSolido = solidAtArena(arena);
        solido = (x, y) => baseSolido(x, y) || solidAtEscalones(jefe, x, y);
        p = createPlayer(arena.spawn.x, arena.spawn.y);
        if (tipo === 'dummy') { jefe.x = 420; jefe.y = arena.suelo.y; }
        lives = 3; invuln = 0; shake = 0; freeze = 0; tiempo = 0; esperaPiso = 0; saliendo = false;
        pisoCompletado = false;
        Particulas.limpiar(fx); flash = 0; polvoT = 0; lineaT = 0; pasoAlt = false; saltAturdido = 0; acidSndT = 0; ambSndT = 0;
        mensaje = ''; msgT = 0;
        if (tipo === 'lancero') ponerMensaje('Cuando embista, espera a que se acerque y salta por encima.', 4.5);
        else if (tipo === 'dummy') ponerMensaje('Jefe de prueba: aún no ataca. Acércate para ver su contacto.', 3.5);
        else if (tipo === 'lanzarrocas') ponerMensaje('Ponte junto a un pilar para que las rocas lo golpeen.', 4.8);
        else if (tipo === 'saltarin') ponerMensaje('Copia tus saltos: llévalo bajo los pinchos del techo y salta allí.', 4.8);
        else if (tipo === 'guardian') ponerMensaje('Cae encima de las 3 válvulas con el movimiento hacia abajo; el ácido sube.', 5.2);
        else if (tipo === 'capitan') ponerMensaje('Esquiva sus dardos y, cuando se quede sin aire (morado), sube por los dardos escalón hasta la salida.', 5.6);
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
    window.__njGanar = () => { if (!jefe.victoria) jefe.victoria = true; return estadoJefe(jefe); };
    window.__njIr = (x, y) => { p.x = x; p.y = y; p.vx = 0; p.vy = 0; };
    window.__njEstado = () => ({
        jugador: { x: p.x, y: p.y, vidas: lives, onGround: p.onGround },
        jefe: { ...infoJefe(jefe), x: Math.round(jefe.x), y: jefe.y, n: jefe.n || 0, acidY: jefe.acidY != null ? Math.round(jefe.acidY * 10) / 10 : null, valvulas: jefe.valvulas ? jefe.valvulas.map((v) => v.estado) : null, prensadas: jefe.prensadas || 0,
            avances: jefe.avances || 0, cicloT: jefe.cicloT != null ? Math.round(jefe.cicloT * 100) / 100 : null,
            dardos: (jefe.dardos || []).map((d) => ({ x: Math.round(d.x), y: Math.round(d.y), tipo: d.tipo })),
            escalones: (jefe.escalones || []).map((e) => ({ x: e.x, y: e.y, estado: e.estado, vida: Math.round(e.vida * 100) / 100, aviso: Boolean(e.aviso) })) },
        pilares: jefe.pilares ? jefe.pilares.map((pl) => ({ id: pl.id, vida: pl.vida })) : null,
        rocas: (jefe.rocas || []).map((r) => ({ x: Math.round(r.x), y: Math.round(r.y), estado: r.estado, dir: r.dir, targetX: r.targetX })),
        intentos, tiempo, mensaje, enPiso, pisoCompletado, modoHistoria, nivelVolver
    });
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
            else if (modoHistoria && jefe && jefe.victoria) volverANiveles();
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
            // --- Jefe 5: El Capitán Cerbatana ---
            case 'capitanRafaga':
                if (Sonido.capitanRafaga) Sonido.capitanRafaga();
                if (intentos === 1 && tiempo < 7) ponerMensaje('¡Ráfaga! Agáchate con abajo para que pase por encima.', 1.9);
                break;
            case 'capitanDoble':
                if (Sonido.capitanDoble) Sonido.capitanDoble();
                shake = Math.max(shake, 2);
                if (intentos === 1 && tiempo < 7) ponerMensaje('¡Ráfaga doble! Agáchate en los altos y salta en los bajos.', 2.0);
                break;
            case 'capitanEscalon':
                if (Sonido.capitanEscalon) Sonido.capitanEscalon();
                shake = Math.max(shake, 2.5);
                Particulas.polvo(fx, jefe.x - 24, jefe.y - 40, { n: 3, vx: -40, escala: 0.9 });
                break;
            case 'escalonClava':
                shake = Math.max(shake, 2);
                if (Sonido.dardoImpacto) Sonido.dardoImpacto();
                Particulas.astillas(fx, e.x, e.y, 4, { dir: 1 });
                Particulas.polvo(fx, e.x + 6, e.y + 2, { n: 2, escala: 0.7, vx: -16 });
                break;
            case 'dardoEscalonAviso':
                if (Sonido.dardoEscalonAviso) Sonido.dardoEscalonAviso();
                shake = Math.max(shake, 1.2);
                break;
            case 'dardoEscalonRoto':
                if (Sonido.dardoEscalonRoto) Sonido.dardoEscalonRoto();
                shake = Math.max(shake, 2.2);
                Particulas.astillas(fx, e.x, e.y, 5, { dir: -1 });
                Particulas.polvo(fx, e.x, e.y + 2, { n: 2, escala: 0.7 });
                break;
            case 'capitanSinAire':
                if (Sonido.capitanSinAire) Sonido.capitanSinAire();
                ponerMensaje('¡Sin aire! Sube por los dardos escalón hasta la salida.', 2.6);
                break;
            case 'capitanRecupera':
                if (Sonido.capitanRecupera) Sonido.capitanRecupera();
                break;
            case 'avance':
                shake = Math.max(shake, 7); flash = Math.max(flash, 0.45); freeze = Math.max(freeze, 2);
                if (e.avances < CFG_CAPITAN.AVANCES) {
                    ponerMensaje(`¡Avance ${e.avances}/${CFG_CAPITAN.AVANCES}! Vuelve abajo y repite.`, 2.8);
                    particulasAvance();
                    // de vuelta al suelo de la arena para el siguiente avance
                    p.x = arena.spawn.x; p.y = arena.spawn.y; p.vx = 0; p.vy = 0; p.onGround = true;
                    invuln = Math.max(invuln, 1.2);
                } else {
                    ponerMensaje('¡Tercer avance! El Capitán se queda sin aire...', 2.8);
                    particulasAvance();
                }
                break;
            case 'capitanDerrota':
                if (Sonido.capitanDerrota) Sonido.capitanDerrota();
                flash = Math.max(flash, 0.55); shake = Math.max(shake, 10);
                Particulas.polvo(fx, jefe.x, jefe.y - 2, { n: 10, escala: 1.5 });
                Particulas.polvo(fx, 400, 386, { n: 8, escala: 1.2 });
                Particulas.estrellasOrbitales(fx, jefe.x, jefe.y - 46, { n: 5, rx: 46, ry: 13, dur: 1.3 });
                break;
            default:
                break;
            }
        }
    }

    function particulasAvance() {
        for (let k = 0; k < 14; k++) {
            Particulas.polvo(fx, 390 + azar(-50, 50), 226 + azar(-8, 6), { n: 1, escala: 0.9, vy: -azar(10, 34) });
        }
        Particulas.estrellasOrbitales(fx, 405, 196, { n: 4, rx: 52, ry: 12, dur: 0.8 });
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
        if (saliendo) return;
        if (invuln > 0) invuln -= C.DT;
        if (saltAturdido > 0) saltAturdido -= C.DT;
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
        // Daño por contacto: cuerpo del rey (T1-05) o rocas de la Madre (Jefe 2)
        if (jefe.tipo === 'lanzarrocas') {
            const roca = tocaRoca(jefe, p);
            if (roca && invuln <= 0 && p.dashTime <= 0) {
                const dirRetro = roca.estado === 'rueda' ? (roca.dir || 1) : (p.x < roca.x ? -1 : 1);
                roca.alive = false; roca.golpeo = true;
                Particulas.polvo(fx, roca.x, roca.y + 6, { n: 5, escala: 1.1 });
                Particulas.astillas(fx, roca.x, roca.y, 4, { dir: dirRetro });
                if (Sonido.rocaGolpe) Sonido.rocaGolpe();
                danar(dirRetro, false);
            }
        } else if (tocaJefe(jefe, p) && invuln <= 0 && p.dashTime <= 0) {
            danar(p.x < jefe.x ? -1 : 1, false);
        }
        // Jefe 5: los dardos normales del Capitán dañan al tocarlos (el aplastado pasa bajo los normales)
        if (jefe.tipo === 'capitan' && invuln <= 0) {
            const golpe = dardoGolpea(jefe, p);
            if (golpe) {
                golpe.alive = false;
                Particulas.astillas(fx, golpe.x, golpe.y, 3, { dir: 1 });
                if (Sonido.dardoGolpe) Sonido.dardoGolpe();
                danar(p.x < jefe.x ? -1 : 1, false);
            }
        }
        // Jefe 4: el ácido del Guardián daña al tocarlo, empuja hacia arriba (vy=-200) y da 1,2 s de invulnerabilidad
        if (jefe.tipo === 'guardian' && invuln <= 0 && tocaAcido(jefe, p)) {
            lives -= 1; invuln = 1.2; shake = 8; freeze = 3;
            p.vx = 0; p.vy = -200;
            if (Sonido.slimeDano) Sonido.slimeDano();
            if (Sonido.acidoGolpe) Sonido.acidoGolpe();
            Particulas.polvo(fx, p.x, jefe.acidY + 2, { n: 4, escala: 0.9 });
            if (lives <= 0) { const tipo = jefe.tipo; reiniciar(tipo); intentos += 1; ponerMensaje('El ácido te alcanzó. Arena reiniciada.', 2.6); }
            else ponerMensaje('¡Cuidado con el ácido!', 1.4);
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
                mensaje = `¡${nombreDerrotado(jefe.tipo)}!`;
                if (esperaPiso >= 1.2) { esperaPiso = 0; siguienteDelPiso(); }
            } else if (modoHistoria && nivelVolver > 0) {
                esperaPiso += C.DT;
                mensaje = `¡${nombreDerrotado(jefe.tipo)}! Volviendo a los niveles...`;
                msgT = Math.max(msgT, 0.2);
                if (esperaPiso >= 1.8) { esperaPiso = 0; volverANiveles(); return; }
            } else {
                esperaPiso += C.DT;
                mensaje = `¡${nombreDerrotado(jefe.tipo)}! Pulsa R para repetir.`;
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

    // ---- Jefe 5: El Capitán Cerbatana (sala de escalada, pared de madera y dardos escalón) ----
    function dibujarArenaCapitan(t) {
        // techo de la torre al atardecer: ventanal grande con sol bajo y torres lejanas
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#221e44'); g.addColorStop(0.5, '#4b3568'); g.addColorStop(1, '#2a2038');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        // ventanal en arco
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(120, 390); ctx.lineTo(120, 150); ctx.quadraticCurveTo(120, 54, 250, 44);
        ctx.quadraticCurveTo(380, 54, 380, 150); ctx.lineTo(380, 390); ctx.closePath();
        ctx.clip();
        const vg = ctx.createLinearGradient(0, 40, 0, 390);
        vg.addColorStop(0, '#2c2f6a'); vg.addColorStop(0.45, '#a85a7e'); vg.addColorStop(0.78, '#f09a5c'); vg.addColorStop(1, '#ffd486');
        ctx.fillStyle = vg; ctx.fillRect(110, 34, 280, 360);
        ctx.fillStyle = 'rgba(255,228,160,0.4)'; ctx.beginPath(); ctx.arc(270, 280, 78, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe3a2'; ctx.beginPath(); ctx.arc(270, 280, 46, 0, Math.PI * 2); ctx.fill();
        // torres lejanas
        for (const [tx, tw, th] of [[150, 34, 110], [205, 26, 150], [320, 38, 130], [350, 24, 90]]) {
            ctx.fillStyle = '#3d315c'; ctx.fillRect(tx, 390 - th, tw, th);
            ctx.fillStyle = '#5e3a58'; ctx.beginPath(); ctx.moveTo(tx - 5, 390 - th); ctx.lineTo(tx + tw / 2, 390 - th - tw * 0.75); ctx.lineTo(tx + tw + 5, 390 - th); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#ffd27a'; ctx.fillRect(tx + tw / 2 - 2, 390 - th + 18, 4, 8);
        }
        // nubes rosadas
        for (const [nx, ny, ns] of [[170, 130, 1], [320, 170, 0.7], [240, 108, 0.5]]) {
            ctx.fillStyle = 'rgba(255,206,190,0.5)';
            ctx.beginPath(); ctx.ellipse(nx + Math.sin(t / 4 + nx) * 6, ny, 34 * ns, 8 * ns, 0, 0, Math.PI * 2); ctx.fill();
        }
        // marco y parteluces del ventanal
        ctx.strokeStyle = '#2e2644'; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(250, 44); ctx.lineTo(250, 390); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(120, 200); ctx.lineTo(380, 200); ctx.moveTo(120, 300); ctx.lineTo(380, 300); ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = '#3a3054'; ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(120, 390); ctx.lineTo(120, 150); ctx.quadraticCurveTo(120, 54, 250, 44);
        ctx.quadraticCurveTo(380, 54, 380, 150); ctx.lineTo(380, 390); ctx.stroke();
        // paredes de piedra oscuras a los lados y vigas
        ctx.fillStyle = 'rgba(26, 20, 40, 0.5)';
        for (let y = 50; y < 390; y += 34) { ctx.fillRect(0, y, 116, 2); ctx.fillRect(384, y, W - 384, 2); }
        ctx.fillStyle = '#2e2444'; ctx.fillRect(0, 0, W, 26); ctx.fillStyle = '#46335c'; ctx.fillRect(0, 24, W, 5);
        for (const bx of [40, 430, 600, 786]) { ctx.fillStyle = '#2a203c'; ctx.fillRect(bx, 0, 16, 390); ctx.fillStyle = '#3e2e56'; ctx.fillRect(bx + 2, 0, 4, 390); }
        // suelo de tablones
        ctx.fillStyle = '#4e3428'; ctx.fillRect(0, 390, W, 60);
        ctx.fillStyle = '#6d4a34'; ctx.fillRect(0, 390, W, 7);
        ctx.fillStyle = '#8a6244'; ctx.fillRect(0, 390, W, 2);
        ctx.strokeStyle = 'rgba(30, 18, 14, 0.5)'; ctx.lineWidth = 2;
        for (let x = 0; x < W; x += 44) { ctx.beginPath(); ctx.moveTo(x, 397); ctx.lineTo(x, 450); ctx.stroke(); }
        // farolillos laterales
        for (const lx of [86, 474]) {
            const fl = Math.sin(t * 7 + lx) * 1.6;
            ctx.fillStyle = 'rgba(255, 190, 96, 0.2)'; ctx.beginPath(); ctx.arc(lx, 120, 34, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#3a2a2a'; ctx.fillRect(lx - 2, 70, 4, 16);
            ctx.fillStyle = '#ffcf6e'; ctx.fillRect(lx - 6, 86 + fl * 0.3, 12, 14);
            ctx.fillStyle = '#fff0b8'; ctx.fillRect(lx - 2, 89 + fl * 0.3, 4, 7);
        }
    }

    function dibujarParedCapitan(t) {
        const A = ARENA_CAPITAN;
        const w = A.paredMadera, pc = A.plataformaCapitan;
        // pared de madera vertical a la derecha (tablones, vetas y refuerzos)
        ctx.fillStyle = '#6b4531'; ctx.fillRect(w.x, w.y, w.w, w.h + 0); // x 620..700, y 110..390
        ctx.fillStyle = '#8a5c3e'; ctx.fillRect(w.x, w.y, 7, w.h);
        ctx.fillStyle = '#4a2e20'; ctx.fillRect(w.x + w.w - 8, w.y, 8, w.h);
        for (let x = w.x + 20; x < w.x + w.w; x += 20) {
            ctx.fillStyle = 'rgba(46, 28, 18, 0.55)'; ctx.fillRect(x, w.y, 2, w.h);
            ctx.fillStyle = 'rgba(210, 160, 110, 0.2)'; ctx.fillRect(x + 2, w.y, 2, w.h);
        }
        for (let y = w.y + 42; y < 390; y += 56) {
            ctx.fillStyle = '#3b261c'; ctx.fillRect(w.x, y, w.w, 6);
            ctx.fillStyle = '#7d5338'; ctx.fillRect(w.x, y, w.w, 2);
            ctx.fillStyle = '#c7ccd8';
            for (const nx of [w.x + 9, w.x + w.w - 12]) { ctx.beginPath(); ctx.arc(nx, y + 3, 2, 0, Math.PI * 2); ctx.fill(); }
        }
        // marcas de dardos clavados en la pared
        ctx.strokeStyle = 'rgba(40, 24, 16, 0.45)'; ctx.lineWidth = 2;
        for (const [mx, my] of [[w.x + 14, 180], [w.x + 28, 224], [w.x + 20, 300], [w.x + 40, 348]]) {
            ctx.beginPath(); ctx.arc(mx, my, 4.5, 0, Math.PI * 2); ctx.moveTo(mx - 6, my); ctx.lineTo(mx + 6, my); ctx.moveTo(mx, my - 6); ctx.lineTo(mx, my + 6); ctx.stroke();
        }
        // emblema pirata en la pared
        ctx.fillStyle = 'rgba(30, 18, 14, 0.55)'; ctx.beginPath(); ctx.arc(w.x + w.w / 2, w.y + 88, 17, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e8e2d2'; ctx.beginPath(); ctx.arc(w.x + w.w / 2, w.y + 86, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#26202a'; ctx.beginPath(); ctx.arc(w.x + w.w / 2 - 4, w.y + 84, 2.6, 0, Math.PI * 2); ctx.arc(w.x + w.w / 2 + 4, w.y + 84, 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(w.x + w.w / 2 - 4, w.y + 91, 8, 2.6);
        // plataforma alta del Capitán (x 700..800, y 110)
        ctx.fillStyle = '#5a3a28'; ctx.fillRect(pc.x, pc.y, pc.w, pc.h + 8);
        ctx.fillStyle = '#8a5c3e'; ctx.fillRect(pc.x, pc.y, pc.w, 4);
        ctx.fillStyle = '#3a241a'; ctx.fillRect(pc.x, pc.y + pc.h, pc.w, 5);
        ctx.fillStyle = '#4a2e20'; for (let x = pc.x + 14; x < pc.x + pc.w; x += 22) ctx.fillRect(x, pc.y + 5, 2, pc.h + 2);
        // barandilla tras el Capitán (decorativa)
        ctx.fillStyle = '#3a261c'; ctx.fillRect(pc.x + pc.w - 10, pc.y - 34, 4, 34);
        ctx.fillRect(pc.x + pc.w - 54, pc.y - 34, 4, 34); ctx.fillRect(pc.x + pc.w - 56, pc.y - 34, 50, 4);
        ctx.fillStyle = '#7a2a34'; ctx.beginPath(); ctx.moveTo(pc.x + pc.w - 6, pc.y - 30); ctx.lineTo(pc.x + pc.w - 36, pc.y - 26 + Math.sin(t * 3) * 2); ctx.lineTo(pc.x + pc.w - 6, pc.y - 16); ctx.closePath(); ctx.fill();
    }

    function dibujarPlataformasCapitan(t) {
        const A = ARENA_CAPITAN;
        for (const pl of A.plataformas) {
            const x = Math.round(pl.x), y = Math.round(pl.y), w = pl.w, h = pl.h;
            // repisa de madera con soportes de piedra
            ctx.fillStyle = '#3c2b3e'; ctx.fillRect(x + 8, y + h, w - 16, 8);
            ctx.fillStyle = '#5a3a28'; ctx.fillRect(x, y, w, h);
            ctx.fillStyle = '#8a5c3e'; ctx.fillRect(x, y, w, 4);
            ctx.fillStyle = '#3a241a'; ctx.fillRect(x, y + h - 3, w, 3);
            ctx.fillStyle = 'rgba(40, 24, 16, 0.5)';
            for (let k = x + 22; k < x + w - 6; k += 26) ctx.fillRect(k, y + 4, 2, h - 4);
            // tornapuntas
            ctx.fillStyle = '#33263e';
            ctx.beginPath(); ctx.moveTo(x + 12, y + h + 8); ctx.lineTo(x + 26, y + h + 8); ctx.lineTo(x + 26, y + h + 24); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.moveTo(x + w - 12, y + h + 8); ctx.lineTo(x + w - 26, y + h + 8); ctx.lineTo(x + w - 26, y + h + 24); ctx.closePath(); ctx.fill();
        }
        // zona de salida/meta sobre la plataforma alta (portal dorado con flecha)
        const z = A.salida;
        const pul = 0.5 + 0.5 * Math.sin(t * 4);
        const gl = ctx.createLinearGradient(0, z.y, 0, z.y + z.h + 6);
        gl.addColorStop(0, `rgba(255, 224, 120, ${(0.06 + 0.08 * pul).toFixed(3)})`);
        gl.addColorStop(1, `rgba(255, 224, 120, ${(0.28 + 0.12 * pul).toFixed(3)})`);
        ctx.fillStyle = gl; ctx.fillRect(z.x, z.y, z.w, z.h);
        ctx.strokeStyle = `rgba(255, 228, 140, ${(0.55 + 0.3 * pul).toFixed(3)})`; ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]); ctx.strokeRect(z.x + 1, z.y + 2, z.w - 2, z.h - 4); ctx.setLineDash([]);
        // flecha hacia arriba y banderín
        const ax = z.x + z.w / 2, ay = z.y + 20 - Math.sin(t * 4) * 3;
        ctx.fillStyle = '#ffe066';
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax - 8, ay + 12); ctx.lineTo(ax - 2.5, ay + 12); ctx.lineTo(ax - 2.5, ay + 24); ctx.lineTo(ax + 2.5, ay + 24); ctx.lineTo(ax + 2.5, ay + 12); ctx.lineTo(ax + 8, ay + 12); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#7a4c14'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 9px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('SALIDA', ax, z.y + z.h - 8);
        ctx.textAlign = 'left';
    }

    function dibujarEscalonesCapitan(t) {
        if (!jefe || jefe.tipo !== 'capitan') return;
        for (const e of (jefe.escalones || [])) {
            if (e.estado === 'vuelo') {
                const k = Math.max(0, Math.min(1, e.t / CFG_CAPITAN.ESCALON_VUELO));
                const px = e.x0 + (e.x + e.w / 2 - e.x0) * k, py = e.y0 + (e.y + e.h / 2 - e.y0) * k;
                if (dardosJefeImg.complete && dardosJefeImg.naturalWidth) ctx.drawImage(dardosJefeImg, 3 * 48, 0, 48, 48, px - 24, py - 24, 48, 48);
                else { ctx.fillStyle = '#96683e'; ctx.fillRect(px - 14, py - 2, 28, 4); }
                continue;
            }
            if (e.estado !== 'clavado') continue;
            const parpadea = e.aviso && Math.floor(t * 12) % 2 === 0;
            ctx.save();
            if (parpadea) ctx.globalAlpha = 0.5;
            // escalón de madera + dardo clavado en la pared
            ctx.fillStyle = e.aviso ? '#b08050' : '#8f6040';
            ctx.fillRect(e.x, e.y, e.w, e.h);
            ctx.fillStyle = 'rgba(255, 226, 186, 0.4)'; ctx.fillRect(e.x, e.y, e.w, 2.5);
            ctx.strokeStyle = '#44291a'; ctx.lineWidth = 1.6; ctx.strokeRect(e.x + 0.5, e.y + 0.5, e.w - 1, e.h - 1);
            if (dardosJefeImg.complete && dardosJefeImg.naturalWidth) {
                ctx.drawImage(dardosJefeImg, (e.aviso ? 5 : 4) * 48, 0, 48, 48, e.x - 12, e.y - 20, 48, 48);
            } else {
                ctx.fillStyle = '#d8dee8'; ctx.fillRect(e.x - 8, e.y + 2, 10, 3);
            }
            // chispita de aviso si va a desaparecer
            if (e.aviso) {
                const pul = 0.5 + 0.5 * Math.sin(t * 14);
                ctx.fillStyle = `rgba(255, 224, 120, ${(0.4 + 0.5 * pul).toFixed(3)})`;
                ctx.beginPath(); ctx.arc(e.x + e.w / 2, e.y - 12 - pul * 3, 2.6, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        }
    }

    function dibujarDardosCapitan(t) {
        if (!jefe || jefe.tipo !== 'capitan') return;
        for (const d of (jefe.dardos || [])) {
            if (!d.alive) continue;
            const f = d.tipo === 'alto' ? 1 : d.tipo === 'bajo' ? 2 : 0;
            // estela
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.fillRect(d.x + 16, d.y - 1, 16, 2);
            if (dardosJefeImg.complete && dardosJefeImg.naturalWidth) {
                ctx.drawImage(dardosJefeImg, f * 48, 0, 48, 48, Math.round(d.x) - 24, Math.round(d.y) - 24, 48, 48);
            } else {
                ctx.fillStyle = f === 1 ? '#7db8e8' : f === 2 ? '#ef9a5a' : '#d8c8a0';
                ctx.fillRect(Math.round(d.x) - 14, Math.round(d.y) - 2, 26, 4);
            }
        }
    }

    function frameCapitan(t) {
        const A = CAPITAN.anim;
        const clave = A[jefe.estado] ? jefe.estado : 'guardia';
        const a = A[clave];
        let col;
        if (jefe.estado === 'derrota') col = Math.min(a.n - 1, Math.floor((jefe.derrotaT || 0) * a.fps));
        else if (jefe.estado === 'recupera') col = Math.min(a.n - 1, Math.floor((jefe.estadoT || 0) / CFG_CAPITAN.RECUPERA * a.n));
        else if (jefe.estado === 'guardia' || jefe.estado === 'sinAire') col = Math.floor(t * a.fps) % a.n;
        else col = Math.floor((jefe.estadoT || 0) * a.fps) % a.n;
        return { fila: a.fila, col };
    }

    function dibujarCapitan(t) {
        if (!jefe || jefe.tipo !== 'capitan') return;
        const { fila, col } = frameCapitan(t);
        // halo cuando está sin aire (ventana para escalar)
        if (jefe.estado === 'sinAire') {
            const pul = 0.5 + 0.5 * Math.sin(t * 7);
            ctx.fillStyle = `rgba(176, 124, 242, ${(0.10 + 0.10 * pul).toFixed(3)})`;
            ctx.beginPath(); ctx.ellipse(jefe.x, jefe.y - 46, 62, 58, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.save();
        ctx.translate(Math.round(jefe.x), Math.round(jefe.y));
        ctx.scale(CAPITAN.escala, CAPITAN.escala);
        if (capitanImg.complete && capitanImg.naturalWidth) {
            ctx.drawImage(capitanImg, col * 96, fila * 96, 96, 96, -48, -90, 96, 96);
        } else {
            const colBody = jefe.estado === 'sinAire' || jefe.estado === 'derrota' ? '#9666c4' : '#4abeb0';
            ctx.fillStyle = colBody; ctx.beginPath(); ctx.ellipse(0, -28, 24, 26, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#345c9e'; ctx.fillRect(-22, -48, 44, 9);
            ctx.fillStyle = '#9c6a40'; ctx.fillRect(-46, -34, 36, 7);
            ctx.fillStyle = '#fcf8f0'; ctx.beginPath(); ctx.arc(-9, -30, 5, 0, Math.PI * 2); ctx.arc(8, -30, 5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#1e1824'; ctx.beginPath(); ctx.arc(-9, -30, 2.3, 0, Math.PI * 2); ctx.arc(8, -30, 2.3, 0, Math.PI * 2); ctx.fill();
        }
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
            dibujarParedCapitan(tiempo);
            dibujarPlataformasCapitan(tiempo);
            dibujarEscalonesCapitan(tiempo);
            dibujarCapitan(tiempo);
            dibujarDardosCapitan(tiempo);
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
