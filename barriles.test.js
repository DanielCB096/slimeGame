'use strict';
// Pruebas de las mecánicas del Mundo 3 · Nivel 2 (El Interior de la Fortaleza):
// vigías con catapulta y barriles rodantes que el caparazón de Tula rebota.
const test = require('node:test');
const assert = require('node:assert/strict');
const {
    B, crearVigia, crearVigias, veAlJugador, actualizarVigia, derrotarVigia,
    crearBarril, actualizarBarril, tocaBarril, rebotarBarril
} = require('./barriles.js');

const dt = 1 / 30;
const piso = (x, y) => y > 390 && y <= 450 && x >= 0 && x < 1500;

test('vigía: ve de frente en su planta, avisa 0,7 s, lanza y recarga 2,4 s', () => {
    const v = crearVigia(1200, 390, { dir: -1 });
    // de espaldas o en otra planta no lo ve
    assert.equal(veAlJugador(v, { x: 1400, y: 390 }), false, 'detrás no lo ve');
    assert.equal(veAlJugador(v, { x: 900, y: 300 }), false, 'en otra planta no lo ve');
    assert.equal(veAlJugador(v, { x: 1200 - B.VIGIA_RANGO - 20, y: 390 }), false, 'fuera de alcance');
    assert.equal(veAlJugador(v, { x: 900, y: 390 }), true);
    // reposo -> apunta
    const jugador = { x: 900, y: 390 };
    let ev = actualizarVigia(v, jugador, dt);
    assert.equal(ev.tipo, 'avisa');
    assert.equal(v.estado, 'apunta');
    // mantiene apuntado 0,7 s y lanza
    let lanzo = null, frames = 1;
    while (v.estado === 'apunta' && frames < 60) {
        ev = actualizarVigia(v, jugador, dt);
        frames++;
        if (ev && ev.tipo === 'lanza') lanzo = frames;
    }
    assert.ok(lanzo !== null, 'lanza tras el aviso');
    assert.ok(Math.abs((lanzo - 1) * dt - B.VIGIA_APUNTA) < dt * 1.5, 'aviso de 0,7 s: ' + (lanzo * dt).toFixed(2));
    assert.equal(v.estado, 'recarga');
    // recarga 2,4 s y vuelve a reposo
    let framesRecarga = 0;
    while (v.estado === 'recarga' && framesRecarga < 200) { actualizarVigia(v, jugador, dt); framesRecarga++; }
    assert.equal(v.estado, 'reposo');
    assert.ok(Math.abs(framesRecarga * dt - B.VIGIA_RECARGA) < dt * 1.5, 'recarga de 2,4 s: ' + (framesRecarga * dt).toFixed(2));
});

test('vigía: cancela el apuntado si el jugador sale de su vista o rango', () => {
    const v = crearVigia(1200, 390, { dir: -1 });
    const jugador = { x: 900, y: 390 };
    actualizarVigia(v, jugador, dt);
    assert.equal(v.estado, 'apunta');
    jugador.x = 1400; // pasa por detrás
    const ev = actualizarVigia(v, jugador, dt);
    assert.equal(ev.tipo, 'cancela');
    assert.equal(v.estado, 'reposo');
    // derrotado ya no hace nada
    assert.equal(derrotarVigia(v), true);
    assert.equal(derrotarVigia(v), false);
    assert.equal(actualizarVigia(v, { x: 1100, y: 390 }, dt), null);
    assert.equal(veAlJugador(v, { x: 1100, y: 390 }), false);
});

test('barril: rueda a 95 px/s, se rompe en pared, en borde sin suelo o al agotarse', () => {
    const b = crearBarril(1000, 390, -1);
    assert.equal(b.vx, -B.BARRIL_VEL);
    assert.equal(b.dir, -1);
    for (let i = 0; i < 30; i++) assert.equal(actualizarBarril(b, dt, piso), null);
    assert.ok(Math.abs(b.x - (1000 - B.BARRIL_VEL)) < 0.5, 'avanza 95 px en 1 s: ' + b.x.toFixed(1));
    assert.ok(Math.abs(b.giro - B.BARRIL_VEL) < 0.5, 'acumula giro para la animación');
    // pared en x=700: se rompe al llegar
    const conPared = (x, y) => piso(x, y) || (x >= 700 && x <= 720 && y > 318 && y <= 390);
    let ev = null, frames = 0;
    const w = crearBarril(750, 390, -1);
    while (!ev && frames < 200) { ev = actualizarBarril(w, dt, conPared); frames++; }
    assert.equal(ev, 'rompe');
    assert.equal(w.estado, 'roto');
    assert.ok(w.x <= 750 && w.x >= 715, 'se rompe contra la pared: ' + w.x.toFixed(1));
    // borde del suelo en x=0: se rompe antes de salir
    const v = crearBarril(80, 390, -1);
    ev = null; frames = 0;
    while (!ev && frames < 120) { ev = actualizarBarril(v, dt, piso); frames++; }
    assert.equal(ev, 'rompe', 'se rompe al acabarse el suelo');
    assert.ok(v.x >= 0, 'no se cae del mapa');
    // vida: a los 7 s se rompe aunque haya suelo de sobra
    const sueloLargo = (x, y) => y > 390 && y <= 450;
    const l = crearBarril(800, 390, 1);
    ev = null; frames = 0;
    while (!ev && frames < 400) { ev = actualizarBarril(l, dt, sueloLargo); frames++; }
    assert.equal(ev, 'rompe');
    assert.ok(Math.abs(frames * dt - B.BARRIL_VIDA) < 0.1, 'se agota a los 7 s: ' + (frames * dt).toFixed(2));
});

test('barril: choca con el jugador de pie, lo salta en el aire y el caparazón de Tula lo rebota', () => {
    const p = { x: 500, y: 390 };
    // de pie: choca al acercarse
    const b = crearBarril(560, 390, -1);
    let frames = 0;
    while (!tocaBarril(b, p, 38) && frames < 90) { actualizarBarril(b, dt, piso); frames++; }
    assert.ok(frames < 90, 'el barril alcanza al jugador');
    // saltando por encima (pies 30 px sobre el suelo): no choca cuando el barril pasa por debajo
    const b2 = crearBarril(520, 390, -1);
    let choqueSaltando = false;
    for (let i = 0; i < 40; i++) { actualizarBarril(b2, dt, piso); if (tocaBarril(b2, { x: 500, y: 360 }, 38)) choqueSaltando = true; }
    assert.equal(choqueSaltando, false, 'un salto normal libra el barril');
    // Tula en caparazón (alt 26) lo para de pie; rebota y vuelve hacia atrás
    const b3 = crearBarril(520, 390, -1);
    let choqueCaparazon = false;
    for (let i = 0; i < 40; i++) { actualizarBarril(b3, dt, piso); if (tocaBarril(b3, p, 26)) choqueCaparazon = true; }
    assert.equal(choqueCaparazon, true);
    const b4 = crearBarril(510, 390, -1);
    const vx0 = b4.vx;
    assert.equal(rebotarBarril(b4), true);
    assert.equal(b4.vx, -vx0);
    assert.equal(b4.dir, 1);
    assert.equal(b4.rebotado, true);
    // el rebote lo devuelve rodando y acaba rompiéndose al agotarse
    let ev = null;
    for (let i = 0; i < 240 && !ev; i++) ev = actualizarBarril(b4, dt, piso);
    assert.equal(ev, 'rompe');
    assert.equal(crearVigias([[100, 390, { dir: -1 }], [300, 390]]).length, 2);
});
