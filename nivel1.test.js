'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createPlayer, step } = require('./controller.js');

// Extrae los datos de NIVELES de escena.js para comprobar el diseño del nivel 1.
const src = fs.readFileSync(path.join(__dirname, 'escena.js'), 'utf8');
const NIVELES = eval(src.match(/const NIVELES = (\[[\s\S]*?\n    \]);/)[1]);
const nivel = NIVELES[0];
const solidAt = (x, y) => nivel.solidos.some(([sx, sy, sw, sh]) => x >= sx && x <= sx + sw && y > sy && y <= sy + sh);

function simular(edgeX, y, opts = {}) {
    const p = createPlayer(edgeX - 70, y);
    let salto = false;
    const hit = new Set();
    let dashHecho = false;
    for (let f = 0; f < 200; f++) {
        const jump = p.onGround ? p.x >= edgeX - 2 : true;
        const dash = opts.dashX !== undefined && !dashHecho && p.x >= opts.dashX;
        if (dash) dashHecho = true;
        step(p, { right: true, jump, dash }, solidAt);
        if (p.vy < -100) salto = true;
        for (let i = 0; i < nivel.estrellas.length; i++) {
            const [sx, sy] = nivel.estrellas[i];
            if (Math.hypot(sx - p.x, sy - (p.y - 22)) < 24) hit.add(i);
        }
        if (salto && p.onGround) break;
    }
    return { x: p.x, y: p.y, onGround: p.onGround, hit };
}

test('nivel 1: 30 estrellas, 2 banderas, 2 lanceros y 1 casco de punta; sin otras trampas', () => {
    assert.equal(nivel.nombre, 'Pradera');
    assert.equal(nivel.estrellas.length, 30);
    assert.equal(nivel.banderas.length, 2);
    assert.equal(nivel.estrellasGrandes.length, 1);
    assert.equal(nivel.enemigos.length, 3);
    assert.deepEqual(nivel.enemigos.map(([t]) => t), ['spear', 'spikes', 'spear']);
    assert.equal(nivel.trampas.length, 0);
    assert.equal(nivel.pinchos.length, 0);
    assert.equal(nivel.rodillos.length, 0);
    assert.equal(nivel.charcos.length, 0);
    assert.equal(nivel.huecos.length, 3);
    assert.equal(nivel.huecos.filter((h) => h[2]).length, 2, 'dos hoyos con pinchos');
    assert.equal(nivel.agua.length, 1, 'río con puente');
    assert.ok(nivel.solidos.some((s) => s[4] === 'madera'), 'puente de madera');
    assert.equal(nivel.letreros.length, 6);
    assert.ok(nivel.castillo && nivel.sinCueva && nivel.caidaY);
    // ninguna estrella dentro de un bloque sólido
    for (const [x, y] of nivel.estrellas) assert.equal(solidAt(x, y), false, `estrella en sólido (${x},${y})`);
});

test('nivel 1: los saltos obligatorios se alcanzan con la física del controlador', () => {
    const saltos = [
        // [borde de despegue, y, x mín, x máx, y objetivo, nombre]
        [720, 335, 775, 885, 295, 'P2A -> P2B'],
        [885, 295, 940, 1040, 335, 'P2B -> P2C'],
        [1460, 390, 1510, 1690, 350, 'banco -> puente'],
        [1690, 350, 1740, 2220, 390, 'puente -> banco derecho'],
        [2370, 340, 2425, 2585, 300, 'S1 -> S2 (Casco)'],
        [2585, 300, 2640, 2770, 240, 'S2 -> plataforma alta opcional'],
        [3615, 335, 3665, 3925, 285, 'T1 -> T2 (Lancero)'],
        [3925, 285, 3975, 4105, 245, 'T2 -> T3'],
        [4105, 245, 4155, 4275, 290, 'T3 -> T4'],
        [4275, 290, 4325, 4445, 255, 'T4 -> T5'],
        [4445, 255, 4495, 4855, 260, 'T5 -> atrio del castillo']
    ];
    for (const [edgeX, y, x0, x1, ty, nombre] of saltos) {
        const r = simular(edgeX, y);
        assert.ok(r.onGround && r.x >= x0 && r.x <= x1 + 2 && r.y <= ty + 1 && r.y >= ty - 8,
            `${nombre}: aterriza en x=${r.x.toFixed(1)}, y=${r.y.toFixed(1)} (esperado x ${x0}..${x1}, y≈${ty})`);
    }
});

test('nivel 1: los arcos de estrellas se recogen con el salto correcto', () => {
    const arcos = [
        [720, 335, [5, 9], 'arco del tramo 2'],
        [1915, 390, [10, 13], 'arco sobre el primer Lancero'],
        [2770, 390, [17, 21], 'arco sobre el hoyo de pinchos'],
        [4445, 255, [25, 29], 'último arco hacia la meta']
    ];
    for (const [edgeX, y, rango, nombre] of arcos) {
        const r = simular(edgeX, y);
        for (let i = rango[0]; i <= rango[1]; i++) assert.ok(r.hit.has(i), `${nombre}: falta la estrella ${i}`);
    }
});

test('nivel 1: las 3 estrellas del hueco ancho solo se recogen con dash', () => {
    const sinDash = simular(3010, 330);
    assert.equal([22, 23, 24].filter((i) => sinDash.hit.has(i)).length, 0, 'sin dash no se recoge ninguna');
    const conDash = simular(3010, 330, { dashX: 3060 });
    assert.equal([22, 23, 24].filter((i) => conDash.hit.has(i)).length, 3, 'con dash se recogen las 3');
    assert.ok(conDash.onGround && conDash.x >= 3115 && conDash.x <= 3217 && Math.abs(conDash.y - 330) < 8, 'el dash permite aterrizar en la plataforma lejana');
});
