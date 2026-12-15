'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
    P, crearPinchos, actualizarPinchos, tocaPinchos,
    crearRodillo, actualizarRodillo, tocaRodillo,
    crearCharco, actualizarCharco, tocaCharco
} = require('./peligros.js');

const DT = 1 / 30;

test('los pinchos del suelo cumplen su ciclo y solo dañan cuando están fuera', () => {
    const p = crearPinchos(100, 100, 0.5);
    let t = 0;
    while (p.state === 'oculto' && t < 60) { actualizarPinchos(p, DT); t++; }
    assert.equal(p.state, 'aviso');
    assert.ok(t >= 15 && t <= 16, `espera inicial de ~0.5 s (${t} ticks)`);
    let aviso = 0;
    while (p.state === 'aviso' && aviso < 40) { actualizarPinchos(p, DT); aviso++; }
    assert.equal(p.state, 'activo');
    assert.ok(aviso >= 10 && aviso <= 11, `aviso de ~0.35 s (${aviso} ticks)`);
    let activo = 0;
    while (p.state === 'activo' && activo < 80) { actualizarPinchos(p, DT); activo++; }
    assert.equal(p.state, 'guardando');
    assert.ok(activo >= 32 && activo <= 34, `activo de ~1.1 s (${activo} ticks)`);
    let guarda = 0;
    while (p.state === 'guardando' && guarda < 30) { actualizarPinchos(p, DT); guarda++; }
    assert.equal(p.state, 'oculto');
    assert.ok(guarda >= 4 && guarda <= 5, `recogida de ~0.15 s (${guarda} ticks)`);
    let oculto = 0;
    while (p.state === 'oculto' && oculto < 100) { actualizarPinchos(p, DT); oculto++; }
    assert.equal(p.state, 'aviso');
    assert.ok(oculto >= 47 && oculto <= 49, `oculto de ~1.6 s (${oculto} ticks)`);
});

test('los pinchos dañan de pie o al caer encima, no recogidos ni saltando por encima', () => {
    const p = crearPinchos(100, 100, 0);
    const dePie = { x: 100, y: 100 };
    assert.equal(tocaPinchos(p, dePie), false, 'ocultos no dañan');
    p.state = 'aviso';
    assert.equal(tocaPinchos(p, dePie), false, 'en aviso todavía no dañan');
    p.state = 'activo';
    assert.equal(tocaPinchos(p, dePie), true, 'de pie sobre ellos dañan');
    assert.equal(tocaPinchos(p, { x: 118, y: 100 }), true, 'borde del área');
    assert.equal(tocaPinchos(p, { x: 125, y: 100 }), false, 'a un lado no dañan');
    assert.equal(tocaPinchos(p, { x: 100, y: 69 }), false, 'saltando por encima no dañan');
    assert.equal(tocaPinchos(p, { x: 100, y: 78 }), true, 'al caer sobre las puntas dañan');
    assert.equal(tocaPinchos(p, { x: 100, y: 40 }), false, 'en una plataforma alta no dañan');
});

test('el rodillo serrado va y viene dentro de sus límites y gira al avanzar', () => {
    const r = crearRodillo(150, 100, { minX: 100, maxX: 200, dir: 1, vel: 60 });
    const x0 = r.x;
    actualizarRodillo(r, DT, () => true);
    assert.ok(r.x > x0 && Math.abs(r.x - (x0 + 60 * DT)) < 1e-9);
    assert.ok(r.giro > 0, 'acumula giro para la animación');
    for (let i = 0; i < 40; i++) actualizarRodillo(r, DT, () => true);
    assert.equal(r.dir, -1, 'al llegar al tope derecho regresa');
    assert.ok(r.x <= 200 && r.x >= 100);
    for (let i = 0; i < 80; i++) actualizarRodillo(r, DT, () => true);
    assert.equal(r.dir, 1, 'al llegar al tope izquierdo vuelve a girar');
    assert.ok(r.x >= 100 && r.x <= 200, `no se sale de sus límites (x=${r.x})`);
});

test('el rodillo serrado no se cae de la plataforma aunque no tenga límites', () => {
    // plataforma de x=50 a x=170 con superficie en y=100
    const plataforma = (x, y) => y > 100 && x >= 50 && x <= 170;
    const r = crearRodillo(140, 100, { dir: 1, vel: 90 });
    for (let i = 0; i < 120; i++) {
        actualizarRodillo(r, DT, plataforma);
        assert.ok(r.x >= 50 && r.x <= 170, `sigue sobre la plataforma (x=${r.x})`);
    }
    assert.ok(r.dir === -1 || r.x < 160, 'da la vuelta antes del borde');
});

test('el rodillo daña al tocarlo y se puede saltar por encima', () => {
    const r = crearRodillo(100, 100);
    r.x = 100;
    assert.equal(tocaRodillo(r, { x: 100, y: 100 }), true, 'de pie en su camino daña');
    assert.equal(tocaRodillo(r, { x: 100, y: 65 }), false, 'saltando alto no daña');
    assert.equal(tocaRodillo(r, { x: 140, y: 100 }), false, 'a un lado no daña');
});

test('el charco ácido daña al tocarlo, se salta y suelta burbujas', () => {
    const c = crearCharco(100, 100);
    assert.equal(tocaCharco(c, { x: 100, y: 100 }), true, 'de pie en el charco daña');
    assert.equal(tocaCharco(c, { x: 118, y: 100 }), true, 'cerca del borde daña');
    assert.equal(tocaCharco(c, { x: 125, y: 100 }), false, 'fuera del charco no');
    assert.equal(tocaCharco(c, { x: 100, y: 80 }), false, 'saltando por encima no daña');
    assert.equal(tocaCharco(c, { x: 100, y: 90 }), true, 'al caer dentro daña');
    c.burbuja = 0.01;
    assert.equal(actualizarCharco(c, 0.05), true, 'toca burbujear');
    assert.ok(c.burbuja > 0.5);
    assert.equal(actualizarCharco(c, 0.05), false, 'no burbujea cada tick');
});
