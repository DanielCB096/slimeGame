'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { C, createPlayer, step } = require('./controller.js');
const { crearTablas, solidAtTablas, actualizarTablas } = require('./puente.js');

// Extrae los datos de NIVELES de escena.js para comprobar el nivel Colinas de la Pradera (índice 1).
const src = fs.readFileSync(path.join(__dirname, 'escena.js'), 'utf8');
const NIVELES = eval(src.match(/const NIVELES = (\[[\s\S]*?\n    \]);/)[1]);
const nivel = NIVELES[1];
const solidAt = (x, y) => nivel.solidos.some(([sx, sy, sw, sh]) => x >= sx && x <= sx + sw && y > sy && y <= sy + sh);
// suelo + tablas del puente (para simular el cruce)
const solidConTablas = (tablas) => (x, y) => solidAt(x, y) || solidAtTablas(tablas, x, y);

function simularSalto(edgeX, y, lead = 2) {
    const p = createPlayer(edgeX - 70, y);
    let salto = false;
    for (let f = 0; f < 240; f++) {
        const jump = p.onGround ? p.x >= edgeX - lead : true;
        step(p, { right: true, jump }, solidAt);
        if (p.vy < -100) salto = true;
        if (salto && p.onGround) break;
    }
    return { x: p.x, y: p.y, onGround: p.onGround };
}

test('nivel 2 (Colinas de la Pradera): 30 estrellas, 2 banderas, 6 enemigos contados y 2 piedras caedoras', () => {
    assert.equal(nivel.nombre, 'Colinas de la Pradera');
    assert.equal(nivel.tema, 'colinas');
    assert.equal(nivel.estrellas.length, 30);
    assert.equal(nivel.banderas.length, 2);
    assert.equal(nivel.estrellasGrandes.length, 1, 'secreto tras los cristales');
    assert.equal(nivel.puente.length, 8, 'puente de 8 tablas frágiles de 40 px');
    const porTipo = {};
    for (const [t] of nivel.enemigos) porTipo[t] = (porTipo[t] || 0) + 1;
    assert.deepEqual(porTipo, { spikes: 1, spear: 2, thrower: 3 }, '1 casco, 2 lanceros y 3 lanzarrocas');
    assert.deepEqual(nivel.trampas.map(([t]) => t), ['piedra', 'piedra'], '2 piedras caedoras');
    assert.equal(nivel.huecos.length, 4);
    assert.equal(nivel.huecos.filter((h) => h[2]).length, 3, '3 hoyos con pinchos; el del puente es barranco abierto');
    assert.equal(nivel.pinchos.length + nivel.rodillos.length + nivel.charcos.length, 0);
    assert.ok(nivel.bocaCueva && nivel.cuevita && nivel.caidaY);
    assert.equal(nivel.cuevita.x0, 3000);
    // banderas: una antes del puente y otra a la entrada de la cuevita
    assert.deepEqual(nivel.banderas, [{ x: 1320, y: 390 }, { x: 3010, y: 390 }]);
    // ninguna estrella dentro de un bloque sólido
    for (const [x, y] of nivel.estrellas) assert.equal(solidAt(x, y), false, `estrella en sólido (${x},${y})`);
    for (const [x, y] of nivel.estrellasGrandes) assert.equal(solidAt(x, y), false, `estrella grande en sólido (${x},${y})`);
});

test('nivel 2: los saltos obligatorios se alcanzan con la física del controlador', () => {
    const saltos = [
        // [borde de despegue, y, x mín, x máx, y objetivo, nombre, anticipación del salto (px antes del borde)]
        [600, 390, 610, 710, 336, 'colinas -> primera plataforma sobre el hoyo', 20],
        [710, 336, 770, 870, 300, 'plataforma 1 -> 2 sobre el hoyo', 8],
        [870, 300, 930, 1040, 262, 'plataforma 2 -> 3 sobre el hoyo', 8],
        [1920, 390, 1940, 2380, 390, 'orilla del lancero -> arena de los lanzarrocas', 2],
        [2380, 390, 2444, 3060, 390, 'salto del hueco de 64 con pinchos', 2],
        [3660, 390, 3724, 3824, 348, 'salida de la cuevita -> ladera', 8],
        [3824, 348, 3864, 3964, 308, 'ladera 1 -> 2', 8],
        [3964, 308, 4004, 4104, 268, 'ladera 2 -> 3', 8],
        [4104, 268, 4140, 4620, 250, 'ladera 3 -> atrio de la cueva grande', 8]
    ];
    for (const [edgeX, y, x0, x1, ty, nombre, lead] of saltos) {
        const r = simularSalto(edgeX, y, lead);
        assert.ok(r.onGround && r.x >= x0 - 2 && r.x <= x1 + 2 && r.y <= ty + 1 && r.y >= ty - 8,
            `${nombre}: aterriza en x=${r.x.toFixed(1)}, y=${r.y.toFixed(1)} (esperado x ${x0}..${x1}, y≈${ty})`);
    }
});

test('nivel 2: el puente de tablas se cruza corriendo y se hunde si te quedas parado encima', () => {
    // A) cruzar corriendo de izquierda a derecha: cada tabla aguanta 0.5 s y el slime va pasando
    const tablas = crearTablas(nivel.puente);
    const sol = solidConTablas(tablas);
    const p = createPlayer(1300, 390);
    let avisos = 0, caidas = 0, cruzo = false;
    for (let f = 0; f < 200; f++) {
        step(p, { right: true }, sol);
        const evs = actualizarTablas(tablas, p, C.DT);
        for (const e of evs) { if (e.tipo === 'aviso') avisos++; else if (e.tipo === 'cae') caidas++; }
        if (p.x >= 1700 && p.onGround) { cruzo = true; break; }
    }
    assert.equal(cruzo, true, `el slime cruza el puente corriendo (x=${p.x.toFixed(1)}, y=${p.y.toFixed(1)})`);
    assert.ok(p.y <= 394 && p.y >= 385, 'llega al otro lado a la altura del suelo (y≈390): ' + p.y.toFixed(1));
    assert.ok(avisos >= 4, 'varias tablas crujen al pisarlas: ' + avisos);
    assert.ok(caidas >= 3, 'las tablas pisadas se caen detrás: ' + caidas);

    // B) quedarse parado sobre una tabla: a los 0.5 s se cae y el slime cae con ella
    const tablas2 = crearTablas(nivel.puente);
    const sol2 = solidConTablas(tablas2);
    const q = createPlayer(1385, 390);
    const y0 = q.y;
    let seCayo = false;
    for (let f = 0; f < 40; f++) {
        step(q, {}, sol2);
        for (const e of actualizarTablas(tablas2, q, C.DT)) if (e.tipo === 'cae') seCayo = true;
    }
    assert.equal(seCayo, true, 'la tabla se cae a los ~0.5 s');
    assert.ok(q.y > y0 + 20, 'el slime cae al vacío si se queda quieto encima: y=' + q.y.toFixed(1));
    assert.equal(solidAtTablas(tablas2, 1385, 396), false, 'la tabla ya no es sólida');
});

test('nivel 2: solo cae la tabla pisada y al reaparecer se reinician todas', () => {
    const tablas = crearTablas(nivel.puente);
    for (let i = 0; i < 55; i++) actualizarTablas(tablas, { x: 1385, y: 390, onGround: true }, C.DT);
    assert.equal(tablas[0].estado, 'fuera', 'la tabla pisada (1360..1400) cae y desaparece');
    assert.equal(tablas[1].estado, 'firme', 'las demás siguen firmes');
    assert.equal(tablas[7].estado, 'firme');
    const nuevas = crearTablas(nivel.puente);
    assert.equal(nuevas.length, 8);
    assert.equal(nuevas.every((t) => t.estado === 'firme'), true);
    assert.equal(solidAtTablas(nuevas, 1385, 396), true);
});
