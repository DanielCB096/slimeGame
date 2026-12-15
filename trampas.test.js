'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { T, crearTrampa, actualizarTrampa, tocaTrampa } = require('./trampas.js');

const DT = 1 / 30;
const piso = (x, y) => y > 100;
const jugador = (x, y = 100) => ({ x, y });
const avanzar = (t, p, n = 1, sol = piso) => { for (let i = 0; i < n; i++) actualizarTrampa(t, p, DT, sol); return t; };

test('la trampa solo se activa si pasas por debajo dentro de su radio', () => {
    const t = crearTrampa(100, 34);
    avanzar(t, jugador(200), 5);
    assert.equal(t.state, 'idle', 'lejos no se mueve');
    const arriba = { x: 100, y: 20 };
    avanzar(t, arriba, 5);
    assert.equal(t.state, 'idle', 'si el slime está por encima de la punta no se activa');
    avanzar(t, jugador(110), 1);
    assert.equal(t.state, 'shake');
    assert.equal(t.x, 100);
    assert.equal(t.y, 34);
});

test('avisa temblando ~0.45 s antes de caer', () => {
    const t = crearTrampa(100, 34);
    const p = jugador(100);
    avanzar(t, p, 1);
    assert.equal(t.state, 'shake');
    let ticks = 0;
    while (t.state === 'shake' && ticks < 60) { avanzar(t, p); ticks++; }
    assert.equal(t.state, 'fall');
    assert.ok(ticks >= 12 && ticks <= 14, `aviso de ~0.45 s (${ticks} ticks)`);
});

test('cae acelerando, choca contra el suelo, se rompe y reaparece colgada', () => {
    const t = crearTrampa(100, 34);
    const p = jugador(100);
    while (t.state !== 'fall') avanzar(t, p);
    const y0 = t.y;
    avanzar(t, p);
    const v1 = (t.y - y0) / DT;
    const y1 = t.y;
    avanzar(t, p);
    const v2 = (t.y - y1) / DT;
    assert.ok(v2 > v1, 'acelera al caer');
    let ticks = 0;
    while (t.state === 'fall' && ticks < 200) { avanzar(t, p); ticks++; }
    assert.equal(t.state, 'impact', 'al tocar el suelo queda el impacto');
    assert.ok(t.y >= 100 && t.y < 112, `aterriza sobre el suelo (y=${t.y})`);
    ticks = 0;
    while (t.state === 'impact' && ticks < 60) { avanzar(t, p); ticks++; }
    assert.equal(t.state, 'broken');
    assert.ok(ticks >= 8 && ticks <= 10, `escombros ~0.3 s (${ticks} ticks)`);
    let rota = 0;
    while (t.state === 'broken' && rota < 200) { avanzar(t, p, 1); rota++; }
    assert.equal(t.state, 'idle');
    assert.ok(rota >= 104 && rota <= 106, `reaparece a los ~3.5 s (${rota} ticks)`);
    assert.equal(t.y, t.homeY, 'vuelve arriba');
    assert.equal(t.vy, 0);
});

test('puede seguir cayendo hasta una plataforma intermedia', () => {
    const conPlataforma = (x, y) => y > 100 || (x >= 90 && x <= 110 && y > 60);
    const t = crearTrampa(100, 34);
    const p = jugador(100);
    p.y = 50; // el slime está por encima de la plataforma: no dispara desde aquí abajo
    // disparamos desde la posición bajo la trampa
    p.y = 100;
    while (t.state !== 'fall') avanzar(t, p, 1, conPlataforma);
    let ticks = 0;
    while (t.state === 'fall' && ticks < 200) { avanzar(t, p, 1, conPlataforma); ticks++; }
    assert.equal(t.state, 'impact');
    assert.ok(t.y >= 60 && t.y < 72, `se estrella en la plataforma (y=${t.y})`);
});

test('solo daña mientras cae y si el slime está en su vertical', () => {
    const t = crearTrampa(100, 34);
    const p = jugador(100, 100);
    assert.equal(tocaTrampa(t, p), false, 'colgada no daña');
    t.state = 'fall'; t.y = 100;
    assert.equal(tocaTrampa(t, p), true, 'cayendo encima del slime daña');
    assert.equal(tocaTrampa(t, jugador(140, 100)), false, 'a un lado no daña');
    t.y = 50;
    assert.equal(tocaTrampa(t, p), false, 'si la punta aún no lo alcanza, no daña');
    t.y = 100; t.state = 'impact';
    assert.equal(tocaTrampa(t, p), false, 'rota en el suelo ya no daña');
});

test('la piedra caedora usa la misma lógica con su alto propio', () => {
    const t = crearTrampa(100, 34, 'piedra');
    assert.equal(t.tipo, 'piedra');
    assert.equal(t.alto, 26);
    const p = jugador(100, 100);
    t.state = 'fall'; t.y = 100;
    assert.equal(tocaTrampa(t, p), true);
    t.y = 60; // la pelota (26 px) ya no alcanza al slime (cuerpo desde y=62)
    assert.equal(tocaTrampa(t, p), false);
    const est = crearTrampa(100, 34);
    assert.equal(est.tipo, 'estalactita');
    assert.equal(est.alto, T.ALTO);
});

test('tras reaparecer vuelve a activarse si el slime sigue debajo', () => {
    const t = crearTrampa(100, 34);
    const p = jugador(100, 100);
    while (t.state !== 'broken') avanzar(t, p);
    while (t.state === 'broken') avanzar(t, p);
    assert.equal(t.state, 'idle');
    avanzar(t, p);
    assert.equal(t.state, 'shake');
    assert.equal(t.y, t.homeY);
});
