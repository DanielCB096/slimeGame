'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
    ARENA_PRUEBA, ARENA_LANCERO, CFG_LANCERO, TIPOS, crearJefe, actualizarJefe,
    tocaJefe, tocaPinchos, estadoJefe, infoJefe, solidAtArena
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

test('embestida: corre a 240 px/s, choca con la pared de pinchos, suma un golpe y rebota 30 px', () => {
    const j = crearJefe('lancero', ARENA_LANCERO);
    const pj = jugador(700);
    actualizarJefe(j, pj, DT, null, RNG_SIN_FINTA);
    avanzar(j, pj, 0.6, RNG_SIN_FINTA);
    assert.equal(j.estado, 'embestida');
    assert.equal(j.dir, 1);
    const x0 = j.x;
    const evEmb = avanzarEventos(j, pj, 10 * DT, RNG_SIN_FINTA);
    assert.ok(Math.abs((j.x - x0) - 240 * 10 * DT) < 0.01, 'velocidad de embestida');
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
    assert.ok(Math.abs((xv - j.x) - 55 * 0.5) < 2.0, 'a 55 px/s aprox.');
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
    assert.ok(Math.abs(j1.velEmbestida - 240) < 1e-9);
    const j2 = crearJefe('lancero', ARENA_LANCERO);
    j2.fase = 2; j2.golpes = 3; j2.vida = 2; j2.enojoHecho = true;
    actualizarJefe(j2, pj, DT, null, RNG_SIN_FINTA);
    avanzar(j2, pj, CFG_LANCERO.AVISO, RNG_SIN_FINTA);
    assert.equal(j2.estado, 'embestida');
    assert.ok(Math.abs(j2.velEmbestida - 240 * 1.10) < 1e-9);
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
    const xAviso = j.x;
    const ev = avanzarEventos(j, pj, CFG_LANCERO.AVISO, RNG_CON_FINTA);
    assert.ok(ev.some((e) => e.tipo === 'finta'));
    assert.equal(j.estado, 'finta');
    assert.equal(j.golpes, 3, 'la finta no suma golpes');
    // durante la finta no se mueve
    for (let k = 0; k < 26; k++) {
        actualizarJefe(j, pj, DT, null, RNG_CON_FINTA);
        assert.equal(j.estado, 'finta');
        assert.equal(j.x, xAviso);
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
