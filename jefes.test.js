'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
    ARENA_PRUEBA, ARENA_LANCERO, CFG_LANCERO,
    ARENA_LANZARROCAS, CFG_LANZARROCAS,
    ARENA_SALTARIN, CFG_SALTARIN,
    ARENA_GUARDIAN, CFG_GUARDIAN,
    ARENA_CAPITAN, CFG_CAPITAN,
    TIPOS, direccionPilar, crearJefe, actualizarJefe,
    tocaJefe, tocaRoca, tocaAcido, tocaPinchos, estadoJefe, infoJefe, solidAtArena,
    solidAtEscalones, solidAtCaja, solidoJugadorCapitan, dardoGolpea, dardoGruesoGolpea,
    astillaGolpea, barrilGolpea, tocaPalancaJugador, posEscalonCapitan, respawnCapitan,
    superficieBajoCapitan, dentroCeboCapitan
} = require('./jefes.js');
const { createPlayer, step } = require('./controller.js');

test('la arena de prueba es de pantalla fija 800x450 con suelo, spawn y salida', () => {
    assert.equal(ARENA_PRUEBA.ancho, 800);
    assert.equal(ARENA_PRUEBA.alto, 450);
    assert.equal(ARENA_PRUEBA.suelo.y, 390);
    assert.ok(ARENA_PRUEBA.plataformas.length >= 2);
    assert.ok(ARENA_PRUEBA.spawn && ARENA_PRUEBA.salida);
    const solido = solidAtArena(ARENA_PRUEBA);
    assert.equal(solido(100, 395), true, 'suelo solido');
    assert.equal(solido(100, 100), false, 'aire');
    assert.equal(solido(150, 315), true, 'plataforma solida');
});

test('crearJefe rechaza tipos desconocidos y crea el dummy con la API base', () => {
    assert.throws(() => crearJefe('inventado'));
    for (const tipo of TIPOS) assert.equal(crearJefe(tipo).tipo, tipo);
    const j = crearJefe('dummy', ARENA_PRUEBA);
    assert.deepEqual(estadoJefe(j), { tipo: 'dummy', fase: 1, vida: 3, activa: true, victoria: false, tiempo: 0 });
});

test('el jefe dummy no ataca ni se mueve y acumula tiempo', () => {
    const j = crearJefe('dummy');
    const solido = solidAtArena(ARENA_PRUEBA);
    for (let i = 0; i < 30; i++) actualizarJefe(j, { x: 100, y: 390 }, 1 / 30, solido);
    assert.equal(j.x, 400);
    assert.equal(Math.round(estadoJefe(j).tiempo * 10) / 10, 1);
});

test('tocaJefe solo es cierto con el jugador dentro del cuerpo del jefe', () => {
    const j = crearJefe('dummy');
    assert.equal(tocaJefe(j, { x: 410, y: 380 }), true);
    assert.equal(tocaJefe(j, { x: 100, y: 390 }), false);
    j.activo = false;
    assert.equal(tocaJefe(j, { x: 400, y: 390 }), false, 'un jefe inactivo no toca');
});

// ---------------------------------------------------------------------------
// Jefe 1 - El Rey Lancero (T1-01, T1-03, T1-04, T1-05, T1-10, T1-11)
// ---------------------------------------------------------------------------
const DT = 1 / 60;
const RNG_SIN_FINTA = { rng: () => 0.99 };
const RNG_CON_FINTA = { rng: () => 0.01 };
const jugador = (x, y = 390, onGround = true) => ({ x, y, onGround });

function avanzar(j, player, seg, op) {
    const n = Math.round(seg / DT);
    for (let k = 0; k < n; k++) actualizarJefe(j, player, DT, null, op);
}
function avanzarEventos(j, player, seg, op) {
    const ev = [];
    const n = Math.round(seg / DT);
    for (let k = 0; k < n; k++) { actualizarJefe(j, player, DT, null, op); ev.push(...j.eventos); }
    return ev;
}
function hastaGolpe(j, pj, op, maxPasos = 4000) {
    const objetivo = j.golpes + 1;
    let pasos = 0;
    while (j.golpes < objetivo && pasos < maxPasos) { actualizarJefe(j, pj, DT, null, op); pasos++; }
    assert.equal(j.golpes, objetivo, 'el rey debería haber chocado contra los pinchos');
}

test('T1-01: la arena del Rey Lancero tiene pinchos laterales, suelo, patrulla y spawn', () => {
    assert.equal(ARENA_LANCERO.ancho, 800);
    assert.equal(ARENA_LANCERO.alto, 450);
    assert.equal(ARENA_LANCERO.suelo.y, 390);
    assert.equal(ARENA_LANCERO.pinchos.length, 2);
    const izq = ARENA_LANCERO.pinchos.find((s) => s.lado === 'izq');
    const der = ARENA_LANCERO.pinchos.find((s) => s.lado === 'der');
    assert.deepEqual([izq.x, izq.w, izq.y, izq.y + izq.h], [0, 38, 300, 390]);
    assert.deepEqual([der.x, der.w, der.x + der.w], [762, 38, 800]);
    assert.deepEqual(ARENA_LANCERO.patrulla, { min: 320, max: 480, centro: 400 });
    assert.ok(ARENA_LANCERO.spawn && ARENA_LANCERO.salida);
    const solido = solidAtArena(ARENA_LANCERO);
    assert.equal(solido(400, 395), true);
    assert.equal(solido(400, 200), false);
    assert.equal(tocaPinchos(ARENA_LANCERO, 10, 390), true, 'zona de pinchos izquierda');
    assert.equal(tocaPinchos(ARENA_LANCERO, 400, 390), false, 'centro libre');
    assert.equal(tocaPinchos(ARENA_LANCERO, 790, 320), true, 'zona de pinchos derecha');
    assert.equal(tocaPinchos(ARENA_LANCERO, 790, 250), false, 'por encima de los pinchos');
});

test('el Rey Lancero nace con 5 puntos de vida y la API base lo expone', () => {
    const j = crearJefe('lancero', ARENA_LANCERO);
    assert.equal(j.tipo, 'lancero');
    assert.equal(j.estado, 'patrulla');
    assert.equal(j.vida, 5);
    assert.equal(j.vidaMax, 5);
    assert.equal(j.fase, 1);
    assert.equal(j.x, 400);
    assert.equal(j.y, 390);
    assert.deepEqual(infoJefe(j), {
        tipo: 'lancero', estado: 'patrulla', fase: 1, vida: 5, vidaMax: 5,
        golpes: 0, dir: -1, victoria: false, activo: true, tiempo: 0
    });
    // creado sin arena usa la del Lancero (no la de prueba)
    const j2 = crearJefe('lancero');
    assert.equal(j2.arena.id, 'lancero');
});

test('patrulla: camina despacio entre 320 y 480, mira al jugador y dispara aviso a <=520 px en el suelo', () => {
    const j = crearJefe('lancero', ARENA_LANCERO);
    // jugador en el aire: no dispara aviso, camina hacia él y se queda en el límite
    const aire = jugador(100, 300, false);
    avanzar(j, aire, 1, RNG_SIN_FINTA);
    assert.equal(j.estado, 'patrulla');
    assert.equal(j.dir, -1);
    assert.ok(Math.abs(j.x - (400 - 30 * 1)) < 0.01, '30 px/s: ' + j.x);
    avanzar(j, aire, 10, RNG_SIN_FINTA);
    assert.equal(j.estado, 'patrulla');
    assert.equal(j.x, 320, 'tope izquierdo de patrulla');
    // jugador en el aire a la derecha: se gira y se queda en 480
    avanzar(j, jugador(700, 300, false), 20, RNG_SIN_FINTA);
    assert.equal(j.estado, 'patrulla');
    assert.equal(j.dir, 1);
    assert.equal(j.x, 480, 'tope derecho de patrulla');
    // jugador lejos (>520 px) en el suelo: no dispara
    const j2 = crearJefe('lancero', ARENA_LANCERO);
    actualizarJefe(j2, jugador(1000), DT, null, RNG_SIN_FINTA);
    assert.equal(j2.estado, 'patrulla');
    // jugador en el aire a distancia corta: no dispara
    actualizarJefe(j2, jugador(500, 330, false), DT, null, RNG_SIN_FINTA);
    assert.equal(j2.estado, 'patrulla');
    // jugador en el suelo y cerca: aviso, mirando hacia su lado
    actualizarJefe(j2, jugador(600), DT, null, RNG_SIN_FINTA);
    assert.equal(j2.estado, 'aviso');
    assert.equal(j2.dir, 1);
    assert.equal(j2.vx, 0);
});

test('aviso dura 0.6 s: a 0.58 s sigue avisando y al llegar a 0.6 s embiste', () => {
    const j = crearJefe('lancero', ARENA_LANCERO);
    const pj = jugador(600);
    actualizarJefe(j, pj, DT, null, RNG_SIN_FINTA);
    assert.equal(j.estado, 'aviso');
    for (let k = 0; k < 35; k++) {
        actualizarJefe(j, pj, DT, null, RNG_SIN_FINTA); // 0.583 s
        assert.equal(j.estado, 'aviso', 'cuadro ' + (k + 1));
    }
    const ev = avanzarEventos(j, pj, DT, RNG_SIN_FINTA);
    assert.equal(j.estado, 'embestida');
    assert.ok(ev.some((e) => e.tipo === 'embestida' && e.dir === 1));
});

test('embestida: corre a la velocidad configurada, choca con la pared de pinchos, suma un golpe y rebota 30 px', () => {
    const j = crearJefe('lancero', ARENA_LANCERO);
    const pj = jugador(700);
    actualizarJefe(j, pj, DT, null, RNG_SIN_FINTA);
    avanzar(j, pj, 0.6, RNG_SIN_FINTA);
    assert.equal(j.estado, 'embestida');
    assert.equal(j.dir, 1);
    const x0 = j.x;
    const evEmb = avanzarEventos(j, pj, 10 * DT, RNG_SIN_FINTA);
    assert.ok(Math.abs((j.x - x0) - CFG_LANCERO.EMBESTIDA_VEL * 10 * DT) < 0.01, 'velocidad de embestida');
    assert.ok(evEmb.some((e) => e.tipo === 'paso'), 'pasos pesados cada 0.15 s');
    let pasos = 0;
    while (j.estado === 'embestida' && pasos < 300) { actualizarJefe(j, pj, DT, null, RNG_SIN_FINTA); pasos++; }
    assert.equal(j.estado, 'estrellado');
    assert.equal(j.golpes, 1);
    assert.equal(j.vida, 4);
    assert.equal(j.fase, 1, 'con 1 golpe sigue en fase 1');
    assert.equal(j.x, 740, 'el cuerpo (22 px) toca los pinchos en x=762');
    // rebote: 30 px hacia el centro durante los primeros 0.25 s
    avanzar(j, pj, 0.3, RNG_SIN_FINTA);
    assert.ok(Math.abs(j.x - 710) < 0.01, 'rebote de 30 px: ' + j.x);
    // dura 1.2 s en total: a 1.15 s sigue estrellado y a 1.25 s ya está en vuelve
    avanzar(j, pj, 0.85, RNG_SIN_FINTA);
    assert.equal(j.estado, 'estrellado');
    avanzar(j, pj, 0.1, RNG_SIN_FINTA);
    assert.equal(j.estado, 'vuelve');
    // vuelve al centro caminando despacio y retoma patrulla
    const xv = j.x;
    avanzar(j, pj, 0.5, RNG_SIN_FINTA);
    assert.ok(j.x < xv, 'camina hacia el centro');
    assert.ok(Math.abs((xv - j.x) - CFG_LANCERO.VUELVE_VEL * 0.5) < 2.0, 'a la velocidad de vuelta configurada');
    let vueltas = 0;
    while (j.estado === 'vuelve' && vueltas < 2000) { actualizarJefe(j, pj, DT, null, RNG_SIN_FINTA); vueltas++; }
    assert.equal(j.estado, 'patrulla');
    assert.ok(j.x >= 320 && j.x <= 480);
});

test('embestida hacia la izquierda: choca en x=60 y rebota hacia el centro', () => {
    const j = crearJefe('lancero', ARENA_LANCERO);
    const pj = jugador(100);
    actualizarJefe(j, pj, DT, null, RNG_SIN_FINTA);
    assert.equal(j.estado, 'aviso');
    assert.equal(j.dir, -1);
    avanzar(j, pj, 0.6, RNG_SIN_FINTA);
    assert.equal(j.estado, 'embestida');
    let pasos = 0;
    while (j.estado === 'embestida' && pasos < 400) { actualizarJefe(j, pj, DT, null, RNG_SIN_FINTA); pasos++; }
    assert.equal(j.estado, 'estrellado');
    assert.equal(j.x, 60);
    avanzar(j, pj, 0.3, RNG_SIN_FINTA);
    assert.ok(Math.abs(j.x - 90) < 0.01, 'rebote hacia el centro: ' + j.x);
});

test('3er golpe: se enoja, pasa a fase 2 (corona chueca, embestida +10 %) y la fase 2 admite fintas', () => {
    const j = crearJefe('lancero', ARENA_LANCERO);
    const pj = jugador(700);
    hastaGolpe(j, pj, RNG_SIN_FINTA);
    assert.equal(j.golpes, 1);
    avanzarEventos(j, pj, 1.25, RNG_SIN_FINTA);
    assert.equal(j.estado, 'vuelve');
    hastaGolpe(j, pj, RNG_SIN_FINTA);
    assert.equal(j.golpes, 2);
    assert.equal(j.fase, 1);
    avanzar(j, pj, 1.25, RNG_SIN_FINTA);
    hastaGolpe(j, pj, RNG_SIN_FINTA);
    assert.equal(j.golpes, 3);
    assert.equal(j.vida, 2, 'al perder 3 de 5 quedan 2');
    assert.equal(j.estado, 'estrellado');
    assert.equal(j.fase, 1, 'la fase 2 entra con la animación de enojo');
    const ev = avanzarEventos(j, pj, CFG_LANCERO.ESTRELLADO, RNG_SIN_FINTA);
    assert.ok(ev.some((e) => e.tipo === 'enojo'), 'evento enojo');
    assert.equal(j.estado, 'enojo');
    assert.equal(j.fase, 2);
    assert.equal(j.enojoHecho, true);
    // el rugido dura 0.8 s y luego vuelve
    avanzar(j, pj, CFG_LANCERO.ENOJO - 0.05, RNG_SIN_FINTA);
    assert.equal(j.estado, 'enojo');
    avanzar(j, pj, 0.1, RNG_SIN_FINTA);
    assert.equal(j.estado, 'vuelve');
    // siguiente aviso en fase 2: la embestida es más rápida (+10 %)
    hastaGolpe(j, pj, RNG_SIN_FINTA);
    assert.equal(j.golpes, 4);
    assert.equal(j.vida, 1);
    // fase 2 con rng bajo: finta
    const j2 = crearJefe('lancero', ARENA_LANCERO);
    j2.fase = 2; j2.golpes = 3; j2.vida = 2; j2.enojoHecho = true;
    actualizarJefe(j2, pj, DT, null, RNG_CON_FINTA);
    assert.equal(j2.estado, 'aviso');
    avanzar(j2, pj, CFG_LANCERO.AVISO, RNG_CON_FINTA);
    assert.equal(j2.estado, 'finta');
    assert.equal(j2.estadoT, 0);
});

test('fase 2: la embestida es un 10 % más rápida que en fase 1', () => {
    const pj = jugador(700);
    const j1 = crearJefe('lancero', ARENA_LANCERO);
    actualizarJefe(j1, pj, DT, null, RNG_SIN_FINTA);
    avanzar(j1, pj, CFG_LANCERO.AVISO, RNG_SIN_FINTA);
    assert.equal(j1.estado, 'embestida');
    assert.ok(Math.abs(j1.velEmbestida - CFG_LANCERO.EMBESTIDA_VEL) < 1e-9);
    const j2 = crearJefe('lancero', ARENA_LANCERO);
    j2.fase = 2; j2.golpes = 3; j2.vida = 2; j2.enojoHecho = true;
    actualizarJefe(j2, pj, DT, null, RNG_SIN_FINTA);
    avanzar(j2, pj, CFG_LANCERO.AVISO, RNG_SIN_FINTA);
    assert.equal(j2.estado, 'embestida');
    assert.ok(Math.abs(j2.velEmbestida - CFG_LANCERO.EMBESTIDA_VEL * CFG_LANCERO.EMBESTIDA_FASE2) < 1e-9);
});

test('finta: dura 0.45 s, no mueve ni suma golpe, nunca sale en fase 1 ni dos seguidas', () => {
    const pj = jugador(700);
    // en fase 1 jamás hay finta aunque el rng dé 0.01
    const jf = crearJefe('lancero', ARENA_LANCERO);
    actualizarJefe(jf, pj, DT, null, RNG_CON_FINTA);
    avanzar(jf, pj, CFG_LANCERO.AVISO, RNG_CON_FINTA);
    assert.equal(jf.estado, 'embestida', 'fase 1 sin fintas');

    const j = crearJefe('lancero', ARENA_LANCERO);
    j.fase = 2; j.golpes = 3; j.vida = 2; j.enojoHecho = true;
    j.x = 400; j.estado = 'patrulla'; j.estadoT = 0; j.cooldown = 0;
    actualizarJefe(j, pj, DT, null, RNG_CON_FINTA);
    assert.equal(j.estado, 'aviso');
    const ev = avanzarEventos(j, pj, CFG_LANCERO.AVISO, RNG_CON_FINTA);
    assert.ok(ev.some((e) => e.tipo === 'finta'));
    assert.equal(j.estado, 'finta');
    assert.equal(j.golpes, 3, 'la finta no suma golpes');
    const xFinta = j.x;
    // durante la finta no se mueve
    for (let k = 0; k < 26; k++) {
        actualizarJefe(j, pj, DT, null, RNG_CON_FINTA);
        assert.equal(j.estado, 'finta');
        assert.equal(j.x, xFinta);
    }
    actualizarJefe(j, pj, DT, null, RNG_CON_FINTA); // 27 cuadros = 0.45 s
    assert.equal(j.estado, 'patrulla');
    assert.equal(j.fintaSeguida, true);
    assert.equal(j.golpes, 3);
    // la siguiente vez, aunque el rng quiera finta, embiste (no dos fintas seguidas)
    let pasos = 0;
    while (j.estado !== 'aviso' && pasos < 60) { actualizarJefe(j, pj, DT, null, RNG_CON_FINTA); pasos++; }
    assert.equal(j.estado, 'aviso');
    assert.equal(j.fintaSeguida, true);
    avanzar(j, pj, CFG_LANCERO.AVISO, RNG_CON_FINTA);
    assert.equal(j.estado, 'embestida', 'tras una finta la siguiente es real');
    assert.equal(j.fintaSeguida, false);
    // tras una embestida real, la finta vuelve a estar permitida
    j.estado = 'patrulla'; j.estadoT = 0; j.cooldown = 0; j.x = 400;
    actualizarJefe(j, pj, DT, null, RNG_CON_FINTA);
    assert.equal(j.estado, 'aviso');
    avanzar(j, pj, CFG_LANCERO.AVISO, RNG_CON_FINTA);
    assert.equal(j.estado, 'finta');
});

test('5º golpe: derrota con victoria (estado derrota, inofensivo, vida 0)', () => {
    const j = crearJefe('lancero', ARENA_LANCERO);
    const pj = jugador(700);
    for (let n = 1; n <= 5; n++) {
        hastaGolpe(j, pj, RNG_SIN_FINTA);
        assert.equal(j.golpes, n);
        assert.equal(j.vida, 5 - n);
        if (n < 5) {
            assert.equal(j.estado, 'estrellado');
            avanzar(j, pj, 1.25 + (n === 3 ? CFG_LANCERO.ENOJO : 0), RNG_SIN_FINTA);
        }
    }
    assert.equal(j.vida, 0);
    assert.equal(j.estado, 'estrellado');
    assert.equal(j.victoria, false, 'aún no es victoria hasta que termina la animación');
    const ev = avanzarEventos(j, pj, CFG_LANCERO.ESTRELLADO, RNG_SIN_FINTA);
    assert.ok(ev.some((e) => e.tipo === 'derrota'));
    assert.equal(j.estado, 'derrota');
    assert.equal(j.victoria, true);
    assert.equal(estadoJefe(j).victoria, true);
    assert.equal(j.fase, 2, 'llegó a la fase 2 en el 3er golpe');
    // en derrota ya no se mueve ni daña
    const xd = j.x;
    avanzar(j, pj, 3, RNG_SIN_FINTA);
    assert.equal(j.estado, 'derrota');
    assert.equal(j.golpes, 5);
    assert.equal(j.x, xd);
    assert.equal(tocaJefe(j, { x: j.x, y: 380 }), false);
});

test('T1-05: el hitbox (44x42 en los pies) daña en patrulla/aviso/embestida y no en estrellado/enojo/vuelve/derrota', () => {
    const j = crearJefe('lancero', ARENA_LANCERO);
    assert.equal(tocaJefe(j, { x: 400, y: 380 }), true, 'en patrulla daña');
    assert.equal(tocaJefe(j, { x: 421.9, y: 380 }), true, 'borde x dentro');
    assert.equal(tocaJefe(j, { x: 422.5, y: 380 }), false, 'fuera en x');
    assert.equal(tocaJefe(j, { x: 400, y: 349 }), true, 'justo dentro por arriba');
    assert.equal(tocaJefe(j, { x: 400, y: 348 }), false, 'justo por encima del hitbox');
    assert.equal(tocaJefe(j, { x: 400, y: 396.5 }), false, 'por debajo del margen de los pies');
    j.estado = 'aviso';
    assert.equal(tocaJefe(j, { x: 400, y: 380 }), true, 'en aviso daña');
    j.estado = 'embestida';
    assert.equal(tocaJefe(j, { x: 400, y: 380 }), true, 'en embestida daña');
    for (const est of ['estrellado', 'enojo', 'vuelve', 'derrota']) {
        j.estado = est;
        assert.equal(tocaJefe(j, { x: 400, y: 380 }), false, est + ' no daña');
    }
    j.estado = 'patrulla';
    j.activo = false;
    assert.equal(tocaJefe(j, { x: 400, y: 380 }), false, 'inactivo no daña');
});

// ---------------------------------------------------------------------------
// T1-12 - Pulido: colocación del aviso, salto justo al empezar la embestida y
// que quedarse quieto no sirva para ganar.
// ---------------------------------------------------------------------------
test('T1-12: durante el aviso el rey se coloca a AVISO_DIST del jugador (avanza si está lejos y retrocede si está pegado)', () => {
    // jugador cerca: el rey retrocede para coger carrerilla y queda a 125 px
    const j = crearJefe('lancero', ARENA_LANCERO);
    const pj = jugador(550);
    actualizarJefe(j, pj, DT, null, RNG_SIN_FINTA); // entra en aviso desde x=400
    assert.equal(j.estado, 'aviso');
    assert.equal(j.dir, 1);
    assert.equal(j.objetivoX, 550 - CFG_LANCERO.AVISO_DIST);
    assert.ok(j.objetivoX < 550, 'retrocede respecto al jugador');
    avanzar(j, pj, CFG_LANCERO.AVISO - DT, RNG_SIN_FINTA);
    assert.equal(j.estado, 'aviso');
    assert.ok(Math.abs(j.x - j.objetivoX) < 0.01, 'se coloca en el objetivo: ' + j.x);
    assert.ok(Math.abs((pj.x - j.x) - CFG_LANCERO.AVISO_DIST) < 0.01, 'queda a 125 px del jugador');
    // jugador pegado por la izquierda: da un paso atrás hacia la derecha
    const j2 = crearJefe('lancero', ARENA_LANCERO);
    j2.x = 400;
    const pj2 = jugador(410);
    actualizarJefe(j2, pj2, DT, null, RNG_SIN_FINTA);
    assert.equal(j2.objetivoX, 410 - CFG_LANCERO.AVISO_DIST);
    avanzar(j2, pj2, CFG_LANCERO.AVISO - DT, RNG_SIN_FINTA);
    assert.ok(Math.abs(j2.x - j2.objetivoX) < 0.01);
    // jugador a la izquierda: se coloca a su derecha para cargar hacia la izquierda
    const j3 = crearJefe('lancero', ARENA_LANCERO);
    const pj3 = jugador(300);
    j3.x = 400;
    actualizarJefe(j3, pj3, DT, null, RNG_SIN_FINTA);
    assert.equal(j3.dir, -1);
    assert.equal(j3.objetivoX, 300 + CFG_LANCERO.AVISO_DIST);
    avanzar(j3, pj3, CFG_LANCERO.AVISO - DT, RNG_SIN_FINTA);
    assert.ok(Math.abs(j3.x - j3.objetivoX) < 0.01);
    assert.ok(Math.abs((j3.x - pj3.x) - CFG_LANCERO.AVISO_DIST) < 0.01);
});

test('T1-12: saltar justo al empezar la embestida libra el golpe y el rey se estrella; quedarse quieto recibe el daño', () => {
    const DT2 = 1 / 30; // mismo paso que el controlador
    const op = RNG_SIN_FINTA;
    const pj = jugador(600);
    const solido = solidAtArena(ARENA_LANCERO);

    function prepararEmbestida() {
        const j = crearJefe('lancero', ARENA_LANCERO);
        actualizarJefe(j, pj, DT2, null, op); // aviso
        for (let k = 0; k < 18; k++) actualizarJefe(j, pj, DT2, null, op); // 0.6 s
        assert.equal(j.estado, 'embestida');
        return j;
    }
    const jSaltando = prepararEmbestida();
    assert.ok(Math.abs((pj.x - jSaltando.x) - CFG_LANCERO.AVISO_DIST) < 1.5, 'colocado a ~125 px: ' + (pj.x - jSaltando.x));

    // A) el slime salta (mantiene el salto 12 cuadros = 0.4 s) en cuanto arranca la embestida
    const pc = createPlayer(600, 390);
    let contactos = 0;
    for (let k = 0; k < 60; k++) {
        step(pc, { jump: k < 12 }, solido);
        actualizarJefe(jSaltando, pc, DT2, null, op);
        if (tocaJefe(jSaltando, pc)) contactos++;
    }
    assert.equal(contactos, 0, 'saltando a tiempo no hay contacto');
    assert.equal(jSaltando.golpes, 1, 'el rey se estrella y suma un golpe');
    assert.equal(jSaltando.vida, 4);

    // B) el slime se queda quieto: la embestida lo atropella
    const jQuieto = prepararEmbestida();
    const pq = createPlayer(600, 390);
    let contactosQuieto = 0;
    for (let k = 0; k < 30; k++) {
        step(pq, {}, solido);
        actualizarJefe(jQuieto, pq, DT2, null, op);
        if (tocaJefe(jQuieto, pq)) contactosQuieto++;
    }
    assert.ok(contactosQuieto >= 1, 'quedarse quieto recibe el contacto de la embestida');
    assert.equal(jQuieto.golpes, 1, 'el rey igualmente se estrella contra los pinchos');
});

// ---------------------------------------------------------------------------
// Jefe 2 - La Madre Lanzarrocas (T2-01..T2-12)
// ---------------------------------------------------------------------------
const rocaVuelo = (x, y, tx, ty) => ({ x, y, vx: 0, vy: 0, targetX: tx, targetY: ty, T: 1, t: 0, estado: 'vuelo', timer: 0, dir: 1, rot: 0, alive: true, paso: 0 });
const rocaRueda = (x, dir) => ({ x, y: 370, vx: dir * CFG_LANZARROCAS.ROCA_RODAJE, vy: 0, targetX: x, targetY: 370, T: 0, t: 0, estado: 'rueda', timer: 0, dir, rot: 0, alive: true, paso: 0 });

test('T2-01: la arena de la Madre Lanzarrocas tiene plataforma alta y 2 pilares de 4 HP', () => {
    assert.equal(ARENA_LANZARROCAS.ancho, 800);
    assert.equal(ARENA_LANZARROCAS.suelo.y, 390);
    assert.equal(ARENA_LANZARROCAS.plataformaMadre.y, 120);
    assert.equal(ARENA_LANZARROCAS.plataformaMadre.x, 300);
    assert.equal(ARENA_LANZARROCAS.plataformaMadre.x + ARENA_LANZARROCAS.plataformaMadre.w, 740);
    const j = crearJefe('lanzarrocas', ARENA_LANZARROCAS);
    assert.equal(j.pilares.length, 2);
    assert.deepEqual(j.pilares.map((pl) => [pl.id, pl.x, pl.vida]), [['izq', 430, 4], ['der', 610, 4]]);
    assert.equal(j.vida, 8);
    assert.equal(j.vidaMax, 8);
    assert.equal(j.golpes, 0);
    assert.equal(j.estado, 'reposo');
    assert.equal(j.x, CFG_LANZARROCAS.X_MADRE);
    assert.equal(j.y, 120);
    assert.equal(j.fase, 1);
    // creado sin arena usa la de la Madre
    assert.equal(crearJefe('lanzarrocas').arena.id, 'lanzarrocas');
});

test('T2-02/T2-12: la sombra sigue al jugador y la roca rueda al pilar vivo más cercano', () => {
    // helpers de dirección: lados, centro y empate
    const j0 = crearJefe('lanzarrocas', ARENA_LANZARROCAS);
    assert.equal(direccionPilar(j0, 180), 1, 'desde la izquierda va al pilar izquierdo');
    assert.equal(direccionPilar(j0, 740), -1, 'desde la derecha va al pilar derecho');
    assert.equal(direccionPilar(j0, 400), 1, 'desde el centro va al más cercano (izquierdo, x=442)');
    assert.equal(direccionPilar(j0, 532), -1, 'en empate exacto va al más cercano al centro: el izquierdo, rodando hacia la izquierda');
    j0.pilares[0].vida = 0;
    assert.equal(direccionPilar(j0, 180), 1, 'con el izquierdo caído, desde la izquierda va al derecho');
    j0.pilares[1].vida = 0;
    assert.equal(direccionPilar(j0, 300), 1, 'sin pilares rueda hacia el centro');
    assert.equal(direccionPilar(j0, 500), -1);

    // ciclo real: reposo 0.6 s -> apunta (la sombra sigue al jugador) -> lanza -> recupera
    const j = crearJefe('lanzarrocas', ARENA_LANZARROCAS);
    const pj = { x: 180, y: 390, onGround: true };
    assert.equal(j.estado, 'reposo');
    for (let k = 0; k < 36; k++) actualizarJefe(j, pj, DT, null);
    assert.equal(j.estado, 'apunta');
    assert.equal(j.sombraX, 180);
    pj.x = 740; actualizarJefe(j, pj, DT, null);
    assert.equal(j.sombraX, 740, 'la sombra sigue al jugador mientras apunta');
    assert.equal(j.dir, 1);
    pj.x = 5; actualizarJefe(j, pj, DT, null);
    assert.equal(j.sombraX, CFG_LANZARROCAS.SOMBRA_MARGEN, 'la sombra se queda dentro de los márgenes');
    pj.x = 180;
    const ev = [];
    for (let k = 0; k < 48; k++) { actualizarJefe(j, pj, DT, null); ev.push(...j.eventos); }
    assert.ok(ev.some((e) => e.tipo === 'madreLanza'));
    assert.equal(j.estado, 'lanza');
    assert.equal(j.rocas.length, 1);
    const roca = j.rocas[0];
    assert.equal(roca.targetX, 180, 'el objetivo queda fijado en la x del jugador al lanzar');
    assert.equal(roca.estado, 'vuelo');
    // vuela en parábola ~0.85 s y aterriza en el suelo
    let ticksVuelo = 0;
    while (roca.estado === 'vuelo' && ticksVuelo < 120) { actualizarJefe(j, pj, DT, null); ticksVuelo++; }
    assert.equal(roca.estado, 'aterriza');
    assert.ok(ticksVuelo >= 46 && ticksVuelo <= 53, 'vuelo de ~0.85 s: ' + ticksVuelo);
    assert.equal(roca.y, 370, 'aterriza sobre el suelo (390 - 20)');
    assert.equal(roca.dir, 1, 'desde 180 rueda hacia la derecha, al pilar izquierdo');
    let ticksRod = 0;
    while (roca.estado === 'aterriza' && ticksRod < 30) { actualizarJefe(j, pj, DT, null); ticksRod++; }
    assert.equal(roca.estado, 'rueda');

    // desde la derecha (x=740) la siguiente roca rueda hacia el pilar derecho
    const j2 = crearJefe('lanzarrocas', ARENA_LANZARROCAS);
    const pj2 = { x: 740, y: 390, onGround: true };
    for (let k = 0; k < 36 + 48; k++) actualizarJefe(j2, pj2, DT, null);
    assert.equal(j2.rocas.length, 1);
    assert.equal(j2.rocas[0].targetX, 740);
    let tt = 0;
    while (j2.rocas[0].estado === 'vuelo' && tt < 120) { actualizarJefe(j2, pj2, DT, null); tt++; }
    assert.equal(j2.rocas[0].dir, -1, 'desde 740 rueda hacia la izquierda, al pilar derecho');
});

test('T2-04/T2-05: 4 rocas derriban el primer pilar (fase 2 + enojo) y 8 rocas derrotan a la Madre', () => {
    const j = crearJefe('lanzarrocas', ARENA_LANZARROCAS);
    const pj = { x: 180, y: 390, onGround: true };
    let lanzadas = 0, enojos = 0, caidas = 0, puente = 0, golpesPilar = 0, t = 0, tFase2 = 0, ordenCaidas = [];
    let primerPilarEn0 = false;
    for (let k = 0; k < 60 * 60 && !j.victoria; k++) {
        actualizarJefe(j, pj, DT, null);
        t += DT;
        for (const e of j.eventos) {
            if (e.tipo === 'madreLanza') lanzadas++;
            else if (e.tipo === 'madreEnojo') enojos++;
            else if (e.tipo === 'pilarGolpe') golpesPilar++;
            else if (e.tipo === 'pilarCae') { caidas++; ordenCaidas.push(e.pilar); }
            else if (e.tipo === 'puenteCae') puente++;
        }
        if (j.pilares[0].vida === 0 && !primerPilarEn0) { primerPilarEn0 = true; tFase2 = t; assert.equal(j.fase, 2, 'al caer el primer pilar pasa a fase 2'); assert.equal(j.victoria, false); }
    }
    assert.equal(j.pilares[0].vida, 0);
    assert.equal(j.pilares[1].vida, 0);
    assert.equal(j.vida, 0);
    assert.equal(j.golpes, 8);
    assert.ok(lanzadas >= 8 && lanzadas <= 10, 'hacen falta 8 impactos (4 por pilar); alguna roca extra puede quedar en vuelo al caer: ' + lanzadas);
    assert.equal(golpesPilar, 8);
    assert.deepEqual(ordenCaidas, ['izq', 'der']);
    assert.equal(caidas, 2);
    assert.equal(enojos, 1, 'se enoja una sola vez');
    assert.equal(puente, 1, 'el puente se derrumba al caer el segundo pilar');
    assert.equal(j.estado, 'derrota');
    assert.equal(j.victoria, true);
    assert.ok(tFase2 > 4 && t > tFase2 + 4, 'la fase 2 acelera la pelea (t=' + t.toFixed(1) + ' s)');
});

test('T2-05: en fase 2 los tiempos de reposo y apunte son más cortos', () => {
    // fase 1: reposo 0.6 s (36 ticks a 1/60); fase 2: 0.3 s (18 ticks)
    for (const [fase, esperado] of [[1, 36], [2, 18]]) {
        const j = crearJefe('lanzarrocas', ARENA_LANZARROCAS);
        j.fase = fase;
        const pj = { x: 400, y: 390, onGround: true };
        let ticks = 0;
        while (j.estado === 'reposo' && ticks < 120) { actualizarJefe(j, pj, DT, null); ticks++; }
        assert.equal(j.estado, 'apunta');
        assert.equal(ticks, esperado, 'reposo fase ' + fase);
        let tickA = 0;
        while (j.estado === 'apunta' && tickA < 120) { actualizarJefe(j, pj, DT, null); tickA++; }
        assert.equal(Math.round(tickA), Math.round((fase === 2 ? CFG_LANZARROCAS.APUNTA_2 : CFG_LANZARROCAS.APUNTA) * 60), 'apunte fase ' + fase);
    }
});

test('T2-06: el contacto con la roca (cayendo o rodando) daña, y saltar por encima de la que rueda lo libra', () => {
    const j = crearJefe('lanzarrocas', ARENA_LANZARROCAS);
    assert.equal(tocaJefe(j, { x: 400, y: 390 }), false, 'sin rocas no daña');
    j.rocas.push(rocaRueda(400, 1));
    assert.equal(tocaJefe(j, { x: 410, y: 390 }), true, 'roca rodando a la altura del suelo');
    assert.equal(tocaJefe(j, { x: 424, y: 390 }), false, 'fuera del ancho de choque');
    assert.equal(tocaJefe(j, { x: 400, y: 350 }), false, 'saltando por encima no toca');
    assert.equal(tocaJefe(j, { x: 400, y: 356 }), false, 'justo en el borde del alto de choque (34 px) libra');
    assert.equal(tocaJefe(j, { x: 400, y: 357 }), true, 'un píxel por debajo del borde sí toca');
    const r = tocaRoca(j, { x: 400, y: 390 });
    assert.ok(r && r.estado === 'rueda', 'tocaRoca devuelve la roca para el retroceso');
    // roca en vuelo: golpea si el slime está a su altura
    j.rocas.length = 0;
    j.rocas.push(rocaVuelo(400, 200, 400, 370));
    assert.equal(tocaJefe(j, { x: 405, y: 230 }), true);
    assert.equal(tocaJefe(j, { x: 430, y: 230 }), false);
    assert.equal(tocaJefe(j, { x: 405, y: 330 }), false);
    // en derrota ya no daña
    j.estado = 'derrota';
    j.rocas.length = 0; j.rocas.push(rocaRueda(400, 1));
    assert.equal(tocaJefe(j, { x: 400, y: 390 }), false);
});

test('T2-11: una roca que sale de la pantalla no daña ni golpea pilares; solo rompe el pilar que toca', () => {
    const j = crearJefe('lanzarrocas', ARENA_LANZARROCAS);
    j.estado = 'recupera'; j.estadoT = 0;
    j.rocas.push(rocaRueda(790, 1));
    for (let k = 0; k < 25; k++) {
        actualizarJefe(j, { x: 100, y: 390, onGround: true }, DT, null);
        assert.equal(tocaJefe(j, { x: 400, y: 390 }), false);
        assert.equal(j.eventos.some((e) => e.tipo === 'pilarGolpe'), false);
    }
    assert.equal(j.rocas.length, 0, 'la roca sale y desaparece');
    assert.equal(j.pilares[0].vida, 4);
    assert.equal(j.pilares[1].vida, 4);
    // una roca que pasa junto a un pilar vivo lo golpea una sola vez y se rompe
    j.rocas.push(rocaRueda(400, 1));
    let golpes = [];
    for (let k = 0; k < 30; k++) { actualizarJefe(j, { x: 100, y: 390, onGround: true }, DT, null); golpes.push(...j.eventos.filter((e) => e.tipo === 'pilarGolpe')); }
    assert.equal(golpes.length, 1);
    assert.equal(golpes[0].pilar, 'izq');
    assert.equal(j.pilares[0].vida, 3);
    assert.equal(j.rocas.length, 0, 'la roca se rompe en el choque');
});

// ---------------------------------------------------------------------------
// Jefe 3 - El Saltarín Mayor (T3-01..T3-11)
// ---------------------------------------------------------------------------
const pjSalt = (x = 500) => ({ x, y: 390, onGround: true, vy: 0 });
// Simula un salto del jugador: un tick en el suelo (fija prevSuelo) y otro en el aire subiendo.
function copiarSalto(j, x = 500) {
    actualizarJefe(j, pjSalt(x), DT, null);
    const ev = [];
    actualizarJefe(j, { x, y: 389, onGround: false, vy: -230 }, DT, null);
    ev.push(...j.eventos);
    return ev;
}
function hastaEstado(j, estados, max = 600, x = 500) {
    const ev = [];
    let k = 0;
    while (!estados.includes(j.estado) && k < max) {
        actualizarJefe(j, { x, y: 390, onGround: true, vy: 0 }, DT, null);
        ev.push(...j.eventos);
        k++;
    }
    return ev;
}

test('T3-01: la arena del Saltarín Mayor tiene suelo, techo de pinchos por tramos y huecos lisos', () => {
    assert.equal(ARENA_SALTARIN.ancho, 800);
    assert.equal(ARENA_SALTARIN.suelo.y, 390);
    assert.equal(ARENA_SALTARIN.techoY, 34);
    assert.deepEqual(ARENA_SALTARIN.techoPinchos.map((z) => [z.x0, z.x1]), [[100, 290], [370, 520], [600, 760]]);
    // huecos lisos entre los tramos: 0..100, 290..370, 520..600, 760..800
    const j = crearJefe('saltarin', ARENA_SALTARIN);
    assert.equal(j.estado, 'sigue');
    assert.equal(j.vida, 3);
    assert.equal(j.vidaMax, 3);
    assert.equal(j.n, 0);
    assert.equal(j.pinchazos, 0);
    assert.equal(j.y, 390);
    assert.equal(crearJefe('saltarin').arena.id, 'saltarin');
});

test('T3-02: sigue al jugador a 55 px/s, se para a 40 px y cada salto del jugador dispara un salto del jefe', () => {
    const j = crearJefe('saltarin', ARENA_SALTARIN);
    j.x = 160;
    const pj = pjSalt(300);
    for (let k = 0; k < 30; k++) actualizarJefe(j, pj, DT, null); // 0.5 s
    assert.ok(Math.abs(j.x - (160 + 55 * 0.5)) < 0.01, 'avanza a 55 px/s: ' + j.x);
    assert.equal(j.dir, 1);
    for (let k = 0; k < 240; k++) actualizarJefe(j, pj, DT, null);
    assert.equal(j.x, 300 - CFG_SALTARIN.PARADA, 'se para a 40 px del jugador');
    assert.equal(j.estado, 'sigue');
    // el jugador cae (no salta): no dispara nada
    actualizarJefe(j, { x: 300, y: 390, onGround: false, vy: 120 }, DT, null);
    assert.equal(j.estado, 'sigue');
    // el jugador salta: el jefe salta al instante con n=1 y altura 90
    const ev = copiarSalto(j, 300);
    assert.ok(ev.some((e) => e.tipo === 'mayorSalta' && e.n === 1 && e.altura === CFG_SALTARIN.ALTURAS[0]));
    assert.equal(j.estado, 'salta');
    assert.ok(Math.abs(j.vy + Math.sqrt(2 * CFG_SALTARIN.GRAVEDAD * 90)) < 1e-6);
});

test('T3-03/T3-11: las alturas crecen con n (90,140,190,240,300); con n=3 no llega al techo y con n=5 sí', () => {
    const j = crearJefe('saltarin', ARENA_SALTARIN);
    j.x = 330; // hueco liso seguro (290..370) para medir alturas sin pincharse
    const pj = pjSalt(500);
    const esperadas = [90, 140, 190, 240];
    for (let n = 1; n <= 4; n++) {
        const ev = copiarSalto(j, 500);
        const e = ev.find((x) => x.tipo === 'mayorSalta');
        assert.ok(e, 'salto ' + n);
        assert.equal(e.n, n);
        assert.equal(e.altura, esperadas[n - 1]);
        let minY = j.y;
        let ev2 = [];
        let k = 0;
        while (j.estado !== 'sigue' && k < 400) {
            actualizarJefe(j, pj, DT, null);
            minY = Math.min(minY, j.y);
            ev2.push(...j.eventos);
            k++;
        }
        const altura = 390 - minY;
        assert.ok(Math.abs(altura - esperadas[n - 1]) < 6, 'salto n=' + n + ' sube ~' + esperadas[n - 1] + ' px (subió ' + altura.toFixed(1) + ')');
        assert.equal(ev2.some((x) => x.tipo === 'mayorPinchado' || x.tipo === 'mayorBonk'), false, 'n=' + n + ' no llega al techo');
        assert.ok(minY - CFG_SALTARIN.ALTO_CABEZA > ARENA_SALTARIN.techoY, 'la coronilla no toca el techo con n=' + n);
        assert.equal(j.n, n, 'el contador se conserva entre saltos');
    }
    // 5.º salto: n=5 (300 px) llega al techo; en hueco liso solo hace bonk
    const ev5 = copiarSalto(j, 500);
    const e5 = ev5.find((x) => x.tipo === 'mayorSalta');
    assert.equal(e5.n, 5);
    assert.equal(e5.altura, 300);
    const evBonk = hastaEstado(j, ['sigue'], 500, 500);
    assert.equal(evBonk.some((x) => x.tipo === 'mayorBonk'), true, 'en hueco liso: bonk');
    assert.equal(evBonk.some((x) => x.tipo === 'mayorPinchado'), false);
    assert.equal(j.pinchazos, 0, 'el bonk no suma pinchazo');
    assert.equal(j.n, 5, 'n no baja con el bonk');
    // 6.º salto: el contador está al máximo (5) y sigue en 5
    const ev6 = copiarSalto(j, 500);
    assert.equal(ev6.find((x) => x.tipo === 'mayorSalta').n, 5);
    hastaEstado(j, ['sigue'], 500, 500);
    // con n=5 bajo pinchos: se pincha al tocar el techo
    const j2 = crearJefe('saltarin', ARENA_SALTARIN);
    j2.x = 200; j2.n = 4;
    copiarSalto(j2, 500);
    const evP = hastaEstado(j2, ['pinchado'], 400, 500);
    assert.ok(evP.some((e) => e.tipo === 'mayorPinchado' && e.golpes === 1 && Math.abs(e.x - 200) < 2));
    assert.equal(j2.y, ARENA_SALTARIN.techoY + CFG_SALTARIN.ALTO_CABEZA, 'clavado en el techo');
    assert.equal(j2.pinchazos, 1);
    assert.equal(j2.vida, 2);
    assert.equal(j2.estado, 'pinchado');
});

test('T3-04: el pinchazo reinicia n; a los 1.2 s se suelta, cae y sigue; 3 pinchazos lo derrotan', () => {
    const j = crearJefe('saltarin', ARENA_SALTARIN);
    const pj = pjSalt(500);
    for (let golpe = 1; golpe <= 3; golpe++) {
        j.x = 200; j.y = 390; j.vy = 0; j.estado = 'sigue'; j.estadoT = 0; j.n = 4; j.prevSuelo = true;
        copiarSalto(j, 500);
        let ev = hastaEstado(j, ['pinchado'], 300, 500);
        assert.equal(j.estado, 'pinchado');
        assert.equal(j.pinchazos, golpe);
        assert.equal(j.vida, 3 - golpe);
        // colgado: inofensivo
        assert.equal(tocaJefe(j, { x: 200, y: 390 }), false, 'pinchado no daña');
        // se queda colgado 0.6 s y luego cae; a los 1.2 s sale del estado
        const evFin = [];
        let k = 0;
        const objetivo = golpe < 3 ? ['sigue'] : ['derrota'];
        while (!objetivo.includes(j.estado) && k < 200) {
            actualizarJefe(j, pj, DT, null);
            evFin.push(...j.eventos);
            k++;
        }
        assert.equal(j.estado, golpe < 3 ? 'sigue' : 'derrota');
        assert.equal(j.y, 390, 'vuelve al suelo');
        assert.equal(j.n, 0, 'el contador se reinicia tras cada pinchazo');
        if (golpe < 3) assert.ok(evFin.some((e) => e.tipo === 'mayorAturdido'));
        else assert.ok(evFin.some((e) => e.tipo === 'mayorDerrota'));
    }
    assert.equal(j.vida, 0);
    assert.equal(j.victoria, false, 'aún no es victoria hasta terminar la animación de derrota');
    for (let k = 0; k < Math.round(CFG_SALTARIN.DERROTA / DT) + 2; k++) actualizarJefe(j, pj, DT, null);
    assert.equal(j.estado, 'derrota');
    assert.equal(j.victoria, true);
    assert.equal(tocaJefe(j, { x: j.x, y: 390 }), false, 'derrotado no daña');
});

test('T3-05: el cuerpo del Saltarín Mayor daña al tocarlo (salvo pinchado/derrota) y se puede saltar por encima', () => {
    const j = crearJefe('saltarin', ARENA_SALTARIN);
    j.x = 300; j.y = 390; j.estado = 'sigue';
    assert.equal(tocaJefe(j, { x: 320, y: 390 }), true, 'a 20 px del centro daña');
    assert.equal(tocaJefe(j, { x: 300 + CFG_SALTARIN.CONTACTO_X, y: 390 }), true, 'justo en el borde');
    assert.equal(tocaJefe(j, { x: 331, y: 390 }), false, 'a 31 px ya no toca');
    assert.equal(tocaJefe(j, { x: 300, y: 328 }), true, 'a la altura de la coronilla toca');
    assert.equal(tocaJefe(j, { x: 300, y: 325 }), false, 'saltando muy alto por encima lo libra');
    j.y = 200; // en lo alto del salto: el jugador en el suelo está a salvo
    assert.equal(tocaJefe(j, { x: 300, y: 390 }), false);
    j.y = 388; // cayendo encima del jugador: daña
    assert.equal(tocaJefe(j, { x: 300, y: 390 }), true);
    j.estado = 'pinchado';
    assert.equal(tocaJefe(j, { x: 300, y: 390 }), false);
    j.estado = 'derrota';
    assert.equal(tocaJefe(j, { x: 300, y: 390 }), false);
});

test('T1-11: el salto del slime (65 px) supera el alto del hitbox (42 px) en el punto justo', () => {
    const solido = solidAtArena(ARENA_LANCERO);
    const p = createPlayer(400, 390);
    let minY = p.y;
    for (let k = 0; k < 30; k++) {
        step(p, { jump: true }, solido);
        minY = Math.min(minY, p.y);
    }
    const saltoMax = 390 - minY;
    assert.ok(saltoMax > 60 && saltoMax < 70, 'salto máximo ~65 px: ' + saltoMax.toFixed(1));
    assert.ok(saltoMax > CFG_LANCERO.HIT_H, 'el salto supera los 42 px del hitbox');

    // cruzando por encima del rey: mientras los pies estén a <= 348 no hay contacto; al bajar, sí.
    const j = crearJefe('lancero', ARENA_LANCERO);
    j.x = 400; j.y = 390; j.estado = 'embestida';
    const p2 = createPlayer(400, 390);
    let seguros = 0, tocados = 0;
    for (let k = 0; k < 24; k++) {
        step(p2, { jump: true, right: true }, solido);
        const toca = tocaJefe(j, p2);
        if (p2.y <= j.y - CFG_LANCERO.HIT_H) {
            assert.equal(toca, false, 'por encima del hitbox no toca (y=' + p2.y.toFixed(1) + ')');
            seguros++;
        } else if (Math.abs(p2.x - j.x) <= CFG_LANCERO.HIT_W / 2) {
            assert.equal(toca, true, 'a la altura del cuerpo sí toca (y=' + p2.y.toFixed(1) + ')');
            tocados++;
        }
    }
    assert.ok(seguros >= 8, 'cuadros seguros por encima del hitbox: ' + seguros);
    assert.ok(tocados >= 1, 'cuadros de contacto al despegar: ' + tocados);
});

// ---------------------------------------------------------------------------
// Jefe 4 - El Guardián del Ácido (T4-01..T4-12)
// ---------------------------------------------------------------------------
const DT4 = 1 / 30;
const avanzarGuardian = (j, player, seg) => {
    const ev = [];
    const n = Math.round(seg / DT4);
    for (let k = 0; k < n; k++) {
        actualizarJefe(j, player, DT4, null);
        ev.push(...j.eventos);
    }
    return ev;
};
// Jugador genérico cayendo (para activar válvulas) o quieto (sin activarlas)
const cayendoEn = (x, y = null) => ({ x, y: y == null ? null : y, vy: 150, onGround: false });
const quietoEn = (x, y) => ({ x, y, vy: 0, onGround: true });

test('T4-01/T4-12: la arena del Guardián es vertical (12 repisas, sin suelo continuo) con 3 válvulas alcanzables con la física del jugador', () => {
    assert.equal(ARENA_GUARDIAN.ancho, 800);
    assert.equal(ARENA_GUARDIAN.alto, 450);
    assert.equal(ARENA_GUARDIAN.suelo, null, 'sin suelo continuo');
    assert.equal(ARENA_GUARDIAN.plataformas.length, 12);
    assert.deepEqual(ARENA_GUARDIAN.valvulas, [{ x: 100, y: 210 }, { x: 740, y: 240 }, { x: 290, y: 108 }]);
    const sol = solidAtArena(ARENA_GUARDIAN);
    // cada válvula está sobre el centro de su repisa (P4, P7, P10)
    const [v1, v2, v3] = ARENA_GUARDIAN.valvulas;
    for (const v of [v1, v2, v3]) assert.equal(sol(v.x, v.y + 4), true, 'válvula sobre repisa en x=' + v.x);
    // con el ácido en su tope (20) todas las repisas quedan muy por encima
    for (const pl of ARENA_GUARDIAN.plataformas) assert.ok(pl.y >= CFG_GUARDIAN.ACIDO_TOPE + 60, 'repisa con margen sobre el ácido máximo: y=' + pl.y);
    // alcanzabilidad real: aristas de salto entre repisas con el controlador
    const P = ARENA_GUARDIAN.plataformas;
    const salta = (a, b) => {
        const [fx, fy, fw] = [a.x, a.y, a.w], [tx, ty, tw] = [b.x, b.y, b.w];
        const dir = tx > fx ? 1 : -1;
        for (let lead = 2; lead <= 34; lead += 4) {
            const edge = dir > 0 ? fx + fw : fx;
            const startX = dir > 0 ? Math.max(fx + 4, edge - 70) : Math.min(fx + fw - 4, edge + 70);
            if (dir > 0 ? startX >= edge : startX <= edge) continue;
            const p = createPlayer(startX, fy);
            let salto = false;
            for (let f = 0; f < 180; f++) {
                const jump = p.onGround ? (dir > 0 ? p.x >= edge - lead : p.x <= edge + lead) : true;
                step(p, { right: dir > 0, left: dir < 0, jump }, sol);
                if (p.vy < -100) salto = true;
                if (salto && p.onGround) break;
            }
            if (salto && p.onGround && p.x >= tx - 2 && p.x <= tx + tw + 2 && Math.abs(p.y - ty) < 8) return true;
        }
        return false;
    };
    const adj = P.map(() => []);
    for (let a = 0; a < P.length; a++) for (let b = 0; b < P.length; b++) if (a !== b && salta(P[a], P[b])) adj[a].push(b);
    const visto = new Set([0]), cola = [0];
    while (cola.length) { const c = cola.shift(); for (const n of adj[c]) if (!visto.has(n)) { visto.add(n); cola.push(n); } }
    const idxDe = (x, y) => P.findIndex((pl) => pl.x <= x && x <= pl.x + pl.w && pl.y === y);
    for (const v of [v1, v2, v3]) assert.ok(visto.has(idxDe(v.x, v.y)), 'válvula en x=' + v.x + ' alcanzable desde el inicio');
    assert.equal(visto.size, P.length, 'todas las repisas son alcanzables');
    // ruta concreta: inicio -> P1 -> P2 -> P3 -> P4 (v1)
    assert.ok(salta(P[0], P[1]) && salta(P[1], P[2]) && salta(P[2], P[3]) && salta(P[3], P[4]));
});

test('T4-02/T4-03: el ácido empieza en 420, sube a 9 px/s, tiene tope en 20 y daña con los pies bajo acidY - 4', () => {
    const j = crearJefe('guardian', ARENA_GUARDIAN);
    assert.equal(j.tipo, 'guardian');
    assert.equal(j.arena.id, 'guardian');
    assert.equal(j.acidY, 420);
    assert.equal(j.fase, 1);
    assert.equal(j.estado, 'amenaza');
    assert.equal(j.vida, 3);
    assert.equal(j.valvulas.length, 3);
    assert.equal(j.valvulas.every((v) => v.estado === 'cerrada'), true);
    // el Guardián no hace daño por contacto: solo el ácido
    assert.equal(tocaJefe(j, { x: 400, y: 390 }), false);
    avanzarGuardian(j, null, 1);
    assert.ok(Math.abs(j.acidY - 411) < 0.35, 'a 1 s el ácido está en ~411: ' + j.acidY.toFixed(2));
    avanzarGuardian(j, null, 2);
    assert.ok(Math.abs(j.acidY - 393) < 0.5, 'a 3 s: ~393: ' + j.acidY.toFixed(2));
    // tocaAcido: pies por debajo de acidY - 4
    const yA = j.acidY;
    assert.equal(tocaAcido(j, { x: 400, y: yA - 4 }), false, 'justo en el margen no toca');
    assert.equal(tocaAcido(j, { x: 400, y: yA - 3.9 }), true, 'por debajo de acidY - 4 sí toca');
    assert.equal(tocaAcido(j, { x: 400, y: yA + 20 }), true);
    // sube hasta el tope 20 y no pasa de ahí
    avanzarGuardian(j, null, 48);
    assert.equal(j.acidY, CFG_GUARDIAN.ACIDO_TOPE, 'tope máximo y=20');
    avanzarGuardian(j, null, 5);
    assert.equal(j.acidY, 20, 'no baja del tope');
    assert.equal(tocaAcido(j, { x: 400, y: 18 }), true);
    assert.equal(tocaAcido(j, { x: 400, y: 15 }), false, 'y=15 queda por encima del ácido en su tope (20-4=16)');
});

test('T4-04/T4-05/T4-11: una válvula solo se activa cayendo desde arriba; cada una baja el ácido 75 px en 0,8 s y debilita al Guardián', () => {
    const j = crearJefe('guardian', ARENA_GUARDIAN);
    const [v1, v2, v3] = j.valvulas;
    // andar/pisar la válvula (vy = 0) no la activa
    actualizarJefe(j, quietoEn(v1.x, v1.y), DT4, null);
    assert.equal(v1.estado, 'cerrada', 'pisarla caminando no cuenta');
    assert.equal(j.prensadas, 0);
    // saltar hacia arriba (vy < 0) no la activa
    actualizarJefe(j, { x: v1.x, y: v1.y, vy: -180, onGround: false }, DT4, null);
    assert.equal(v1.estado, 'cerrada', 'subir no cuenta');
    // caer fuera de su horizontal no la activa
    actualizarJefe(j, { x: v1.x + 30, y: v1.y, vy: 160, onGround: false }, DT4, null);
    assert.equal(v1.estado, 'cerrada', 'fuera de la válvula no cuenta');
    // sube un poco de ácido para que la bajada de 75 px no toque el tope inferior (470)
    avanzarGuardian(j, null, 11);
    assert.ok(j.acidY < 340, 'ácido ya ha subido algo: ' + j.acidY.toFixed(1));
    // caer encima (vy > 0, dentro del borde) sí la activa
    const y0 = j.acidY;
    actualizarJefe(j, { x: v1.x, y: v1.y - 2, vy: 160, onGround: false }, DT4, null);
    assert.equal(v1.estado, 'prensa');
    assert.equal(j.prensadas, 1);
    assert.equal(j.fase, 2);
    assert.equal(j.estado, 'debilitado_1');
    assert.equal(j.vida, 2);
    assert.ok(j.eventos.some((e) => e.tipo === 'valvulaPrensa' && e.paso === 1 && e.x === v1.x), 'evento de válvula prensada');
    // la válvula ya usada no se puede volver a activar
    actualizarJefe(j, { x: v1.x, y: v1.y - 2, vy: 160, onGround: false }, DT4, null);
    assert.equal(j.prensadas, 1, 'una válvula usada no repite');
    // el ácido baja 75 px suavemente en 0,8 s
    assert.ok(Math.abs(j.acidTarget - (y0 + 75)) < 1e-6, 'objetivo = acidY + 75');
    let llegoAntes = false;
    for (let k = 0; k < Math.round(0.8 / DT4) - 2; k++) { actualizarJefe(j, null, DT4, null); if (Math.abs(j.acidY - j.acidTarget) < 0.05) llegoAntes = true; }
    assert.equal(llegoAntes, false, 'aún no ha llegado a los 0,7 s');
    for (let k = 0; k < 4; k++) actualizarJefe(j, null, DT4, null);
    assert.ok(Math.abs(j.acidY - (y0 + 75)) < 1.6, 'a los 0,8 s ha bajado 75 px (y luego retoma la subida): ' + j.acidY.toFixed(2) + ' vs ' + (y0 + 75).toFixed(2));
    assert.equal(j.acidTarget, null, 'termina la bajada');
    // deja que el ácido vuelva a subir para que la 2.ª bajada tampoco toque el tope
    avanzarGuardian(j, null, 10);
    assert.ok(j.acidY < 360, 'el ácido ha vuelto a subir: ' + j.acidY.toFixed(1));
    // 2.ª válvula: baja otros 75 px y pasa a debilitado_2
    const y1 = j.acidY;
    actualizarJefe(j, { x: v2.x, y: v2.y - 2, vy: 160, onGround: false }, DT4, null);
    assert.equal(v2.estado, 'prensa');
    assert.equal(j.fase, 3);
    assert.equal(j.estado, 'debilitado_2');
    assert.equal(j.vida, 1);
    assert.ok(Math.abs(j.acidTarget - (y1 + 75)) < 1e-6);
    avanzarGuardian(j, null, 0.85);
    assert.ok(Math.abs(j.acidY - (y1 + 75)) < 1.6, '2.ª válvula: otros 75 px abajo: ' + j.acidY.toFixed(2) + ' vs ' + (y1 + 75).toFixed(2));
    // 3.ª válvula: derrota, drena hasta 470 en 1,8 s y vence al final
    actualizarJefe(j, { x: v3.x, y: v3.y - 2, vy: 160, onGround: false }, DT4, null);
    assert.equal(v3.estado, 'prensa');
    assert.equal(j.prensadas, 3);
    assert.equal(j.vida, 0);
    assert.equal(j.fase, 4);
    assert.equal(j.estado, 'derrota');
    assert.equal(j.victoria, false, 'aún no ha terminado de drenar');
    assert.equal(j.eventos.some((e) => e.tipo === 'guardianDerrota'), false);
    const evFin = avanzarGuardian(j, null, 1.7);
    assert.equal(j.victoria, false, 'a los 1,7 s sigue drenando');
    assert.ok(j.acidY > 430 && j.acidY <= 470);
    assert.equal(evFin.some((e) => e.tipo === 'guardianDerrota'), false);
    const evFin2 = avanzarGuardian(j, null, 0.2);
    assert.equal(j.acidY, CFG_GUARDIAN.DRENAJE_Y, 'ácido drenado del todo (470)');
    assert.equal(j.victoria, true, 'victoria al completar el drenaje');
    assert.ok(evFin2.some((e) => e.tipo === 'guardianDerrota'), 'evento de derrota del Guardián');
    // con el ácido drenado ya no daña
    for (let y = 100; y <= 450; y += 25) assert.equal(tocaAcido(j, { x: 400, y }), false, 'charquito inofensivo en y=' + y);
    // las válvulas prensadas corren su animación
    assert.ok(j.valvulas.every((v) => v.estado === 'prensa' && v.t > 0));
    // tras la victoria no pasa nada más (no se reactiva ni vuelve a subir)
    actualizarJefe(j, { x: v1.x, y: v1.y, vy: 160, onGround: false }, DT4, null);
    assert.equal(j.victoria, true);
    assert.equal(j.prensadas, 3);
});

test('T4-05: el orden de las válvulas no importa (3 caídas encima siempre vencen al Guardián) y en el estado debilitado el ácido vuelve a subir tras la bajada', () => {
    const j = crearJefe('guardian', ARENA_GUARDIAN);
    // pulsar en orden 3, 1, 2
    for (const k of [2, 0, 1]) {
        const v = j.valvulas[k];
        actualizarJefe(j, { x: v.x, y: v.y - 2, vy: 160, onGround: false }, DT4, null);
    }
    assert.equal(j.prensadas, 3);
    assert.equal(j.estado, 'derrota');
    avanzarGuardian(j, null, 2.0);
    assert.equal(j.victoria, true);
    // tras la primera bajada, el ácido retoma su subida de 9 px/s en debilitado_1
    const j2 = crearJefe('guardian', ARENA_GUARDIAN);
    const v = j2.valvulas[0];
    actualizarJefe(j2, { x: v.x, y: v.y - 2, vy: 160, onGround: false }, DT4, null);
    avanzarGuardian(j2, null, 1.0); // completa la bajada
    const trasBajar = j2.acidY;
    avanzarGuardian(j2, null, 1.0);
    assert.ok(Math.abs(j2.acidY - (trasBajar - 9)) < 0.4, 'vuelve a subir 9 px/s: ' + (trasBajar - j2.acidY).toFixed(2));
    assert.equal(j2.estado, 'debilitado_1');
    assert.equal(infoJefe(j2).estado, 'debilitado_1');
});

// ======================= Jefe 5 · El Capitán Cerbatana (spec v1.0) =======================
const DT5 = 1 / 30;
const PISO = (extra = {}) => ({ x: 260, y: 390, squashed: false, vy: 0, ...extra });

function crearCap(fase = 1, op = {}) {
    const j = crearJefe('capitan', ARENA_CAPITAN);
    j.fase = fase;
    const p = op.player || PISO();
    if (op.intro !== false) {
        actualizarJefe(j, p, DT5, null, { saltarIntro: true });
        j.eventos = [];
    }
    return j;
}

function grabarCap(j, p, seg, dt = DT5, op) {
    const ev = [];
    const n = Math.round(seg / dt);
    for (let i = 0; i < n; i++) {
        actualizarJefe(j, p, dt, null, op);
        for (const e of j.eventos) ev.push({ ...e, t: (i + 1) * dt });
    }
    return ev;
}

function escalonesClavados(j) {
    j.escalones = CFG_CAPITAN.ESCALONES.map((g, idx) => ({
        idx, x: g.x, y: g.y, w: g.w, h: g.h, cx: g.x + g.w / 2, cy: g.y + g.h / 2,
        estado: 'clavado', t: 0, vida: CFG_CAPITAN.ESCALON_VIDA, aviso: false,
        x0: CFG_CAPITAN.BOCA_X, y0: 150
    }));
}

test('T5-01: arena v1.0 exacta, sin plataformas flotantes, pared derecha ni SALIDA; cebo no sólido', () => {
    assert.equal(ARENA_CAPITAN.ancho, 800);
    assert.equal(ARENA_CAPITAN.alto, 450);
    assert.deepEqual(ARENA_CAPITAN.suelo, { x: 0, y: 390, w: 800, h: 60 });
    assert.deepEqual(ARENA_CAPITAN.spawn, { x: 330, y: 390 });
    assert.deepEqual(ARENA_CAPITAN.paredMadera, { x: 90, y: 175, w: 80, h: 215 });
    assert.deepEqual(ARENA_CAPITAN.plataformaPalanca, { x: 170, y: 175, w: 130, h: 18 });
    assert.deepEqual(ARENA_CAPITAN.palanca, { x: 258, y: 160 });
    assert.deepEqual(ARENA_CAPITAN.zonaCebo, { x0: 225, x1: 305 });
    assert.deepEqual(ARENA_CAPITAN.caja, { x: 365, y: 350, w: 40, h: 40 });
    assert.deepEqual(ARENA_CAPITAN.plataformaCapitan, { x: 650, y: 190, w: 150, h: 18 });
    assert.deepEqual(ARENA_CAPITAN.cuerpoCapitan, { x: 665, y: 95, w: 115, h: 95 });
    assert.deepEqual(ARENA_CAPITAN.jaula, { x: 650, y: 15, w: 140, h: 70 });
    assert.equal(ARENA_CAPITAN.plataformas.length, 0, 'sin plataformas flotantes en y=282/228');
    assert.equal('salida' in ARENA_CAPITAN, false, 'sin zona dorada SALIDA');
    assert.equal(ARENA_CAPITAN.salida, undefined);
    // sólidos base: suelo, pared, plataforma de palanca (one-way aparte) y plataforma del Capitán
    const base = solidAtArena(ARENA_CAPITAN);
    assert.equal(base(330, 391), true, 'suelo');
    assert.equal(base(100, 250), true, 'pared de madera');
    assert.equal(base(250, 180), true, 'plataforma de la palanca');
    assert.equal(base(700, 200), true, 'plataforma del Capitán');
    assert.equal(base(700, 160), false, 'aire sobre la plataforma del Capitán');
    assert.equal(base(450, 200), false, 'sin repisas flotantes');
    const j = crearCap(1);
    // la zona de cebo no es sólida
    assert.equal(solidoJugadorCapitan(j, 260, 389, false, 390), false, 'cebo no sólido');
    assert.equal(dentroCeboCapitan(ARENA_CAPITAN, { x: 225, y: 390 }), true);
    assert.equal(dentroCeboCapitan(ARENA_CAPITAN, { x: 305, y: 390 }), true);
    assert.equal(dentroCeboCapitan(ARENA_CAPITAN, { x: 224.9, y: 390 }), false);
    assert.equal(dentroCeboCapitan(ARENA_CAPITAN, { x: 305.1, y: 390 }), false);
    assert.equal(dentroCeboCapitan(ARENA_CAPITAN, { x: 260, y: 220 }), false);
    // caja sólida solo mientras está viva
    assert.equal(solidAtCaja(j, 385, 360), true);
    assert.equal(solidAtCaja(j, 385, 340), false);
    j.cajaViva = false;
    assert.equal(solidAtCaja(j, 385, 360), false);
    assert.equal(solidoJugadorCapitan(j, 385, 360, false, 350), false, 'sin caja al romperse');
    // crearJefe por defecto
    const j0 = crearJefe('capitan');
    assert.equal(j0.arena.id, 'capitan');
    assert.deepEqual([j0.x, j0.y], [722, 190]);
    assert.equal(j0.estado, 'intro');
    assert.equal(j0.fase, 1);
    assert.equal(j0.avances, 0);
    assert.equal(j0.jaulaEstado, 'colgando');
    assert.equal(j0.vida, 3);
});

test('T5-01/T5-08: solo el cuerpo del Capitán (665..780, 95..190) daña; su plataforma no', () => {
    const j = crearCap(1);
    assert.equal(j.estado, 'aimedTele');
    assert.equal(tocaJefe(j, { x: 722, y: 190, squashed: false }), true, 'de pie en la plataforma dentro del cuerpo');
    assert.equal(tocaJefe(j, { x: 700, y: 191, squashed: false }), true, 'un pie más abajo sigue tocando el cuerpo');
    assert.equal(tocaJefe(j, { x: 722, y: 300, squashed: false }), false, 'debajo de la plataforma no daña');
    assert.equal(tocaJefe(j, { x: 650, y: 190, squashed: false }), false, 'borde izquierdo de la plataforma sin cuerpo');
    assert.equal(tocaJefe(j, { x: 798, y: 190, squashed: false }), false, 'borde derecho de la plataforma sin cuerpo');
    assert.equal(tocaJefe(j, { x: 660, y: 190, squashed: false }), true, 'a 5 px del cuerpo el hitbox del slime lo toca');
    assert.equal(tocaJefe(j, { x: 790, y: 190, squashed: false }), true, 'a 10 px del cuerpo el hitbox del slime lo toca');
    assert.equal(tocaJefe(j, { x: 665, y: 190, squashed: false }), true, 'borde izquierdo del cuerpo con hitbox del slime');
    assert.equal(tocaJefe(j, { x: 780, y: 190, squashed: false }), true, 'borde derecho del cuerpo');
    j.estado = 'intro';
    assert.equal(tocaJefe(j, { x: 722, y: 190, squashed: false }), false, 'intro no daña');
    j.estado = 'derrota';
    assert.equal(tocaJefe(j, { x: 722, y: 190, squashed: false }), false, 'derrota no daña');
    j.estado = 'atrapado';
    assert.equal(tocaJefe(j, { x: 722, y: 190, squashed: false }), true, 'atrapado conserva cuerpo');
});

test('T5-02: intro de 2,0 s sin ataques ni daño; el jugador tiene control antes de la primera telegrafía', () => {
    const p = { x: 330, y: 390, squashed: false, vy: 0 };
    const j = crearJefe('capitan', ARENA_CAPITAN);
    assert.equal(j.estado, 'intro');
    assert.equal(CFG_CAPITAN.INTRO, 2.0);
    const ev1 = grabarCap(j, p, 1.95);
    assert.equal(j.estado, 'intro');
    assert.equal(j.dardos.length, 0);
    assert.equal(j.escalones.length, 0);
    assert.equal(ev1.some((e) => e.tipo === 'dardoSale' || e.tipo === 'capitanRafaga'), false, 'sin ataques en la intro');
    assert.equal(tocaJefe(j, { x: 722, y: 190, squashed: false }), false, 'sin daño en la intro');
    // el control no está bloqueado: la lógica pura no toca al jugador y no hay congelación de entrada
    assert.deepEqual([p.x, p.y], [330, 390]);
    const ev2 = grabarCap(j, p, 0.1);
    assert.equal(j.estado, 'aimedTele', 'tras 2,0 s empieza la telegrafía aimed');
    assert.ok(ev2.some((e) => e.tipo === 'telegrafiaAimed' && e.y === 390 - CFG_CAPITAN.LANE_AIMED));
    assert.equal(j.cicloT <= 0.1, true);
    assert.equal(j.dardos.length, 0, 'la telegrafía aún no dispara');
    // opción de saltar la intro
    const j2 = crearJefe('capitan', ARENA_CAPITAN);
    actualizarJefe(j2, p, DT5, null, { saltarIntro: true });
    assert.equal(j2.estado, 'aimedTele');
    assert.ok(j2.eventos.some((e) => e.tipo === 'telegrafiaAimed'));
});

test('T5-03: configuración exacta de las 3 fases', () => {
    const filas = CFG_CAPITAN.FASES.map((f) => [
        f.velocidad, f.intervalo, f.sinAire, f.pausaDoble, f.intervaloEscalon,
        f.nAimed, f.reaim, f.dobleAltos, f.dobleBajos, f.ordenDoble, f.especial, f.astillasCada
    ]);
    assert.deepEqual(filas, [
        [330, 0.20, 4.2, 0.50, 0.40, 5, false, 4, 4, 'altosPrimero', 'rafagaCorta', 2],
        [360, 0.19, 4.0, 0.55, 0.36, 5, false, 4, 4, 'bajosPrimero', 'barril', 1],
        [390, 0.18, 3.6, 0.45, 0.32, 3, true, 5, 5, 'altosPrimero', 'barrilRafaga', 1]
    ]);
    assert.equal(CFG_CAPITAN.TELEGRAFIA, 0.6);
    assert.equal(CFG_CAPITAN.REAIM_TELEGRAFIA, 0.35);
    assert.equal(CFG_CAPITAN.T_DOBLE_TELE, 2.3);
    assert.equal(CFG_CAPITAN.T_ESPECIAL, 5.4);
    assert.equal(CFG_CAPITAN.T_CEBO_TELE, 7.4);
    assert.equal(CFG_CAPITAN.LANE_AIMED, 26);
    assert.equal(CFG_CAPITAN.LANE_ALTO, 28);
    assert.equal(CFG_CAPITAN.LANE_BAJO, 5);
    assert.deepEqual(CFG_CAPITAN.ESCALONES, [
        { x: 170, y: 341, w: 52, h: 10 },
        { x: 170, y: 297, w: 44, h: 10 },
        { x: 170, y: 253, w: 52, h: 10 },
        { x: 170, y: 209, w: 44, h: 10 }
    ]);
    assert.equal(CFG_CAPITAN.ESCALON_VIDA, 7.0);
    assert.equal(CFG_CAPITAN.ESCALON_AVISO, 1.5);
    assert.equal(CFG_CAPITAN.ESCALON_TEMBLOR, 0.5);
    assert.equal(CFG_CAPITAN.ASTILLA_AVISO, 0.45);
    assert.equal(CFG_CAPITAN.ASTILLA_CAIDA, 520);
    assert.equal(CFG_CAPITAN.ASTILLA_ANCHO, 10);
    assert.equal(CFG_CAPITAN.ASTILLA_ALTO, 18);
    assert.equal(CFG_CAPITAN.BARRIL_VEL, 190);
    assert.equal(CFG_CAPITAN.BARRIL_RADIO, 18);
    assert.equal(CFG_CAPITAN.BARRIL_AVISO, 0.6);
    assert.deepEqual(CFG_CAPITAN.HITBOX, { normalAncho: 28, normalAlto: 30, agachadoAncho: 36, agachadoAlto: 16 });
    assert.equal(CFG_CAPITAN.DUR_PALA, 0.35);
    assert.equal(CFG_CAPITAN.DUR_JAULA_CAE, 0.4);
    assert.equal(CFG_CAPITAN.DUR_ATRAPADO, 1.6);
    assert.equal(CFG_CAPITAN.DUR_REPONE, 1.0);
    assert.equal(CFG_CAPITAN.DUR_RECUPERA, 0.6);
    assert.equal(CFG_CAPITAN.DERROTA, 2.0);
    assert.equal(CFG_CAPITAN.CEBO_FUERA_MAX, 0.35);
});

test('T5-03: aimed fija el carril a pies−26 sobre la superficie; ráfaga y reapuntado por fase', () => {
    const superficies = (() => {
        const j = crearCap(1);
        assert.equal(superficieBajoCapitan(j, { x: 330, y: 390 }), 390, 'suelo');
        assert.equal(superficieBajoCapitan(j, { x: 250, y: 175 }), 175, 'plataforma de palanca');
        assert.equal(superficieBajoCapitan(j, { x: 700, y: 190 }), 190, 'plataforma del Capitán');
        j.cajaViva = true;
        assert.equal(superficieBajoCapitan(j, { x: 385, y: 350 }), 350, 'caja viva');
        j.cajaViva = false;
        assert.equal(superficieBajoCapitan(j, { x: 385, y: 350 }), 390, 'caja rota');
        j.escalones = [{ estado: 'clavado', x: 170, y: 209, w: 44, h: 10 }];
        assert.equal(superficieBajoCapitan(j, { x: 190, y: 209 }), 209, 'dardos escalón clavados');
    })();
    void superficies;

    for (const fase of [1, 2, 3]) {
        const F = CFG_CAPITAN.FASES[fase - 1];
        const p = { x: 330, y: 390, squashed: false, vy: 0 };
        const j = crearCap(fase, { player: p });
        assert.equal(j.estado, 'aimedTele');
        assert.equal(j.lane, 390 - 26, 'carril fijado a pies−26 en el suelo');
        // moverse durante la telegrafía no cambia el carril
        p.x = 298; p.y = 175;
        const ev = [];
        const dardos = [];
        const vistos = new Set();
        let reaim = null;
        let ticks = 0;
        while (j.estado !== 'wait' && ticks < 90) {
            actualizarJefe(j, p, DT5, null);
            for (const e of j.eventos) ev.push({ ...e, t: (ticks + 1) * DT5 });
            for (const d of j.dardos) if (!vistos.has(d)) { vistos.add(d); dardos.push(d); }
            const r = j.eventos.find((e) => e.tipo === 'telegrafiaReaim');
            if (r) reaim = r;
            ticks++;
            if (j.estado === 'aimedBurst') assert.equal(j.lane === 364 || fase === 3, true, 'carril fijo durante la ráfaga F' + fase);
        }
        assert.equal(j.estado, 'wait', 'termina la ráfaga aimed F' + fase);
        const esperados = F.reaim ? F.nAimed * 2 : F.nAimed;
        assert.equal(dardos.length, esperados, 'dardos aimed F' + fase);
        assert.ok(dardos.every((d) => d.tipo === 'normal' && d.vx === -F.velocidad), 'velocidad F' + fase);
        for (const d of dardos.slice(0, F.nAimed)) assert.equal(d.y, 364, 'primeros dardos al carril fijado');
        assert.ok(ev.some((e) => e.tipo === 'telegrafiaAimed') === false, 'la telegrafía inicial ya se emitió al saltar la intro');
        if (!F.reaim) {
            assert.equal(reaim, null, 'F' + fase + ' no reapunta');
            assert.equal(dardos.length, F.nAimed);
        } else {
            assert.ok(reaim, 'F3 reapunta');
            assert.equal(reaim.y, 175 - 26, 'reapunta a pies−26 sobre la superficie actual');
            for (const d of dardos.slice(F.nAimed)) assert.equal(d.y, 149, 'segunda tanda F3 al nuevo carril');
            // los 3 primeros salen antes del reapuntado, los 3 siguientes después
            const ventaReaim = ev.findIndex((e) => e.tipo === 'telegrafiaReaim');
            const ventas = ev.filter((e) => e.tipo === 'dardoSale' && e.subtipo === 'normal');
            const tReaim = ev[ventaReaim].t;
            assert.equal(ventas.filter((e) => e.t < tReaim).length, 3);
            assert.equal(ventas.filter((e) => e.t > tReaim).length, 3);
            const tUltimoPrimero = ventas.filter((e) => e.t < tReaim).pop().t;
            const tPrimeroSegundo = ventas.filter((e) => e.t > tReaim).shift().t;
            assert.ok(Math.abs((tPrimeroSegundo - tUltimoPrimero) - 0.35) < 0.12, 'reapuntado de 0,35 s');
        }
    }
});

test('T5-15: hitbox del slime 28x30 de pie y 36x16 aplastado; el aimed normal se esquiva aplastándose', () => {
    const j = crearCap(1);
    const dardoEn = (x, y = 364) => ({ x, y, alive: true });
    const pie = { x: 300, y: 390, squashed: false };
    // vertical 28x30 de pie (y 360..390) contra dardo de 6 de alto en y=364 (361..367)
    j.dardos = [dardoEn(300)];
    assert.ok(dardoGolpea(j, pie), 'de pie el aimed da');
    assert.equal(dardoGolpea(j, { ...pie, squashed: true }), null, 'aplastado (16 alto: 374..390) pasa bajo el aimed');
    assert.equal(dardoGolpea(j, { x: 300, y: 350, squashed: false }), null, 'saltando 40 px libra el aimed');
    // ancho 28 (mitad 14) + dardo (mitad 10): solapa si |dx| < 24
    j.dardos = [dardoEn(323)];
    assert.ok(dardoGolpea(j, pie), 'dx=23 solapa');
    j.dardos = [dardoEn(324)];
    assert.equal(dardoGolpea(j, pie), null, 'dx=24 justo en el borde no solapa');
    // ancho 36 aplastado (mitad 18): solapa si |dx| < 28
    const ag = { ...pie, squashed: true };
    j.dardos = [dardoEn(327, 385)];
    assert.ok(dardoGolpea(j, ag), 'aplastado dx=27 solapa con dardo bajo');
    j.dardos = [dardoEn(328, 385)];
    assert.equal(dardoGolpea(j, ag), null, 'aplastado dx=28 justo en el borde no solapa');
    j.dardos = [dardoEn(300, 385)];
    assert.ok(dardoGolpea(j, ag), 'aplastado no libra el carril bajo');
    // alto 30 de pie: dardo a y=361..367 sí; a y=359 (356..362) también solapa por 2 px
    j.dardos = [dardoEn(300, 359)];
    assert.ok(dardoGolpea(j, pie), 'de pie el borde superior del hitbox llega a 360');
    j.dardos = [dardoEn(300, 354)];
    assert.equal(dardoGolpea(j, pie), null, 'por encima de la cabeza no toca');
    // invulnerabilidad no es lógica pura: se valida en la escena (el dardo se rompe sin dañar)
    // salto real del controlador: ápice 65 px (>=64)
    const sol = solidAtArena(ARENA_CAPITAN);
    const p = createPlayer(330, 390);
    let minY = p.y;
    for (let k = 0; k < 30; k++) { step(p, { jump: true }, sol); minY = Math.min(minY, p.y); }
    const apice = 390 - minY;
    assert.ok(apice >= 64 && apice < 70, 'ápice de salto real ~65 px: ' + apice.toFixed(2));
});

test('T5-04: ráfaga doble fijada al telegrafiar, en dos tandas con pausa, orden y conteo por fase', () => {
    for (const fase of [1, 2, 3]) {
        const F = CFG_CAPITAN.FASES[fase - 1];
        const p = PISO();
        const j = crearCap(fase, { player: p });
        let ticks = 0;
        let evTele = null, evDoble = null, evDoble2 = null;
        const ventas = [];
        while (j.cicloT < 5.35 && ticks < 260) {
            actualizarJefe(j, p, DT5, null);
            ticks++;
            const t = ticks * DT5;
            if (j.estado === 'special' && marcas.especialTele === undefined) marcas.especialTele = t;
            for (const e of j.eventos) {
                if (e.tipo === 'telegrafiaDoble') evTele = { ...e, t };
                if (e.tipo === 'capitanDoble') evDoble = { ...e, t };
                if (e.tipo === 'capitanDoble2') evDoble2 = { ...e, t };
                if (e.tipo === 'dardoSale' && (e.subtipo === 'alto' || e.subtipo === 'bajo')) ventas.push({ ...e, t });
            }
            if (j.estado === 'doubleTele') {
                // el carril queda fijado al telegrafiar aunque el slime se mueva
                const yA = j.laneAlto, yB = j.laneBajo;
                assert.equal(yA, 390 - 28);
                assert.equal(yB, 390 - 5);
                p.x = 300; p.y = 175;
                while (j.estado === 'doubleTele') {
                    actualizarJefe(j, p, DT5, null); ticks++;
                    for (const e of j.eventos) {
                        if (e.tipo === 'capitanDoble') evDoble = { ...e, t: ticks * DT5 };
                        if (e.tipo === 'capitanDoble2') evDoble2 = { ...e, t: ticks * DT5 };
                        if (e.tipo === 'dardoSale' && (e.subtipo === 'alto' || e.subtipo === 'bajo')) ventas.push({ ...e, t: ticks * DT5 });
                    }
                    assert.equal(j.laneAlto, yA, 'carril alto fijo en la telegrafía');
                    assert.equal(j.laneBajo, yB, 'carril bajo fijo en la telegrafía');
                }
                assert.equal(j.estado, 'doubleLane1');
                p.x = 260; p.y = 390;
            }
        }
        assert.ok(evTele, 'evento telegrafiaDoble F' + fase);
        assert.equal(evTele.yAlto, 362);
        assert.equal(evTele.yBajo, 385);
        assert.ok(evDoble && evDoble2, 'dos tandas separadas F' + fase);
        const altos = ventas.filter((v) => v.subtipo === 'alto');
        const bajos = ventas.filter((v) => v.subtipo === 'bajo');
        assert.equal(altos.length, F.dobleAltos, 'altos F' + fase);
        assert.equal(bajos.length, F.dobleBajos, 'bajos F' + fase);
        assert.ok(altos.every((v) => v.y === 390 - 28), 'altos al carril 362');
        assert.ok(bajos.every((v) => v.y === 390 - 5), 'bajos al carril 385');
        const primero = ventas[0].subtipo;
        assert.equal(primero, F.ordenDoble === 'altosPrimero' ? 'alto' : 'bajo', 'orden F' + fase);
        const primerGrupo = ventas.filter((v) => v.subtipo === primero);
        const segundoGrupo = ventas.filter((v) => v.subtipo !== primero);
        assert.equal(primerGrupo.length, F.ordenDoble === 'altosPrimero' ? F.dobleAltos : F.dobleBajos);
        assert.ok(primerGrupo[primerGrupo.length - 1].t < segundoGrupo[0].t, 'tandas no intercaladas');
        // pausa entre tandas (último dardo de la tanda 1 -> primero de la tanda 2)
        const pausa = segundoGrupo[0].t - primerGrupo[primerGrupo.length - 1].t;
        assert.ok(Math.abs(pausa - F.pausaDoble) < 0.12, 'pausa doble F' + fase + ' ≈ ' + F.pausaDoble + ' (medida ' + pausa.toFixed(3) + ')');
        assert.ok(Math.abs((evDoble.t - evTele.t) - 0.6) < 0.08, 'telegrafía doble 0,6 s');
        assert.ok(Math.abs(evDoble2.t - evDoble.t - (F.dobleBajos * F.intervalo + F.pausaDoble)) < 0.18, 'separación entre tandas');
    }
});

test('T5-04: la ráfaga doble deja rendija segura (aplastado en altos, saltando en bajos)', () => {
    const j = crearCap(1);
    j.dardos = [{ x: 300, y: 362, alive: true, tipo: 'alto' }];
    assert.ok(dardoGolpea(j, { x: 300, y: 390, squashed: false }), 'de pie el alto da');
    assert.equal(dardoGolpea(j, { x: 300, y: 390, squashed: true }), null, 'aplastado libra el alto');
    assert.equal(dardoGolpea(j, { x: 300, y: 340, squashed: false }), null, 'saltando libra el alto');
    j.dardos = [{ x: 300, y: 385, alive: true, tipo: 'bajo' }];
    assert.ok(dardoGolpea(j, { x: 300, y: 390, squashed: true }), 'aplastado no libra el bajo');
    assert.equal(dardoGolpea(j, { x: 300, y: 340, squashed: false }), null, 'saltando 50 px libra el bajo');
});

test('T5-06: especial por fase: F1 ráfaga corta de 3, F2 barril, F3 barril + ráfaga corta', () => {
    // F1: sin barril, 3 dardos cortos
    {
        const p = PISO();
        const j = crearCap(1, { player: p });
        let ticks = 0, evSpecial = [];
        while (j.estado !== 'special' && ticks < 300) { actualizarJefe(j, p, DT5, null); ticks++; }
        assert.equal(j.estado, 'special');
        assert.ok(j.eventos.some((e) => e.tipo === 'telegrafiaCorta' && e.y === 364));
        assert.equal(j.barriles.length, 0);
        const vistos = new Set(), dardos = [], evs = [];
        ticks = 0;
        while (j.estado === 'special' && ticks < 120) {
            actualizarJefe(j, p, DT5, null); ticks++;
            for (const e of j.eventos) evs.push({ ...e, t: ticks * DT5 });
            for (const d of j.dardos) if (!vistos.has(d)) { vistos.add(d); dardos.push(d); }
            assert.equal(j.barriles.length, 0);
        }
        assert.equal(j.espera, 'cebo');
        const cortos = dardos.filter((d) => d.tipo === 'corta');
        assert.equal(cortos.length, 3, 'F1 especial: 3 dardos');
        assert.ok(cortos.every((d) => d.vx === -330 && d.y === 364));
        assert.ok(evs.some((e) => e.tipo === 'capitanRafaga' && e.subtipo === 'corta'));
        const teles = evs.filter((e) => e.tipo === 'dardoSale' && e.subtipo === 'corta');
        assert.equal(teles.length, 3);
        assert.ok(Math.abs((teles[1].t - teles[0].t) - 0.20) < 0.08);
    }
    // F2: barril con sombra 0,6 s, rueda a 190 px/s y rompe la caja
    {
        const p = PISO();
        const j = crearCap(2, { player: p });
        let ticks = 0, evs = [];
        while (j.estado !== 'special' && ticks < 300) { actualizarJefe(j, p, DT5, null); ticks++; }
        assert.equal(j.estado, 'special');
        j.cajaViva = true; j.cajaVida = CFG_CAPITAN.CAJA_VIDA;
        assert.equal(j.barriles.length, 1);
        const b = j.barriles[0];
        assert.deepEqual([b.estado, b.radio, b.y, b.vx], ['aviso', 18, 372, -190]);
        assert.ok(j.eventos.some((e) => e.tipo === 'barrilAviso'));
        assert.equal(j.eventos.some((e) => e.tipo === 'telegrafiaCorta'), false, 'F2 no tiene ráfaga corta');
        // sombra 0,6 s antes de rodar
        let tAviso = 0;
        while (j.barriles[0] && j.barriles[0].estado === 'aviso' && tAviso < 1.5) {
            actualizarJefe(j, p, DT5, null); tAviso += DT5;
            for (const e of j.eventos) evs.push(e);
        }
        assert.ok(Math.abs(tAviso - 0.6) < 0.09, 'sombra 0,6 s: ' + tAviso.toFixed(3));
        assert.equal(j.barriles[0].estado, 'rueda');
        assert.ok(evs.some((e) => e.tipo === 'barrilSuelta'));
        let t = 0;
        while (j.barriles.length && t < 4) {
            actualizarJefe(j, p, DT5, null); t += DT5;
            for (const e of j.eventos) evs.push(e);
            assert.equal(j.eventos.some((e) => e.tipo === 'dardoSale' && e.subtipo === 'corta'), false, 'F2 sin ráfaga corta');
        }
        assert.equal(j.barriles.length, 0, 'el barril se rompe');
        const rompe = evs.find((e) => e.tipo === 'barrilRompe');
        assert.ok(rompe, 'evento barrilRompe');
        assert.ok(evs.some((e) => e.tipo === 'cajaRompe'), 'rompe la caja');
        assert.equal(j.cajaViva, false);
        // nunca durante el ascenso/Sin aire: al entrar en Sin aire no queda barril
        while (j.estado !== 'sinAire' && ticks < 999) { actualizarJefe(j, p, DT5, null); ticks++; }
        assert.equal(j.estado, 'sinAire');
        assert.equal(j.barriles.length, 0);
        let evSin = [];
        for (let k = 0; k < 75; k++) { actualizarJefe(j, p, DT5, null); evSin = evSin.concat(j.eventos); }
        assert.equal(evSin.some((e) => e.tipo === 'barrilAviso' || e.tipo === 'barrilSuelta'), false, 'sin barriles en Sin aire');
        assert.equal(j.barriles.length, 0);
    }
    // F2: barril contra la pared izquierda si no hay caja
    {
        const p = PISO();
        const j = crearCap(2, { player: p });
        let ticks = 0;
        while (j.estado !== 'special' && ticks < 300) { actualizarJefe(j, p, DT5, null); ticks++; }
        j.cajaViva = false;
        const evs = [];
        let t = 0;
        while (j.barriles.length && t < 5) {
            actualizarJefe(j, p, DT5, null); t += DT5;
            for (const e of j.eventos) evs.push(e);
        }
        const rompe = evs.find((e) => e.tipo === 'barrilRompe');
        assert.ok(rompe, 'el barril se rompe en la pared');
        assert.ok(rompe.x <= 190 && rompe.x >= 170, 'se rompe en la pared izquierda (x≈188): ' + rompe.x.toFixed(1));
    }
    // F3: barril + ráfaga corta de 3
    {
        const p = PISO();
        const j = crearCap(3, { player: p });
        let ticks = 0;
        while (j.estado !== 'special' && ticks < 300) { actualizarJefe(j, p, DT5, null); ticks++; }
        assert.equal(j.estado, 'special');
        assert.equal(j.barriles.length, 1);
        assert.ok(j.eventos.some((e) => e.tipo === 'barrilAviso'));
        assert.ok(j.eventos.some((e) => e.tipo === 'telegrafiaCorta' && e.y === 364));
        const vistos = new Set(), dardos = [];
        ticks = 0;
        while (j.estado === 'special' && ticks < 120) {
            actualizarJefe(j, p, DT5, null); ticks++;
            for (const d of j.dardos) if (!vistos.has(d)) { vistos.add(d); dardos.push(d); }
        }
        const cortos = dardos.filter((d) => d.tipo === 'corta');
        assert.equal(cortos.length, 3, 'F3 especial: 3 dardos cortos');
        assert.ok(cortos.every((d) => d.vx === -390 && d.y === 364));
    }
});

test('T5-10: el barril (radio 18) daña de pie/aplastado y se esquiva saltando; golpe con su caja', () => {
    const j = crearCap(2);
    j.barriles = [{ x: 400, y: 372, vx: -190, radio: 18, estado: 'rueda', t: 0 }];
    assert.ok(barrilGolpea(j, { x: 400, y: 390, squashed: false }), 'de pie en el suelo choca con el barril');
    assert.ok(barrilGolpea(j, { x: 400, y: 390, squashed: true }), 'aplastado no libra el barril');
    assert.equal(barrilGolpea(j, { x: 400, y: 340, squashed: false }), null, 'saltando por encima lo libra');
    assert.equal(barrilGolpea(j, { x: 432, y: 390, squashed: false }), null, 'a 32 px del centro no toca');
    assert.ok(barrilGolpea(j, { x: 431, y: 390, squashed: false }), 'a 31 px del centro toca');
    j.barriles[0].estado = 'aviso';
    assert.equal(barrilGolpea(j, { x: 400, y: 390, squashed: false }), null, 'la sombra de aviso no daña');
});

test('T5-11: astillas: aviso 0,45 s, caída 520 px/s, hitbox 10x18 y una por impacto según fase', () => {
    // ciclo real por fase: impactos de astilla en la zona de cebo
    for (const fase of [1, 2, 3]) {
        const F = CFG_CAPITAN.FASES[fase - 1];
        const p = fase === 2 ? { x: 228, y: 390, squashed: false, vy: 0 } : PISO();
        const j = crearCap(fase, { player: p });
        const ticksClava = {};
        const ticksAviso = [];
        const avisos = [];
        let ticks = 0;
        while (j.estado !== 'sinAire' && ticks < 500) {
            actualizarJefe(j, p, DT5, null); ticks++;
            for (const e of j.eventos) {
                if (e.tipo === 'escalonClava') ticksClava[e.idx] = ticks;
                if (e.tipo === 'astillaAviso') { ticksAviso.push(ticks); avisos.push(e); }
                if (e.tipo === 'astillaCae') { /* evento de caída */ }
            }
        }
        assert.equal(j.estado, 'sinAire', 'F' + fase + ' llega a Sin aire');
        const impactos = [];
        for (let k = 0; k < 4; k++) if ((k + 1) % F.astillasCada === 0) impactos.push(k);
        assert.equal(avisos.length, impactos.length, 'astillas F' + fase + ' en impactos ' + impactos.join(','));
        assert.deepEqual(ticksAviso.slice().sort((a, b) => a - b), impactos.map((k) => ticksClava[k]), 'mismo tick que el impacto del dardo');
        for (const a of avisos) {
            assert.ok(a.x >= 225 + 20 && a.x <= 305 - 20, 'la astilla cae dentro de la zona de cebo: ' + a.x);
            assert.equal(a.sueloY, 390);
        }
        if (fase === 2) assert.ok(avisos.every((a) => a.x === 245), 'el x se limita al interior de la zona (228 -> 245)');
    }
    // tiempos de vida y caída de una astilla aislada
    const j = crearJefe('capitan', ARENA_CAPITAN);
    j.estado = 'wait'; j.espera = 'nada'; j.cicloT = 0;
    j.escalones = [];
    j.astillas = [{ x: 260, estado: 'sombra', t: 0, y: 110, sueloY: 390 }];
    const p = { x: 330, y: 390, squashed: false, vy: 0 };
    const dt = 1 / 60;
    let t = 0, tCae = null, tRompe = null, yPrev = null, yCae = null, evs = [];
    const ast = j.astillas[0];
    for (let k = 0; k < 180 && !tRompe; k++) {
        actualizarJefe(j, p, dt, null); t += dt;
        for (const e of j.eventos) evs.push({ ...e, t });
        if (tCae === null && ast.estado === 'cae') { tCae = t; assert.ok(Math.abs(ast.y - 110) < 1, 'empieza a caer desde y=110'); }
        if (ast.estado === 'cae') {
            if (yPrev !== null && yCae === null && ast.y > yPrev) yCae = (ast.y - yPrev) / dt;
            yPrev = ast.y;
        }
        if (tCae !== null && !j.astillas.includes(ast) && tRompe === null) tRompe = t;
    }
    assert.ok(tCae !== null && Math.abs(tCae - 0.45) < 0.04, 'sombra de aviso 0,45 s: ' + tCae);
    assert.ok(tRompe !== null && Math.abs((tRompe - tCae) - (390 - 9 - 110) / 520) < 0.05, 'caída ~0,52 s: ' + (tRompe - tCae));
    if (yCae !== null) assert.ok(Math.abs(yCae - 520) < 5, 'velocidad de caída 520 px/s: ' + yCae.toFixed(1));
    assert.ok(evs.some((e) => e.tipo === 'astillaCae'));
    assert.ok(evs.some((e) => e.tipo === 'astillaRompe' && e.y === 390));
    assert.equal(j.astillas.length, 0);
    // hitbox 10x18 y ancho del slime
    j.astillas = [{ x: 250, estado: 'cae', t: 0.1, y: 300, sueloY: 390 }];
    assert.ok(astillaGolpea(j, { x: 250, y: 325, squashed: false }), 'solapa con el slime de pie');
    assert.equal(astillaGolpea(j, { x: 250, y: 340, squashed: false }), null, '20 px más abajo ya no solapa');
    assert.equal(astillaGolpea(j, { x: 270, y: 325, squashed: false }), null, 'a 20 px en x no solapa (10 de ancho)');
    assert.ok(astillaGolpea(j, { x: 269, y: 320, squashed: true }), 'aplastado (36 de ancho) sí llega');
    j.astillas[0].estado = 'sombra';
    assert.equal(astillaGolpea(j, { x: 250, y: 325, squashed: false }), null, 'la sombra no daña');
});

test('T5-05/T5-09: dardos escalón (4 rectángulos exactos), abajo→arriba, clavados y one-way; subida completa cabe con margen en F3', () => {
    // disparo de los 4 dardos en cada fase, de abajo arriba y con el intervalo de la fase
    for (const fase of [1, 2, 3]) {
        const F = CFG_CAPITAN.FASES[fase - 1];
        const p = PISO();
        const j = crearCap(fase, { player: p });
        let ticks = 0;
        const disparos = [];
        const clavas = [];
        let tickSinAire = null;
        while (j.estado !== 'sinAire' && ticks < 500) {
            actualizarJefe(j, p, DT5, null); ticks++;
            for (const e of j.eventos) {
                if (e.tipo === 'capitanEscalon') disparos.push({ idx: e.idx, t: ticks * DT5, x: j.escalones[j.escalones.length - 1].x, y: j.escalones[j.escalones.length - 1].y, w: j.escalones[j.escalones.length - 1].w, h: j.escalones[j.escalones.length - 1].h });
                if (e.tipo === 'escalonClava') clavas.push({ idx: e.idx, t: ticks * DT5 });
                if (e.tipo === 'capitanSinAire') tickSinAire = ticks;
            }
        }
        assert.equal(j.estado, 'sinAire', 'F' + fase);
        assert.deepEqual(disparos.map((d) => d.idx), [0, 1, 2, 3], 'abajo→arriba F' + fase);
        assert.deepEqual(disparos.map((d) => [d.x, d.y, d.w, d.h]), [
            [170, 341, 52, 10], [170, 297, 44, 10], [170, 253, 52, 10], [170, 209, 44, 10]
        ]);
        for (let k = 1; k < 4; k++) {
            const dtSep = disparos[k].t - disparos[k - 1].t;
            assert.ok(Math.abs(dtSep - F.intervaloEscalon) < 0.05, 'intervalo escalón F' + fase + ': ' + dtSep.toFixed(3));
        }
        assert.equal(clavas.length, 4, '4 impactos');
        assert.equal(clavas[3].idx, 3, 'el 4.º se clava al final');
        assert.equal(tickSinAire, Math.round(clavas[3].t / DT5), 'Sin aire empieza justo al clavarse el 4.º');
        assert.equal(j.escalones.length, 4);
        assert.ok(j.escalones.every((e) => e.estado === 'clavado' && e.vida > 5.5 && !e.aviso));
        for (const e of j.escalones) {
            assert.equal(solidAtEscalones(j, e.x + e.w / 2, e.y + 5), true);
            assert.equal(solidAtEscalones(j, e.x + e.w / 2, e.y + 11), false);
        }
    }
    // one-way: sólidos solo desde arriba/estando encima; se atraviesan al subir
    const j = crearCap(3);
    escalonesClavados(j);
    const e0 = j.escalones[0], e3 = j.escalones[3];
    assert.equal(solidoJugadorCapitan(j, e0.x + e0.w / 2, e0.y + 5, false, e0.y), true, 'se pisa desde arriba');
    assert.equal(solidoJugadorCapitan(j, e0.x + e0.w / 2, e0.y + 5, true, e0.y + 30), false, 'se atraviesa al subir');
    assert.equal(solidoJugadorCapitan(j, e0.x + e0.w / 2, e0.y + 5, false, e0.y + 8), false, 'no atrapa desde abajo');
    const pl = ARENA_CAPITAN.plataformaPalanca;
    assert.equal(solidoJugadorCapitan(j, pl.x + 40, pl.y + 8, false, pl.y), true, 'plataforma de palanca desde arriba');
    assert.equal(solidoJugadorCapitan(j, pl.x + 40, pl.y + 8, true, pl.y + 20), false, 'plataforma de palanca se atraviesa al subir');
    // ruta real con el controlador desde el borde izquierdo de la zona de cebo (x=225)
    // inicia en Sin aire F3 con los 4 escalones clavados
    const jc = crearCap(3);
    jc.estado = 'sinAire'; jc.estadoT = 0; jc.escalones = [];
    escalonesClavados(jc);
    const p = createPlayer(225, 390);
    const plan = [{ hold: 6, dir: -1 }, { hold: 7, dir: 0 }, { hold: 6, dir: -1 }, { hold: 7, dir: 1 }, { hold: 3, dir: 1 }];
    const aterrizajes = [];
    let frames = 0, contacto = false;
    outer:
    for (let hop = 0; hop < plan.length; hop++) {
        const { hold, dir } = plan[hop];
        let air = false;
        for (let k = 0; k < 80; k++) {
            frames++;
            step(p, { jump: k < hold, right: dir > 0, left: dir < 0 }, (x, y) => solidoJugadorCapitan(jc, x, y, p.vy < 0, p.y));
            actualizarJefe(jc, p, DT5, null);
            if (hop < 4) {
                if (!p.onGround && k > 1) air = true;
                if (p.onGround && air) {
                    const g = CFG_CAPITAN.ESCALONES[hop];
                    assert.ok(p.x >= g.x && p.x <= g.x + g.w, 'aterriza en el escalón ' + (hop + 1) + ' en x=' + p.x.toFixed(1));
                    assert.ok(Math.abs(p.y - g.y) < 1.2, 'pies sobre el escalón ' + g.y + ' (y=' + p.y.toFixed(2) + ')');
                    aterrizajes.push({ hop, x: p.x, y: p.y });
                    break;
                }
            } else if (jc.estado === 'palanca' || tocaPalancaJugador(ARENA_CAPITAN, p)) {
                contacto = true;
                break outer;
            }
        }
    }
    assert.equal(aterrizajes.length, 4, 'pisa los 4 dardos escalón');
    assert.equal(contacto, true, 'toca la palanca');
    const tSubida = frames / 30;
    assert.ok(tSubida <= 2.7, 'subida completa ~2,7 s: ' + tSubida.toFixed(2) + ' s');
    assert.ok(3.6 - tSubida >= 0.9, 'margen ≥0,9 s dentro de Sin aire F3 (3,6 s): margen=' + (3.6 - tSubida).toFixed(2) + ' s');
    assert.equal(jc.estado === 'palanca' || jc.estado === 'jaulaCae', true, 'la palanca se dispara por contacto');
});

test('T5-05: vida de 7,0 s, aviso/parpadeo últimos 1,5 s y caída al recuperarse el Capitán (temblor 0,5 s)', () => {
    // dardo aislado: 7,0 s exactos, aviso a los 1,5 s restantes
    const j = crearJefe('capitan', ARENA_CAPITAN);
    j.estado = 'wait'; j.espera = 'nada'; j.cicloT = 0;
    j.escalones = [{
        idx: 0, x: 170, y: 341, w: 52, h: 10, cx: 196, cy: 346,
        estado: 'clavado', t: 0, vida: CFG_CAPITAN.ESCALON_VIDA, aviso: false, x0: 648, y0: 150
    }];
    const p = { x: 330, y: 390, squashed: false, vy: 0 };
    const dt = 1 / 60;
    let t = 0, tAviso = null, tRoto = null, evAviso = 0;
    for (let k = 0; k < 60 * 8; k++) {
        actualizarJefe(j, p, dt, null); t += dt;
        for (const e of j.eventos) {
            if (e.tipo === 'dardoEscalonAviso') { evAviso++; if (tAviso === null) tAviso = t; }
            if (e.tipo === 'dardoEscalonRoto' && tRoto === null) tRoto = t;
        }
        if (t < 6.9) assert.equal(solidAtEscalones(j, 196, 346), true, 'sólido mientras vive (t=' + t.toFixed(2) + ')');
    }
    assert.equal(evAviso, 1, 'un solo aviso');
    assert.ok(Math.abs(tAviso - (7.0 - 1.5)) < 0.05, 'aviso en los últimos 1,5 s: ' + tAviso.toFixed(3));
    assert.ok(Math.abs(tRoto - 7.0) < 0.05, 'vida de 7,0 s: ' + tRoto.toFixed(3));
    assert.equal(j.escalones.length, 0);
    assert.equal(solidAtEscalones(j, 196, 346), false);

    // en el ciclo real: Sin aire (4,2/4,0/3,6 s) sin disparos; al entrar en recuperación tiemblan 0,5 s y caen
    for (const fase of [1, 2, 3]) {
        const F = CFG_CAPITAN.FASES[fase - 1];
        const pj = PISO();
        const jc = crearCap(fase, { player: pj });
        let ticks = 0;
        while (jc.estado !== 'sinAire' && ticks < 500) { actualizarJefe(jc, pj, DT5, null); ticks++; }
        assert.equal(jc.estado, 'sinAire');
        assert.equal(jc.escalones.length, 4);
        assert.equal(jc.dardos.length, 0, 'Sin aire limpia dardos');
        assert.equal(jc.barriles.length, 0, 'Sin aire sin barriles');
        const durSin = [];
        let tSin = 0;
        while (jc.estado === 'sinAire' && tSin < 6) {
            actualizarJefe(jc, pj, DT5, null); tSin += DT5;
            for (const e of jc.eventos) durSin.push(e.tipo);
            assert.equal(jc.dardos.length, 0, 'no dispara durante Sin aire');
            assert.equal(jc.barriles.length, 0, 'sin barriles durante Sin aire');
            assert.equal(durSin.includes('dardoSale') || durSin.includes('capitanRafaga') || durSin.includes('barrilAviso') || durSin.includes('capitanEscalon'), false, 'sin ataques en Sin aire');
        }
        assert.equal(jc.estado, 'recover');
        assert.ok(Math.abs(tSin - F.sinAire) < 0.07, 'Sin aire F' + fase + ' dura ' + F.sinAire + ' s: ' + tSin.toFixed(3));
        assert.ok(durSin.includes('escalonesCaen') && durSin.includes('capitanRecupera'), 'eventos al recuperarse');
        assert.equal(jc.estado, 'recover', 'Sin aire termina y empieza la recuperaci?n');
        assert.equal(jc.eventos.some((e) => e.tipo === 'capitanRecupera'), true);
        // capitanSinAire se emiti? al entrar en Sin aire (comprobado en la fase previa)
        assert.ok(durSin.includes('escalonesCaen'));
        assert.equal(jc.escalones.length, 4, 'escalones restantes al recuperar');
        assert.ok(jc.escalones.every((e) => e.estado === 'temblando'), 'tiemblan al recuperarse');
        // siguen siendo sólidos mientras tiemblan (0,5 s)
        assert.equal(solidAtEscalones(jc, 196, 346), true);
        let tRec = 0, caidos = false, nuevo = false;
        while (jc.estado === 'recover' || jc.estado === 'aimedTele' && tRec < 0.05) {
            // avanzar la recuperación con marcas de tiempo
            actualizarJefe(jc, pj, DT5, null); tRec += DT5;
            for (const e of jc.eventos) {
                if (e.tipo === 'dardoEscalonRoto') caidos = true;
                if (e.tipo === 'nuevoCiclo') nuevo = true;
            }
            if (tRec < 0.45) {
                assert.equal(jc.escalones.length, 4, 'aún tiemblan a ' + tRec.toFixed(2) + ' s');
                assert.equal(jc.escalones.every((e) => e.estado === 'temblando'), true);
            }
            if (nuevo) break;
        }
        assert.equal(caidos, true, 'caen tras el temblor');
        assert.ok(Math.abs(tRec - 0.6) < 0.07, 'recuperación 0,6 s: ' + tRec.toFixed(3));
        assert.equal(nuevo, true, 'nuevo ciclo');
        assert.equal(jc.estado, 'aimedTele');
        assert.equal(jc.escalones.length, 0, 'escalones caídos antes del nuevo ciclo');
        assert.equal(jc.cicloT <= DT5, true, 'el ciclo reinicia a 0');
        assert.equal(jc.cajaViva, true, 'la caja se restaura al iniciar ciclo');
        assert.equal(jc.cajaVida, CFG_CAPITAN.CAJA_VIDA);
        assert.equal(jc.jaulaEstado, 'colgando');
    }
});

test('T5-07: zona de cebo: éxito → 4 escalones → Sin aire; fallo al empezar o salir >0,35 s → castigo corto y vuelve a telegrafía de cebo', () => {
    // 1) fallo al empezar (fuera de la zona a las 8,0 s): sin escalones, 3 cortos y vuelve a telegrafía de cebo
    {
        const p = { x: 100, y: 390, squashed: false, vy: 0 };
        const j = crearCap(1, { player: p });
        let ticks = 0;
        let evs = [];
        while (j.estado !== 'punishTele' && ticks < 400) {
            actualizarJefe(j, p, DT5, null); ticks++;
            for (const e of j.eventos) evs.push({ ...e, t: ticks * DT5 });
        }
        assert.equal(j.estado, 'punishTele');
        const tel = evs.find((e) => e.tipo === 'telegrafiaCorta');
        const fallo = evs.find((e) => e.tipo === 'ceboFallo');
        assert.ok(fallo && tel && tel.y === 364, 'telegrafía corta al carril pies−26');
        assert.equal(evs.some((e) => e.tipo === 'capitanEscalon'), false, 'si falla al empezar no salen escalones');
        assert.equal(j.escalones.length, 0);
        assert.ok(j.cicloT > 7.4, 'no reinicia el ciclo completo');
        const cicloAntes = j.cicloT;
        // castigo: 3 dardos cortos
        const vistos = new Set(), dardos = [];
        while (j.estado !== 'baitTele' && ticks < 500) {
            actualizarJefe(j, p, DT5, null); ticks++;
            for (const e of j.eventos) evs.push({ ...e, t: ticks * DT5 });
            for (const d of j.dardos) if (!vistos.has(d)) { vistos.add(d); dardos.push(d); }
        }
        assert.equal(j.estado, 'baitTele', 'vuelve a la telegrafía de cebo');
        assert.ok(j.cicloT > cicloAntes + 0.5, 'el reloj del ciclo sigue avanzando');
        assert.equal(dardos.length, 3, 'ráfaga aimed corta de 3');
        assert.ok(dardos.every((d) => d.tipo === 'corta' && d.vx === -330 && d.y === 364));
        const cebo2 = evs.filter((e) => e.tipo === 'capitanCebo');
        assert.ok(cebo2.length >= 2);
        assert.equal(cebo2[cebo2.length - 1].guia, false);
        // ahora entra en la zona: reintenta sin reiniciar el ciclo completo
        p.x = 260;
        let reintento = false;
        for (let k = 0; k < 40 && !reintento; k++) {
            actualizarJefe(j, p, DT5, null); ticks++;
            if (j.estado === 'stepBarrage') reintento = true;
            if (j.escalones.length) reintento = true;
        }
        assert.equal(reintento, true, 'vuelve a disparar los escalones al estar en la zona');
        assert.equal(j.estado === 'aimedTele' || j.estado === 'doubleTele' || j.estado === 'doubleLane1', false, 'no reinició el ciclo');
    }
    // 2) salir >0,35 s acumulados cancela los escalones restantes y castiga; volver a la zona reintenta
    {
        const dt = 1 / 60;
        const p = PISO();
        const j = crearCap(3, { player: p });
        let ticks = 0;
        while (j.estado !== 'stepBarrage' && ticks < 1200) { actualizarJefe(j, p, dt, null); ticks++; }
        assert.equal(j.estado, 'stepBarrage');
        let evFallo = false, evSin = false;
        let tState = 0;
        while (j.estado === 'stepBarrage' && tState < 3) {
            // 0,20 fuera + 0,05 dentro + 0,20 fuera = 0,40 > 0,35 acumulados
            p.x = (tState < 0.20 || (tState >= 0.25 && tState < 0.45)) ? 100 : 260;
            actualizarJefe(j, p, dt, null); tState += dt;
            for (const e of j.eventos) {
                if (e.tipo === 'ceboFallo') evFallo = true;
                if (e.tipo === 'capitanSinAire') evSin = true;
            }
        }
        assert.equal(evFallo, true, 'falla al salir más de 0,35 s acumulados');
        assert.equal(evSin, false, 'no llega a Sin aire');
        assert.equal(j.estado, 'punishTele');
        assert.equal(j.escalones.length, 0, 'se cancelan los escalones restantes');
        // el castigo vuelve a telegrafía de cebo (no aimedTele ni reinicio)
        p.x = 260;
        let guard = 0;
        while (j.estado !== 'baitTele' && guard < 200) { actualizarJefe(j, p, dt, null); guard++; }
        assert.equal(j.estado, 'baitTele');
        assert.ok(j.cicloT > 8.0, 'no reinicia ciclo');
    }
    // 3) tolera <=0,35 s fuera acumulados: completa los 4 escalones y entra en Sin aire
    {
        const dt = 1 / 60;
        const p = PISO();
        const j = crearCap(3, { player: p });
        let ticks = 0;
        while (j.estado !== 'stepBarrage' && ticks < 1200) { actualizarJefe(j, p, dt, null); ticks++; }
        let tState = 0, fallo = false;
        while (j.estado === 'stepBarrage' && tState < 3) {
            // 0,15 fuera + 0,10 dentro + 0,13 fuera = 0,28 <= 0,35 y luego dentro
            p.x = (tState < 0.15 || (tState >= 0.25 && tState < 0.38)) ? 100 : 260;
            actualizarJefe(j, p, dt, null); tState += dt;
            if (j.eventos.some((e) => e.tipo === 'ceboFallo')) fallo = true;
        }
        assert.equal(fallo, false, 'tolera hasta 0,35 s fuera acumulados');
        assert.equal(j.estado, 'sinAire', 'se clavan los 4 y empieza Sin aire');
        assert.equal(j.escalones.length, 4);
        assert.ok(j.escalones.every((e) => e.estado === 'clavado'));
        assert.equal(j.guiaCebo, false, 'las huellas solo son del primer ciclo');
    }
});

test('T5-12: palanca → jaula cae (0,4 s) → avance y cura → atrapado 1,6 s → rompe jaula → se repone 1,0 s y sube de fase', () => {
    assert.equal(tocaPalancaJugador(ARENA_CAPITAN, { x: 258, y: 175 }), true);
    assert.equal(tocaPalancaJugador(ARENA_CAPITAN, { x: 234, y: 175 }), true);
    assert.equal(tocaPalancaJugador(ARENA_CAPITAN, { x: 282, y: 175 }), true);
    assert.equal(tocaPalancaJugador(ARENA_CAPITAN, { x: 233.9, y: 175 }), false);
    assert.equal(tocaPalancaJugador(ARENA_CAPITAN, { x: 282.1, y: 175 }), false);
    assert.equal(tocaPalancaJugador(ARENA_CAPITAN, { x: 258, y: 139 }), false);
    assert.equal(tocaPalancaJugador(ARENA_CAPITAN, { x: 258, y: 197 }), false);

    function secuenciaPalanca(fase, avances) {
        const j = crearCap(fase);
        j.avances = avances; j.vida = CFG_CAPITAN.AVANCES - avances; j.golpes = avances;
        j.estado = 'sinAire'; j.estadoT = 0;
        escalonesClavados(j);
        j.dardos = [{ x: 600, y: 100, vx: -330, alive: true, tipo: 'normal' }];
        j.astillas = [{ x: 260, estado: 'sombra', t: 0, y: 110, sueloY: 390 }];
        j.barriles = [{ x: 700, y: 372, vx: -190, radio: 18, estado: 'aviso', t: 0 }];
        j.cajaViva = false; j.cajaVida = 0;
        const p = { x: 258, y: 175, squashed: false, vy: 0 };
        const pSnapshot = { ...p };
        const evs = [];
        let t = 0;
        const hist = [];
        let last = j.estado;
        for (let k = 0; k < 600; k++) {
            actualizarJefe(j, p, DT5, null); t += DT5;
            for (const e of j.eventos) evs.push({ ...e, t });
            if (j.estado !== last) { hist.push({ desde: last, hasta: j.estado, t }); last = j.estado; }
            if (fase < 3 && j.estado === 'aimedTele') break;
            if (j.victoria) break;
        }
        return { j, evs, hist, p, pSnapshot, t };
    }
    // F1 -> F2
    {
        const r = secuenciaPalanca(1, 0);
        const { j, evs, p, pSnapshot } = r;
        assert.deepEqual(p, pSnapshot, 'la lógica pura nunca mueve ni teletransporta al jugador');
        const ev = (tipo) => evs.find((e) => e.tipo === tipo);
        assert.ok(ev('palanca') && ev('jaulaSuelta') && ev('jaulaImpacto') && ev('curar') && ev('jaulaRompe') && ev('nuevaFase'));
        assert.deepEqual([j.dardos.length, j.escalones.length, j.astillas.length, j.barriles.length], [0, 0, 0, 0], 'la palanca limpia los peligros');
        assert.equal(ev('curar').cantidad, 1, 'cura +1 corazón');
        assert.ok(Math.abs((ev('jaulaSuelta').t - ev('palanca').t) - 0.35) < 0.06, 'bloqueo/tiro 0,35 s');
        assert.ok(Math.abs((ev('jaulaImpacto').t - ev('jaulaSuelta').t) - 0.4) < 0.06, 'la jaula cae en 0,4 s');
        assert.equal(ev('jaulaImpacto').avances, 1);
        assert.equal(ev('jaulaImpacto').fase, 1);
        assert.ok(Math.abs((ev('jaulaRompe').t - ev('jaulaImpacto').t) - 1.6) < 0.06, 'atrapado 1,6 s');
        assert.ok(Math.abs((ev('nuevaFase').t - ev('jaulaRompe').t) - 1.0) < 0.06, 'jaula se repone 1,0 s');
        assert.equal(ev('jaulaRompe').fase, 2);
        assert.equal(ev('nuevaFase').fase, 2);
        assert.equal(j.fase, 2);
        assert.equal(j.avances, 1);
        assert.equal(j.vida, 2);
        assert.equal(j.jaulaEstado, 'colgando');
        assert.equal(j.estado, 'aimedTele');
        assert.equal(j.cajaViva, true, 'nueva fase/ciclo con caja restaurada');
        assert.equal(j.victoria, false);
        assert.ok(evs.some((e) => e.tipo === 'telegrafiaAimed'));
        // el orden de estados
        assert.deepEqual(r.hist.map((h) => h.hasta), ['palanca', 'jaulaCae', 'atrapado', 'reponiendo', 'aimedTele']);
    }
    // F2 -> F3
    {
        const r = secuenciaPalanca(2, 1);
        const { j, evs } = r;
        const impacto = evs.find((e) => e.tipo === 'jaulaImpacto');
        assert.equal(impacto.avances, 2);
        assert.equal(impacto.fase, 2);
        assert.equal(j.fase, 3);
        assert.equal(j.avances, 2);
        assert.equal(j.vida, 1);
        assert.equal(j.victoria, false);
        assert.equal(j.estado, 'aimedTele');
        assert.ok(evs.some((e) => e.tipo === 'nuevaFase' && e.fase === 3));
    }
    // F3: la jaula no se rompe, derrota 2,0 s y victoria
    {
        const r = secuenciaPalanca(3, 2);
        const { j, evs } = r;
        const ev = (tipo) => evs.find((e) => e.tipo === tipo);
        assert.ok(ev('jaulaImpacto'));
        assert.equal(ev('jaulaImpacto').avances, 3);
        assert.equal(ev('curar').cantidad, 1);
        assert.ok(ev('capitanDerrota'));
        assert.equal(evs.some((e) => e.tipo === 'jaulaRompe'), false, 'en F3 la jaula no se rompe');
        assert.equal(evs.some((e) => e.tipo === 'nuevaFase'), false);
        assert.equal(evs.some((e) => e.tipo === 'telegrafiaAimed'), false);
        assert.equal(j.fase, 3);
        assert.equal(j.avances, 3);
        assert.equal(j.vida, 0);
        assert.equal(j.jaulaEstado, 'atrapada');
        assert.equal(j.estado, 'derrota');
        // a los 1,9 s sigue sin victoria; a los 2,0 s victoria
        const j2 = crearCap(3);
        j2.avances = 2; j2.vida = 1; j2.estado = 'sinAire'; j2.estadoT = 0;
        const p2 = { x: 258, y: 175, squashed: false, vy: 0 };
        let t = 0;
        while (j2.estado !== 'derrota' && t < 2) { actualizarJefe(j2, p2, DT5, null); t += DT5; }
        assert.equal(j2.estado, 'derrota');
        t = 0;
        let tVictoria = null;
        while (!j2.victoria && t < 2.5) {
            actualizarJefe(j2, p2, DT5, null); t += DT5;
            if (t < 1.9) assert.equal(j2.victoria, false, 'victoria solo tras 2,0 s de derrota');
            if (j2.victoria && tVictoria === null) tVictoria = t;
        }
        assert.equal(j2.victoria, true);
        assert.ok(Math.abs(tVictoria - 2.0) < 0.07, 'derrota 2,0 s: ' + tVictoria.toFixed(3));
        assert.equal(j2.jaulaEstado, 'atrapada');
    }
});

test('T5-13: muerte del slime: respawnCapitan conserva fase y avances, limpia peligros y cuelga la jaula de nuevo', () => {
    const j = crearCap(2);
    j.avances = 1; j.vida = 2; j.golpes = 1;
    j.estado = 'sinAire'; j.estadoT = 1;
    escalonesClavados(j);
    j.dardos = [{ x: 500, y: 364, vx: -360, alive: true, tipo: 'normal' }];
    j.astillas = [{ x: 260, estado: 'cae', t: 0.1, y: 200, sueloY: 390 }];
    j.barriles = [{ x: 600, y: 372, vx: -190, radio: 18, estado: 'rueda', t: 0 }];
    j.jaulaEstado = 'cayendo';
    j.cajaViva = false; j.cajaVida = 0;
    j.derrotaT = 0.5;
    const p = { x: 330, y: 390, squashed: false, vy: 0 };
    respawnCapitan(j, p);
    assert.equal(j.fase, 2, 'conserva la fase');
    assert.equal(j.avances, 1, 'conserva los avances');
    assert.equal(j.vida, 2);
    assert.deepEqual([j.dardos.length, j.escalones.length, j.astillas.length, j.barriles.length], [0, 0, 0, 0], 'limpia peligros');
    assert.equal(j.jaulaEstado, 'colgando', 'la jaula vuelve a colgar');
    assert.equal(j.estado, 'aimedTele');
    assert.equal(j.victoria, false);
    assert.equal(j.cajaViva, true, 'caja restaurada en el ciclo de reaparición');
    assert.equal(j.cajaVida, CFG_CAPITAN.CAJA_VIDA);
    assert.equal(j.cicloT, 0);
    assert.equal(j.lane, 364, 'nuevo carril sobre el suelo');
    assert.ok(j.eventos.some((e) => e.tipo === 'telegrafiaAimed'));
});

test('T5-14: la caja bloquea dardos bajos, se rompe y se restaura; sin SALIDA ni teletransporte como recompensa', () => {
    const j = crearCap(1);
    j.estado = 'wait'; j.espera = 'nada'; j.cicloT = 0;
    j.cajaViva = true; j.cajaVida = CFG_CAPITAN.CAJA_VIDA;
    // dardo bajo (carril 364) choca contra la caja viva
    j.dardos = [{ x: 430, y: 364, vx: -330, alive: true, tipo: 'normal', ancho: 20, alto: 6 }];
    let ev = [];
    for (let k = 0; k < 10; k++) { actualizarJefe(j, { x: 300, y: 390, squashed: false, vy: 0 }, DT5, null); ev.push(...j.eventos); }
    assert.ok(ev.some((e) => e.tipo === 'dardoCaja'), 'el dardo bajo se estrella en la caja');
    assert.equal(j.dardos.length, 0);
    assert.equal(j.cajaVida, CFG_CAPITAN.CAJA_VIDA - 1);
    // dardo alto (y=200) pasa por encima de la caja
    j.dardos = [{ x: 430, y: 200, vx: -330, alive: true, tipo: 'normal', ancho: 20, alto: 6 }];
    actualizarJefe(j, { x: 300, y: 390, squashed: false, vy: 0 }, DT5 * 3, null);
    assert.equal(j.dardos.length, 1, 'el dardo alto no choca con la caja');
    assert.equal(j.cajaVida, CFG_CAPITAN.CAJA_VIDA - 1);
    // romper la caja: siguiente impacto con 1 de vida
    j.cajaVida = 1;
    j.dardos = [{ x: 430, y: 364, vx: -330, alive: true, tipo: 'normal', ancho: 20, alto: 6 }];
    ev = [];
    for (let k = 0; k < 10; k++) { actualizarJefe(j, { x: 300, y: 390, squashed: false, vy: 0 }, DT5, null); ev.push(...j.eventos); }
    assert.ok(ev.some((e) => e.tipo === 'cajaRompe'));
    assert.equal(j.cajaViva, false);
    assert.equal(j.cajaVida, 0);
    // ya rota, el dardo bajo pasa y llega hasta la pared
    j.dardos = [{ x: 430, y: 364, vx: -330, alive: true, tipo: 'normal', ancho: 20, alto: 6 }];
    let paredEvento = false;
    for (let k = 0; k < 40 && j.dardos.length; k++) {
        actualizarJefe(j, { x: 300, y: 390, squashed: false, vy: 0 }, DT5, null);
        if (j.eventos.some((e) => e.tipo === 'dardoPared')) paredEvento = true;
    }
    assert.equal(paredEvento, true, 'sin caja el dardo bajo llega a la pared de madera');
    // nunca hay recompensa por teletransporte ni salida: no existe ARENA_CAPITAN.salida y la lógica no mueve al jugador
    const p = { x: 400, y: 390, squashed: false, vy: 0 };
    const snap = { ...p };
    const j2 = crearCap(1);
    grabarCap(j2, p, 9.5);
    assert.deepEqual(p, snap, 'el jugador jamás es teletransportado por la lógica del jefe');
    assert.equal('salida' in ARENA_CAPITAN, false);
    assert.equal(tocaPalancaJugador(ARENA_CAPITAN, { x: 400, y: 390 }), false);
});

test('T5 especificación: línea de tiempo del ciclo (0,0 aimed → 2,3 doble → 5,4 especial → 7,4 cebo → 8,0 escalones → Sin aire)', () => {
    for (const fase of [1, 2, 3]) {
        const F = CFG_CAPITAN.FASES[fase - 1];
        const p = PISO();
        const j = crearCap(fase, { player: p });
        const marcas = {};
        let ticks = 0;
        while (j.estado !== 'sinAire' && ticks < 500) {
            actualizarJefe(j, p, DT5, null); ticks++;
            const t = ticks * DT5;
            if (j.estado === 'special' && marcas.especialTele === undefined) marcas.especialTele = t;
            for (const e of j.eventos) {
                if (e.tipo === 'telegrafiaAimed' && marcas.aimedTele === undefined) marcas.aimedTele = t;
                if (e.tipo === 'telegrafiaDoble' && marcas.dobleTele === undefined) marcas.dobleTele = t;
                if (e.tipo === 'capitanDoble' && marcas.doble1 === undefined) marcas.doble1 = t;
                if (e.tipo === 'telegrafiaCorta' && marcas.especialTele === undefined) marcas.especialTele = t;
                if (e.tipo === 'capitanCebo' && marcas.ceboTele === undefined) marcas.ceboTele = t;
                if (e.tipo === 'capitanEscalon' && e.idx === 0 && marcas.escalon0 === undefined) marcas.escalon0 = t;
                if (e.tipo === 'capitanSinAire') marcas.sinAire = t;
            }
        }
        // la telegrafía aimed inicial se emitió al saltar la intro (t=0): comprobar los hitos del ciclo con tolerancia de 2 cuadros
        assert.ok(marcas.dobleTele != null && Math.abs(marcas.dobleTele - 2.3) < 0.1, 'F' + fase + ' doble telegrafía a 2,3 s: ' + marcas.dobleTele);
        assert.ok(Math.abs(marcas.doble1 - (2.3 + 0.6)) < 0.13, 'F' + fase + ' tanda 1 a 2,9 s: ' + marcas.doble1);
        assert.ok(marcas.especialTele != null && Math.abs(marcas.especialTele - 5.4) < 0.13, 'F' + fase + ' especial a 5,4 s: ' + marcas.especialTele);
        assert.ok(marcas.ceboTele != null && Math.abs(marcas.ceboTele - 7.4) < 0.13, 'F' + fase + ' cebo a 7,4 s: ' + marcas.ceboTele);
        assert.ok(Math.abs(marcas.escalon0 - 8.0) < 0.15, 'F' + fase + ' escalones a 8,0 s: ' + marcas.escalon0);
        assert.ok(Math.abs(marcas.sinAire - (8.0 + 3 * F.intervaloEscalon + 0.22)) < 0.2, 'F' + fase + ' Sin aire al clavarse el 4.º: ' + marcas.sinAire);
        assert.ok(marcas.doble1 < marcas.especialTele && marcas.especialTele < marcas.ceboTele && marcas.ceboTele < marcas.escalon0);
    }
});