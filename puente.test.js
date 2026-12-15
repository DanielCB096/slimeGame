'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { P, crearTabla, crearTablas, esSolida, solidAtTablas, jugadorEncima, actualizarTablas } = require('./puente.js');

const DT = 1 / 30;
const jugador = (x, y = 390, onGround = true) => ({ x, y, onGround });

test('crearTablas: tablas firmes y sólidas en su borde superior', () => {
    const tablas = crearTablas([[100, 390, 50], [150, 390, 50]]);
    assert.equal(tablas.length, 2);
    assert.equal(esSolida(tablas[0]), true);
    assert.equal(solidAtTablas(tablas, 120, 390), false, 'justo en la superficie no colisiona (como el suelo)');
    assert.equal(solidAtTablas(tablas, 120, 396), true, 'por debajo de la superficie sí es sólida');
    assert.equal(solidAtTablas(tablas, 220, 396), false, 'fuera del ancho no');
    assert.equal(jugadorEncima(tablas[0], jugador(120)), true);
    assert.equal(jugadorEncima(tablas[0], jugador(220)), false);
    assert.equal(jugadorEncima(tablas[0], jugador(120, 390, false)), false, 'en el aire no la pisa');
});

test('pisar una tabla la marca en aviso 0.5 s y luego se cae y deja de ser sólida', () => {
    const tablas = crearTablas([[100, 390, 50], [150, 390, 50]]);
    const p = jugador(120);
    let ev = actualizarTablas(tablas, p, DT);
    assert.equal(ev.length, 1);
    assert.equal(ev[0].tipo, 'aviso');
    assert.equal(tablas[0].estado, 'aviso');
    assert.equal(tablas[1].estado, 'firme', 'la otra tabla no se entera');
    // a los 0.4 s aún aguanta (sólida)
    for (let i = 0; i < 11; i++) actualizarTablas(tablas, p, DT);
    assert.equal(tablas[0].estado, 'aviso');
    assert.equal(solidAtTablas(tablas, 120, 396), true);
    // al pasar 0.5 s cae y emite evento
    const ev2 = [];
    for (let i = 0; i < 6; i++) ev2.push(...actualizarTablas(tablas, p, DT));
    assert.ok(ev2.some((e) => e.tipo === 'cae'));
    assert.equal(tablas[0].estado, 'cae');
    assert.equal(solidAtTablas(tablas, 120, 396), false, 'ya no es sólida');
    assert.equal(esSolida(tablas[0]), false);
    // sigue cayendo y desaparece
    const caida0 = tablas[0].caida;
    for (let i = 0; i < 4; i++) actualizarTablas(tablas, p, DT);
    assert.ok(tablas[0].caida > caida0, 'la tabla cae hacia abajo');
    for (let i = 0; i < 40; i++) actualizarTablas(tablas, p, DT);
    assert.equal(tablas[0].estado, 'fuera');
});

test('las tablas se reinician creando otras nuevas (reaparecer o recargar nivel)', () => {
    const tablas = crearTablas([[100, 390, 50]]);
    const p = jugador(120);
    for (let i = 0; i < 30; i++) actualizarTablas(tablas, p, DT);
    assert.equal(esSolida(tablas[0]), false);
    const nuevas = crearTablas([[100, 390, 50]]);
    assert.equal(nuevas[0].estado, 'firme');
    assert.equal(esSolida(nuevas[0]), true);
    assert.equal(P.AVISO, 0.5);
});
