'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { ARENA_PRUEBA, TIPOS, crearJefe, actualizarJefe, tocaJefe, estadoJefe, solidAtArena } = require('./jefes.js');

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
