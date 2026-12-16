'use strict';
// Pruebas de las mecánicas del Mundo 3 · Nivel 3 (Las Torres y el Tejado): ráfagas de viento.
const test = require('node:test');
const assert = require('node:assert/strict');
const { T, crearRafaga, crearRafagas, dentroRafaga, actualizarRafaga, actualizarRafagas, empujeEn } = require('./tejado.js');

const dt = 1 / 30;

test('ráfaga: ciclo aviso 0,9 s -> racha 1,5 s -> calma 1,6 s con eventos en cada cambio', () => {
    const r = crearRafaga(770, 960, 150, 415, -1, 0);
    assert.equal(r.estado, 'aviso');
    assert.equal(r.dir, -1);
    let t = 0, estados = [];
    for (let i = 0; i < 130; i++) {
        const ev = actualizarRafaga(r, dt);
        t += dt;
        if (ev) estados.push({ tipo: ev, t: +t.toFixed(2) });
    }
    // primer cambio aviso->racha a los ~0.9 s, racha->calma a los ~2.4 s, calma->aviso a los 4.0 s
    assert.equal(estados[0].tipo, 'racha');
    assert.ok(Math.abs(estados[0].t - T.AVISO) <= dt * 1.5, 'aviso dura 0,9 s: ' + estados[0].t);
    assert.equal(estados[1].tipo, 'calma');
    assert.ok(Math.abs(estados[1].t - (T.AVISO + T.RACHA)) <= dt * 2.5, 'racha dura 1,5 s: ' + estados[1].t);
    assert.equal(estados[2].tipo, 'aviso');
    assert.ok(Math.abs(estados[2].t - T.CICLO) <= dt * 3.5, 'ciclo de 4 s: ' + estados[2].t);
});

test('ráfaga: acepta desfase inicial y rangos invertidos; actualizarRafagas devuelve eventos', () => {
    const a = crearRafaga(100, 50, 150, 415, 1, 0.5);
    assert.deepEqual([a.x0, a.x1, a.dir], [50, 100, 1]);
    assert.equal(a.estado, 'aviso');
    assert.ok(Math.abs(a.t - 0.5) < 1e-9);
    const enRacha = crearRafaga(0, 100, 0, 200, -1, T.AVISO + 0.2);
    assert.equal(enRacha.estado, 'racha');
    const b = crearRafaga(0, 100, 0, 200, -1, T.AVISO + T.RACHA + 0.1);
    assert.equal(b.estado, 'calma');
    const rafagas = crearRafagas([[0, 100, 0, 200, -1, 0], [300, 400, 0, 200, 1, 2.3]]);
    const ev = actualizarRafagas(rafagas, 0.95);
    assert.equal(ev.length, 2, 'la 1.ª pasa a racha y la 2.ª pasa a calma');
    assert.deepEqual(ev.map((e) => e.tipo).sort(), ['calma', 'racha']);
});

test('ráfaga: solo empuja dentro del rectángulo y durante la racha, en la dirección configurada', () => {
    const r = crearRafaga(770, 960, 150, 415, -1, 0);
    // en aviso no empuja
    assert.equal(empujeEn([r], 850, 350), 0);
    // pasar a racha
    for (let i = 0; i < 28; i++) actualizarRafaga(r, dt); // 0.933 s
    assert.equal(r.estado, 'racha');
    assert.equal(empujeEn([r], 850, 350), -T.EMPUJE);
    assert.equal(empujeEn([r], 769, 350), 0, 'fuera del rectángulo por la izquierda');
    assert.equal(empujeEn([r], 961, 350), 0, 'fuera por la derecha');
    assert.equal(empujeEn([r], 850, 149), 0, 'por encima de la zona');
    assert.equal(empujeEn([r], 850, 416), 0, 'por debajo de la zona');
    assert.equal(dentroRafaga(r, 770, 150), true);
    // dos ráfagas superpuestas suman su empuje
    const r2 = crearRafaga(800, 900, 200, 400, 1, T.AVISO + 0.1);
    assert.equal(r2.estado, 'racha');
    assert.equal(empujeEn([r, r2], 850, 350), 0);
    assert.equal(empujeEn([r, r2], 780, 350), -T.EMPUJE);
    assert.equal(empujeEn([r2], 850, 350), T.EMPUJE);
    // en calma no empuja
    for (let i = 0; i < 50; i++) actualizarRafaga(r, dt);
    assert.equal(r.estado, 'calma');
    assert.equal(empujeEn([r], 850, 350), 0);
});
