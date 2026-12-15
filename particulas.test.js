'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Part = require('./particulas.js');
const { crearSistema, limpiar, polvo, lineaVelocidad, estrellasOrbitales, chispasImpacto, astillas, actualizarParticulas, posicionEstrella, puntosEstrella } = Part;

const MEDIO = { rnd: () => 0.5 };

test('crearSistema y limpiar: sistema vacío y reiniciable', () => {
    const S = crearSistema();
    assert.deepEqual(S.items, []);
    polvo(S, 100, 200, { n: 3, rnd: () => 0.5 });
    assert.equal(S.items.length, 3);
    limpiar(S);
    assert.equal(S.items.length, 0);
    assert.equal(S.t, 0);
});

test('polvo: crea n partículas, crece, se desplaza y se desvanece sola', () => {
    const S = crearSistema();
    polvo(S, 100, 200, { n: 4, vx: 50, vy: 0, escala: 1, rnd: () => 0.5 });
    assert.equal(S.items.length, 4);
    const p = S.items[0];
    assert.equal(p.tipo, 'polvo');
    assert.equal(p.vida, 0);
    // con rnd 0.5: r=6.5, crece=16, vx=50, vy=-17, dur≈0.435
    const r0 = p.r, x0 = p.x;
    actualizarParticulas(S, 0.1);
    assert.ok(p.x > x0, 'se desplaza con vx');
    assert.ok(p.r > r0, 'el polvo crece');
    assert.ok(p.dur > 0.32 && p.dur < 0.55, 'duración en rango: ' + p.dur);
    assert.equal(actualizarParticulas(S, 1), 0, 'todo el polvo se elimina al agotarse');
    assert.equal(S.items.length, 0);
});

test('lineaVelocidad: sale hacia dirViento y caduca enseguida', () => {
    const S = crearSistema();
    const a = lineaVelocidad(S, 200, 300, -1, MEDIO);
    const b = lineaVelocidad(S, 200, 300, 1, MEDIO);
    assert.ok(a.vx < 0 && b.vx > 0, 'dirección del viento');
    const xa = a.x, xb = b.x;
    actualizarParticulas(S, 0.1);
    assert.ok(a.x < xa && b.x > xb);
    assert.ok(a.largo >= 22 && a.largo <= 56);
    actualizarParticulas(S, 0.5);
    assert.equal(S.items.length, 0, 'las líneas duran menos de 0.3 s');
});

test('estrellasOrbitales: orbitan alrededor del centro, siguen el ancla y se agotan', () => {
    const S = crearSistema();
    estrellasOrbitales(S, 400, 300, { n: 4, rx: 50, ry: 15, dur: 1.15, rnd: () => 0.5 });
    assert.equal(S.items.length, 4);
    for (const p of S.items) {
        assert.equal(p.tipo, 'estrella');
        const pos = posicionEstrella(p);
        assert.ok(Math.abs(pos.x - 400) <= 50.01, 'x dentro de la órbita');
        assert.ok(Math.abs(pos.y - 300) <= 15.01, 'y dentro de la órbita');
        assert.ok(pos.r > 0);
    }
    const p0 = S.items[0];
    const antes = posicionEstrella(p0);
    actualizarParticulas(S, 0.2);
    const despues = posicionEstrella(p0);
    assert.ok(Math.abs(antes.x - despues.x) > 1 || Math.abs(antes.y - despues.y) > 1, 'la estrella se mueve en la órbita');
    // con sigue=true el centro se pega al ancla (ej. la corona del rey)
    const S2 = crearSistema();
    estrellasOrbitales(S2, 100, 100, { n: 2, sigue: true, dx: 0, dy: -96, rnd: () => 0.5 });
    actualizarParticulas(S2, 0.1, { x: 720, y: 390 });
    assert.equal(S2.items[0].orbita.cx, 720);
    assert.equal(S2.items[0].orbita.cy, 390 - 96);
    // se agotan alrededor de 1.15 s
    actualizarParticulas(S, 1.0);
    assert.equal(S.items.length, 0);
});

test('chispasImpacto: salen hacia el centro, caen con gravedad y caducan', () => {
    const S = crearSistema();
    chispasImpacto(S, 740, 335, -1, { n: 6, rnd: () => 0.5 });
    assert.equal(S.items.length, 6);
    for (const p of S.items) {
        assert.equal(p.tipo, 'chispa');
        assert.ok(p.vx < 0, 'hacia el centro (izquierda)');
    }
    const p = S.items[0];
    const vy0 = p.vy;
    actualizarParticulas(S, 0.05);
    assert.ok(p.vy > vy0, 'la gravedad aumenta vy');
    actualizarParticulas(S, 0.6);
    assert.equal(S.items.length, 0);
});

test('astillas: saltan hacia el lado opuesto con gravedad y giro', () => {
    const S = crearSistema();
    astillas(S, 740, 350, 5, { dir: -1, rnd: () => 0.7 });
    assert.equal(S.items.length, 5);
    const p = S.items[0];
    assert.equal(p.tipo, 'astilla');
    assert.ok(p.vx < 0, 'salen hacia el centro');
    const vy0 = p.vy, rot0 = p.rot, x0 = p.x;
    actualizarParticulas(S, 0.1);
    assert.ok(p.vy > vy0, 'caen con gravedad');
    assert.ok(p.rot !== rot0, 'giran');
    assert.ok(p.x < x0, 'avanzan hacia el centro');
    actualizarParticulas(S, 1.0);
    assert.equal(S.items.length, 0);
});

test('puntosEstrella: 10 vértices alternando radio exterior e interior', () => {
    const pts = puntosEstrella(50, 60, 10, 0);
    assert.equal(pts.length, 10);
    const d = (p) => Math.hypot(p[0] - 50, p[1] - 60);
    assert.ok(Math.abs(d(pts[0]) - 10) < 1e-9, 'vértice exterior');
    assert.ok(Math.abs(d(pts[1]) - 4.6) < 1e-9, 'vértice interior');
    for (let k = 0; k < pts.length; k++) {
        const esperado = (k % 2 === 0) ? 10 : 4.6;
        assert.ok(Math.abs(d(pts[k]) - esperado) < 1e-9, 'vértice ' + k);
    }
});
