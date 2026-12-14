'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { E, createEnemy, updateEnemy, touchResult } = require('./enemies.js');

const suelo = (x, y) => y >= 100;

test('el cuadrado rojo persigue, embiste de cerca y no se cae de la plataforma', () => {
    const e = createEnemy('spear', 200, 100);
    const p = { x: 240, y: 100, dashTime: 0 };
    updateEnemy(e, p, 1 / 30, suelo);
    assert.equal(e.charging, true);
    assert.ok(e.x > 200 && e.x < 200 + E.SPEAR_CHARGE / 30 + 1e-9);
    const borde = createEnemy('spear', 0, 100); // x=0: a la izquierda no hay suelo (x+14 <0... simulamos borde)
    const sinSuelo = () => false;
    updateEnemy(borde, { x: -100, y: 100, dashTime: 0 }, 1 / 30, sinSuelo);
    assert.equal(borde.x, 0);
});

test('al slime negro con picos no se le mata por encima', () => {
    const e = createEnemy('spikes', 100, 100);
    const p = { x: 100, y: 96, dashTime: 0 };
    assert.equal(touchResult(e, p, 120), 'damage');
    p.dashTime = 0.1;
    assert.equal(touchResult(e, p, 120), 'dash');
});

test('al cuadrado rojo se le pisa por encima y el dash lo atraviesa', () => {
    const e = createEnemy('spear', 100, 100);
    assert.equal(touchResult(e, { x: 100, y: 96, dashTime: 0 }, 120), 'stomp');
    assert.equal(touchResult(e, { x: 110, y: 100, dashTime: 0 }, 0), 'damage');
    assert.equal(touchResult(e, { x: 100, y: 100, dashTime: 0.1 }, 0), 'dash');
});

test('el lanzarrocas lanza una piedra en parábola cada dos segundos', () => {
    const e = createEnemy('thrower', 300, 100);
    const p = { x: 550, y: 100, dashTime: 0 };
    e.cooldown = 0;
    updateEnemy(e, p, 1 / 30, suelo);
    assert.equal(e.rocks.length, 1);
    assert.ok(e.rocks[0].vx > 0 && e.rocks[0].vy < 0, 'sale hacia el jugador y hacia arriba');
    updateEnemy(e, p, 1 / 30, suelo);
    assert.equal(e.rocks.length, 1);
});
