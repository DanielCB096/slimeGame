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
    solidAtEscalones, dardoGolpea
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

// ======================= Jefe 5 · El Capitán Cerbatana =======================
const DT5 = 1 / 30;

function avanzarCap(j, player, seg, sol) {
    const eventos = [];
    const n = Math.round(seg / DT5);
    for (let i = 0; i < n; i++) {
        actualizarJefe(j, player, DT5, sol || null);
        for (const e of j.eventos) eventos.push(e);
    }
    return eventos;
}

function escalonesClavados(j) {
    j.escalones = CFG_CAPITAN.ESCALON_ALTURAS.map((y) => ({
        x: ARENA_CAPITAN.paredMadera.x - CFG_CAPITAN.ESCALON_ANCHO, y,
        w: CFG_CAPITAN.ESCALON_ANCHO, h: CFG_CAPITAN.ESCALON_ALTO,
        estado: 'clavado', t: 0, vida: CFG_CAPITAN.ESCALON_DURACION, aviso: false, x0: CFG_CAPITAN.BOCA_X, y0: 70
    }));
}

test('T5-01/T5-08: arena del Capitán con suelo, 2 plataformas, pared de madera, salida y contacto cuerpo/plataforma', () => {
    assert.equal(ARENA_CAPITAN.ancho, 800);
    assert.equal(ARENA_CAPITAN.alto, 450);
    assert.deepEqual(ARENA_CAPITAN.suelo, { x: 0, y: 390, w: 800, h: 60 });
    assert.equal(ARENA_CAPITAN.plataformas.length, 2);
    assert.deepEqual([ARENA_CAPITAN.plataformas[0].x, ARENA_CAPITAN.plataformas[0].y, ARENA_CAPITAN.plataformas[0].w], [390, 282, 150]);
    assert.deepEqual([ARENA_CAPITAN.plataformas[1].x, ARENA_CAPITAN.plataformas[1].y, ARENA_CAPITAN.plataformas[1].w], [320, 228, 160]);
    assert.deepEqual(ARENA_CAPITAN.paredMadera, { x: 620, y: 110, w: 80, h: 280 });
    assert.deepEqual(ARENA_CAPITAN.plataformaCapitan, { x: 700, y: 110, w: 100, h: 14 });
    assert.deepEqual(ARENA_CAPITAN.spawn, { x: 80, y: 390 });
    assert.equal(ARENA_CAPITAN.salida.x, 340);
    assert.ok(ARENA_CAPITAN.salida.y + ARENA_CAPITAN.salida.h >= 228, 'la zona de salida cubre los pies sobre la plataforma alta');
    const sol = solidAtArena(ARENA_CAPITAN);
    assert.equal(sol(100, 392), true, 'suelo');
    assert.equal(sol(450, 284), true, 'plataforma nivel 1');
    assert.equal(sol(400, 230), true, 'plataforma nivel 2');
    assert.equal(sol(650, 200), true, 'pared de madera');
    assert.equal(sol(750, 112), true, 'plataforma del Capitán');
    // crearJefe con arena por defecto
    const j = crearJefe('capitan');
    assert.equal(j.tipo, 'capitan');
    assert.deepEqual([j.x, j.y], [710, 110]);
    assert.equal(j.estado, 'guardia');
    assert.equal(j.avances, 0);
    assert.equal(estadoJefe(j).tipo, 'capitan');
    // contacto: cuerpo del Capitán y su plataforma alta dañan; el resto no
    assert.equal(tocaJefe(j, { x: 750, y: 110 }), true, 'cuerpo del Capitán');
    assert.equal(tocaJefe(j, { x: 740, y: 230 }), false, 'debajo de la plataforma');
    assert.equal(tocaJefe(j, { x: 760, y: 110 }), true, 'de pie en su plataforma alta');
    assert.equal(tocaJefe(j, { x: 450, y: 282 }), false, 'en la plataforma nivel 1');
    // inofensivo en derrota
    j.estado = 'derrota';
    assert.equal(tocaJefe(j, { x: 710, y: 110 }), false);
    // el jefe es inmune al jugador: dash/pisotón encima no le quitan avances ni lo derrotan
    const j2 = crearJefe('capitan', ARENA_CAPITAN);
    const pDash = { x: 750, y: 110, vy: 200, dashTime: 0.1, squashed: false };
    avanzarCap(j2, pDash, 0.4, null);
    assert.equal(j2.avances, 0);
    assert.equal(j2.estado !== 'derrota', true);
    assert.equal(j2.vida, 3);
});

test('T5-02/T5-03/T5-06: ciclo de 10 s activo -> Sin aire 3 s sin disparos -> recupera 0,5 s; ráfaga de 5 dardos que sigue la altura', () => {
    const j = crearJefe('capitan', ARENA_CAPITAN);
    const p = { x: 300, y: 180, squashed: false, vy: 0 }; // altura alta para comprobar que los dardos la siguen
    const ev = [];
    // primeros 0,9 s: arranca la ráfaga (agenda 0.0 s) y salen los 5 dardos (0.1 + 4*0.16 = 0.74 s)
    for (let i = 0; i < 27; i++) {
        actualizarJefe(j, p, DT5, null);
        for (const e of j.eventos) ev.push(e);
    }
    assert.ok(ev.some((e) => e.tipo === 'capitanRafaga'), 'emite evento de ráfaga');
    assert.equal(j.dardos.length, 5, 'la ráfaga dispara 5 dardos: ' + j.dardos.length);
    for (const d of j.dardos) {
        assert.equal(d.tipo, 'normal');
        assert.equal(d.vx, -CFG_CAPITAN.DARDO_VEL);
        assert.ok(Math.abs(d.y - Math.max(CFG_CAPITAN.DARDO_MIN_Y, 180 - CFG_CAPITAN.DARDO_Y_NORMAL)) < 1e-6, 'el dardo sigue la altura del slime: ' + d.y);
    }
    // acércate a 2,9 s: toca la ráfaga doble (agenda 2.8 s)
    avanzarCap(j, p, 2.0, null);
    assert.equal(j.estado, 'doble');
    assert.ok(j.cicloT >= 2.8 && j.cicloT < 3.2);
    // 10 s: justo antes sigue activo y a los 10.0 s entra en Sin aire limpiando dardos
    const j2 = crearJefe('capitan', ARENA_CAPITAN);
    const piso = { x: 300, y: 390, squashed: false, vy: 0 };
    // avanzar hasta 9.95 s sin Sin aire todavía
    let t = 0;
    while (t < 9.95) { actualizarJefe(j2, piso, DT5, null); t += DT5; }
    assert.notEqual(j2.estado, 'sinAire', 'a los 9,95 s todavía no está sin aire');
    // entrar en Sin aire exactamente alrededor de 10.0 s
    let evSin = null;
    for (let i = 0; i < 6 && j2.estado !== 'sinAire'; i++) {
        actualizarJefe(j2, piso, DT5, null);
        if (j2.eventos.some((e) => e.tipo === 'capitanSinAire')) evSin = true;
    }
    assert.equal(j2.estado, 'sinAire');
    assert.equal(evSin, true, 'emite capitanSinAire');
    assert.equal(j2.dardos.length, 0, 'deja de disparar en Sin aire');
    // 3 s completos de Sin aire sin disparos
    for (let i = 0; i < 85; i++) {
        actualizarJefe(j2, piso, DT5, null);
        assert.equal(j2.estado, 'sinAire', 'sigue sin aire durante 3 s');
        assert.equal(j2.dardos.length, 0, 'no dispara en Sin aire');
    }
    // recupera 0.5 s y vuelve a guardia con el ciclo a cero
    let evRec = false, evRaf2 = false;
    for (let i = 0; i < 25; i++) {
        actualizarJefe(j2, piso, DT5, null);
        if (j2.eventos.some((e) => e.tipo === 'capitanRecupera')) evRec = true;
        if (j2.eventos.some((e) => e.tipo === 'capitanRafaga')) evRaf2 = true;
    }
    assert.equal(evRec, true, 'emite capitanRecupera tras los 3 s');
    assert.equal(evRaf2, true, 'nuevo ciclo vuelve a empezar con ráfaga');
    assert.ok(j2.cicloT < 0.5, 'el ciclo se reinicia: ' + j2.cicloT.toFixed(2));
});

test('T5-04/T5-15: ráfaga doble = 5 altos (cabeza) + 5 bajos (suelo); hay esquiva segura (aplastarse en altos, saltar en bajos)', () => {
    const j = crearJefe('capitan', ARENA_CAPITAN);
    const p = { x: 300, y: 390, squashed: false, vy: 0 };
    // avanzar hasta el inicio de doble (2.8 s)
    while (j.estado !== 'doble') actualizarJefe(j, p, DT5, null);
    assert.equal(j.estado, 'doble');
    // avanzar los 2.2 s del estado mientras se recogen los dardos disparados en esta ráfaga doble
    const inicio = { x: j.dardos.length };
    const dobleDardos = [];
    const vistos = new Set();
    for (let i = 0; i < 80; i++) {
        actualizarJefe(j, p, DT5, null);
        for (const d of j.dardos) if (!vistos.has(d)) { vistos.add(d); dobleDardos.push(d); }
    }
    const altos = dobleDardos.filter((d) => d.tipo === 'alto');
    const bajos = dobleDardos.filter((d) => d.tipo === 'bajo');
    assert.equal(altos.length, 5, '5 dardos altos');
    assert.equal(bajos.length, 5, '5 dardos bajos');
    for (const d of altos) assert.equal(d.y, 390 - CFG_CAPITAN.DARDO_Y_ALTO);
    for (const d of bajos) assert.equal(d.y, 390 - CFG_CAPITAN.DARDO_Y_BAJO);
    // de pie (38 px) los altos a 34 px y los bajos a 4 px dan; aplastado (16 px) los altos pasan por encima
    const en300 = (d) => ({ ...d, x: 300 });
    assert.ok(dardoGolpea({ dardos: [en300(altos[0])] }, { x: 300, y: 390, squashed: false }), 'de pie el dardo alto da');
    assert.equal(dardoGolpea({ dardos: [en300(altos[0])] }, { x: 300, y: 390, squashed: true }), null, 'aplastado libra el dardo alto');
    assert.ok(dardoGolpea({ dardos: [en300(bajos[0])] }, { x: 300, y: 390, squashed: true }), 'aplastado no libra el dardo bajo');
    assert.equal(dardoGolpea({ dardos: [en300(bajos[0])] }, { x: 300, y: 330, squashed: false }), null, 'saltando (pies a 330) libra el dardo bajo');
});

test('T5-04/T5-15: la ráfaga doble deja rendija segura (aplastarse en altos -> saltar en bajos) y la normal se esquiva aplastándose', () => {
    // función auxiliar: simula el patrón dejando al jugador en una postura (y, squashed) y comprueba si algún dardo le da
    function simularDoble(esquiva) {
        const j = crearJefe('capitan', ARENA_CAPITAN);
        const p = { x: 300, y: 390, squashed: false, vy: 0 };
        while (j.estado !== 'doble') actualizarJefe(j, p, DT5, null);
        let golpeado = false;
        for (let i = 0; i < 180 && j.estado !== 'guardia'; i++) {
            // el jugador se aplasta durante la tanda alta y salta (pies a 330) durante la baja
            if (esquiva) {
                if (j.estadoT < CFG_CAPITAN.DOBLE_TANDA) { p.squashed = true; p.y = 390; }
                else { p.squashed = false; p.y = 330; }
            }
            actualizarJefe(j, p, DT5, null);
            if (dardoGolpea(j, p)) golpeado = true;
        }
        return golpeado;
    }
    assert.equal(simularDoble(true), false, 'aplastarse en los altos y saltar en los bajos libra la ráfaga doble');
    assert.equal(simularDoble(false), true, 'quedarse de pie recibe algún dardo');
    // ráfaga normal: aplastado (16 px) los dardos a 19 px pasan por encima
    const j = crearJefe('capitan', ARENA_CAPITAN);
    const p = { x: 300, y: 390, squashed: true, vy: 0 };
    let golpeadoNormal = false;
    for (let i = 0; i < 120; i++) {
        actualizarJefe(j, p, DT5, null);
        if (dardoGolpea(j, p)) golpeadoNormal = true;
    }
    assert.equal(golpeadoNormal, false, 'aplastarse libra la ráfaga normal');
    assert.ok(j.dardos.length >= 0);
    // de pie sí recibe la ráfaga normal
    const j2 = crearJefe('capitan', ARENA_CAPITAN);
    const p2 = { x: 300, y: 390, squashed: false, vy: 0 };
    let golpeadoDePie = false;
    for (let i = 0; i < 90 && !golpeadoDePie; i++) {
        actualizarJefe(j2, p2, DT5, null);
        if (dardoGolpea(j2, p2)) golpeadoDePie = true;
    }
    assert.equal(golpeadoDePie, true, 'de pie la ráfaga normal da');
});

test('T5-05: los dardos escalón se clavan en la pared, son sólidos durante 6 s exactos, avisan a 1,5 s y desaparecen', () => {
    const j = crearJefe('capitan', ARENA_CAPITAN);
    const p = { x: 300, y: 390, squashed: false, vy: 0 };
    // avanzar hasta el inicio del ataque escalón (agenda 8.0 s)
    while (j.estado !== 'escalon') actualizarJefe(j, p, DT5, null);
    // avanzar 1.6 s del estado y comprobar los 4 dardos
    let avisos = 0, rotos = 0, clavas = 0;
    const tClavado = [];
    for (let i = 0; i < 60; i++) {
        actualizarJefe(j, p, DT5, null);
        for (const e of j.eventos) {
            if (e.tipo === 'escalonClava') { clavas++; tClavado.push(j.escalones.find((q) => q.estado === 'clavado' && q.t === 0)); }
            if (e.tipo === 'dardoEscalonAviso') avisos++;
            if (e.tipo === 'dardoEscalonRoto') rotos++;
        }
    }
    assert.equal(j.escalones.length, 4, '4 dardos escalón');
    assert.ok(j.escalones.every((e) => e.estado === 'clavado'), 'todos clavados tras el vuelo');
    assert.equal(clavas, 4, '4 impactos en la pared');
    assert.deepEqual(j.escalones.map((e) => e.y), CFG_CAPITAN.ESCALON_ALTURAS);
    assert.ok(j.escalones.every((e) => e.x === 620 - 28 && e.w === 28 && e.h === 8));
    // son sólidos solo mientras están clavados
    assert.equal(solidAtEscalones(j, 606, 340), true, 'se puede pisar el escalón de 338');
    assert.equal(solidAtEscalones(j, 606, 300), false, 'hueco entre escalones');
    assert.equal(solidAtEscalones(j, 560, 340), false, 'fuera del escalón');
    // un jugador se apoya encima del escalón (no cae)
    const sol = (x, y) => solidAtArena(ARENA_CAPITAN)(x, y) || solidAtEscalones(j, x, y);
    const q = createPlayer(606, 338);
    for (let f = 0; f < 20; f++) step(q, {}, sol);
    assert.equal(q.onGround, true, 'el jugador se apoya en el dardo escalón');
    assert.ok(Math.abs(q.y - 338) < 1.5, 'pies sobre el escalón: ' + q.y.toFixed(2));
    // duración exacta: un escalón clavado dura 6,0 s, avisa en los últimos 1,5 s y luego se rompe
    const j2 = crearJefe('capitan', ARENA_CAPITAN);
    j2.escalones = [{ x: 592, y: 338, w: 28, h: 8, estado: 'clavado', t: 0, vida: CFG_CAPITAN.ESCALON_DURACION, aviso: false }];
    const piso = { x: 300, y: 390, squashed: false, vy: 0 };
    avanzarCap(j2, piso, 4.4, null);
    assert.equal(j2.escalones.length, 1, 'a los 4,4 s sigue clavado');
    assert.equal(j2.escalones[0].aviso, false, 'aún sin aviso');
    const evAviso = avanzarCap(j2, piso, 0.2, null); // 4,6 s -> vida 1,4 < 1,5
    assert.equal(j2.escalones[0].aviso, true, 'avisa en los últimos 1,5 s');
    assert.ok(evAviso.some((e) => e.tipo === 'dardoEscalonAviso'), 'evento de aviso');
    const evQuieto = avanzarCap(j2, piso, 1.3, null); // 5,9 s -> sigue
    assert.equal(j2.escalones.length, 1, 'a los 5,9 s sigue clavado');
    assert.equal(evQuieto.some((e) => e.tipo === 'dardoEscalonRoto'), false, 'aún no se rompe');
    const evFin = avanzarCap(j2, piso, 0.2, null); // 6,1 s -> desaparece
    assert.ok(evFin.some((e) => e.tipo === 'dardoEscalonRoto'), 'evento de rotura');
    assert.equal(j2.escalones.length, 0, 'desaparece a los 6 s');
    assert.equal(solidAtEscalones(j2, 606, 340), false, 'ya no es sólido');
});

test('T5-07/T5-14: con los dardos escalón se sube 0 -> 1 -> 2 y se llega a la salida en menos de 3 s; 3 avances derrotan al Capitán', () => {
    const j = crearJefe('capitan', ARENA_CAPITAN);
    j.estado = 'sinAire'; j.estadoT = 0; // ventana Sin aire (3 s)
    escalonesClavados(j);
    const sol = (x, y) => solidAtArena(ARENA_CAPITAN)(x, y) || solidAtEscalones(j, x, y);
    const p = createPlayer(540, 390);
    let fase = 0, act = 0, wait = 0, air = false, frames = 0, tClimb = 0;
    const maxFrames = 100; // ~3.3 s
    for (let f = 0; f < maxFrames; f++) {
        let inp = {};
        if (fase === 0) { if (act === 0) { inp = { right: true }; act = 1; tClimb = f; } else { inp = { right: true, jump: act <= 12 }; act++; } }
        else if (fase === 1) {
            if (wait < 6) wait++;
            else if (act === 0) { act = 1; inp = { left: true, jump: true }; }
            else { inp = { left: true, jump: act <= 18 }; act++; }
        } else if (fase === 2) {
            if (wait < 6) wait++;
            else if (act === 0) { act = 1; inp = { left: true, jump: true }; }
            else { inp = { left: true, jump: act <= 18 }; act++; }
        }
        step(p, inp, sol);
        frames = f + 1;
        if (fase === 0) {
            if (!p.onGround) air = true;
            if (p.onGround && air) { assert.ok(p.y <= 339 && p.y > 332 && p.x >= 592 && p.x <= 620, 'pisa el dardo escalón: ' + p.x.toFixed(1) + ',' + p.y.toFixed(1)); fase = 1; act = 0; wait = 0; air = false; }
        } else if (fase === 1) {
            if (wait >= 6 && act > 0) {
                if (!p.onGround) air = true;
                if (p.onGround && air) { assert.ok(p.y <= 283 && p.y > 276 && p.x >= 390 && p.x <= 540, 'pisa la plataforma media: ' + p.x.toFixed(1) + ',' + p.y.toFixed(1)); fase = 2; act = 0; wait = 0; air = false; }
            }
        } else if (fase === 2) {
            if (wait >= 6 && act > 0) {
                if (!p.onGround) air = true;
                if (p.onGround && air) {
                    assert.ok(p.y <= 229 && p.y > 222 && p.x >= 320 && p.x <= 480, 'pisa la plataforma alta: ' + p.x.toFixed(1) + ',' + p.y.toFixed(1));
                    break;
                }
            }
        }
    }
    tClimb = frames / 30;
    assert.equal(fase, 2, 'completa la subida');
    assert.ok(tClimb <= 3.0, 'sube de nivel 0 a 2 en menos de 3 s: ' + tClimb.toFixed(2) + ' s');
    const z = ARENA_CAPITAN.salida;
    assert.ok(p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h, 'aterriza dentro de la zona de salida: ' + p.x.toFixed(1) + ',' + p.y.toFixed(1));
    // 3 avances: entrar en la salida 3 veces (con salir entre medias) derrota al Capitán
    const j2 = crearJefe('capitan', ARENA_CAPITAN);
    const inZ = { x: 400, y: 228, squashed: false, vy: 0 };
    const outZ = { x: 100, y: 390, squashed: false, vy: 0 };
    const evs = [];
    for (let k = 1; k <= 3; k++) {
        actualizarJefe(j2, inZ, DT5, null);
        for (const e of j2.eventos) evs.push(e);
        assert.equal(j2.avances, k, 'avance ' + k);
        assert.equal(j2.estado !== 'derrota', k < 3, 'derrota solo en el 3.er avance');
        if (k < 3) avanzarCap(j2, outZ, 0.1, null); // salir de la zona (no cuenta doble estando dentro)
    }
    assert.ok(evs.filter((e) => e.tipo === 'avance').length === 3, '3 eventos de avance');
    assert.ok(evs.some((e) => e.tipo === 'capitanDerrota'), 'evento de derrota');
    assert.equal(j2.estado, 'derrota');
    assert.equal(j2.victoria, false, 'la victoria llega al terminar la animación de derrota');
    // estando dentro de la zona no se encadenan avances
    const j3 = crearJefe('capitan', ARENA_CAPITAN);
    for (let i = 0; i < 30; i++) actualizarJefe(j3, inZ, DT5, null);
    assert.equal(j3.avances, 1, 'solo cuenta al entrar, no cada frame');
    // tras 2 s de derrota, victoria
    avanzarCap(j2, outZ, 2.0, null);
    assert.equal(j2.victoria, true);
});
