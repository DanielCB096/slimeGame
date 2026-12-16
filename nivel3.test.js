'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createPlayer, step } = require('./controller.js');

// Extrae los datos de NIVELES de escena.js para comprobar el nivel El Acantilado al Atardecer (índice 2).
const src = fs.readFileSync(path.join(__dirname, 'escena.js'), 'utf8');
const NIVELES = eval(src.match(/const NIVELES = (\[[\s\S]*?\n    \]);/)[1]);
const nivel = NIVELES[2];
const solidAt = (x, y) => nivel.solidos.some(([sx, sy, sw, sh]) => x >= sx && x <= sx + sw && y > sy && y <= sy + sh);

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

test('nivel 3 (El Acantilado al Atardecer): 30 estrellas, 2 banderas, Saltarín/Lanzadardos/rodillo y puerta de la torre', () => {
    assert.equal(nivel.nombre, 'El Acantilado al Atardecer');
    assert.equal(nivel.tema, 'acantilado');
    assert.equal(nivel.estrellas.length, 30);
    assert.equal(nivel.banderas.length, 2);
    assert.equal(nivel.estrellasGrandes.length, 1);
    const porTipo = {};
    for (const [t] of nivel.enemigos) porTipo[t] = (porTipo[t] || 0) + 1;
    assert.deepEqual(porTipo, { jumper: 4, spikes: 1, spear: 1, dart: 3, thrower: 1 }, '4 saltarines, 1 casco, 1 lancero, 3 lanzadardos y 1 lanzarrocas');
    assert.equal(nivel.rodillos.length, 1, 'la bajada con el rodillo serrado');
    assert.equal(nivel.huecos.length, 5);
    assert.equal(nivel.huecos.filter((h) => h[2]).length, 2, '2 hoyos con pinchos');
    assert.equal(nivel.trampas.length + nivel.pinchos.length + nivel.charcos.length + nivel.agua.length, 0);
    assert.equal(nivel.jefe, 'saltarin', 'la meta es la torre del Saltarín Mayor');
    assert.ok(nivel.jefeAviso && nivel.bocaTorre && nivel.caidaY);
    // banderas: orilla antes de la cornisa y meseta del rodillo
    assert.deepEqual(nivel.banderas, [{ x: 990, y: 390 }, { x: 2975, y: 390 }]);
    // ninguna estrella dentro de un bloque sólido
    for (const [x, y] of nivel.estrellas) assert.equal(solidAt(x, y), false, `estrella en sólido (${x},${y})`);
    for (const [x, y] of nivel.estrellasGrandes) assert.equal(solidAt(x, y), false, `estrella grande en sólido (${x},${y})`);
    // todos los enemigos tienen suelo bajo los pies
    for (const [t, x, y] of nivel.enemigos) assert.equal(solidAt(x, y + 2), true, `enemigo sin suelo: ${t} en (${x},${y})`);
});

test('nivel 3: los saltos obligatorios se alcanzan con la física del controlador', () => {
    const saltos = [
        // [borde de despegue, y, x mín, x máx, y objetivo, nombre, anticipación del salto (px antes del borde)]
        [560, 390, 600, 690, 345, 'salida de la cueva -> primera plataforma', 2],
        [690, 345, 720, 810, 315, 'plataforma 1 -> 2 sobre el hoyo', 2],
        [1020, 390, 1060, 1140, 360, 'orilla con bandera -> cornisa 1', 2],
        [1140, 360, 1180, 1310, 335, 'cornisa 1 -> cornisa 2 (sobre el casco)', 2],
        [1310, 335, 1350, 1430, 360, 'cornisa 2 -> cornisa 3', 2],
        [1830, 390, 1870, 2170, 365, 'roca del lancero -> plataforma larga del lanzadardos', 2],
        [2170, 365, 2210, 2300, 340, 'plataforma larga -> paso a la arena de los saltarines', 2],
        [2810, 390, 2845, 2925, 350, 'arena -> paso sobre el hoyo de pinchos', 2],
        [3500, 390, 3540, 3650, 348, 'meseta del rodillo -> subida a la torre 1', 2],
        [3650, 348, 3700, 3810, 310, 'subida 1 -> 2', 2],
        [3810, 310, 3850, 3970, 270, 'subida 2 -> 3', 2],
        [3970, 270, 4010, 4100, 250, 'subida 3 -> 4', 2],
        [4100, 250, 4120, 4640, 250, 'subida 4 -> atrio de la torre', 2]
    ];
    for (const [edgeX, y, x0, x1, ty, nombre, lead] of saltos) {
        const r = simularSalto(edgeX, y, lead);
        assert.ok(r.onGround && r.x >= x0 - 2 && r.x <= x1 + 2 && r.y <= ty + 1 && r.y >= ty - 8,
            `${nombre}: aterriza en x=${r.x.toFixed(1)}, y=${r.y.toFixed(1)} (esperado x ${x0}..${x1}, y≈${ty})`);
    }
});

test('nivel 3: los 4 saltarines tienen suelo y el lanzadardos dispara hacia la plataforma larga', () => {
    const jumpers = nivel.enemigos.filter(([t]) => t === 'jumper');
    assert.equal(jumpers.length, 4);
    // los dos primeros abren el nivel (tramo 1: salida de la cueva y plataforma ancha con el letrero)
    assert.deepEqual(jumpers.slice(0, 2).map(([, x, y]) => [x, y]), [[230, 390], [490, 390]]);
    for (const [, x, y] of jumpers) assert.equal(solidAt(x, y + 2), true, 'saltarín con suelo en (' + x + ',' + y + ')');
    // el resto flanquea la arena de la mesa y el atrio de la torre
    assert.deepEqual(jumpers.slice(2).map(([, x, y]) => [x, y]), [[2550, 390], [4230, 250]]);
    const darts = nivel.enemigos.filter(([t]) => t === 'dart');
    assert.equal(darts.length, 3);
    for (const [t, x, y, op] of darts) assert.ok(op && op.dir === -1, t + ' en ' + x + ' mira a la izquierda (hacia donde avanza el jugador)');
    // la plataforma larga del lanzadardos mide 300 px y el lanzadardos está en su extremo derecho
    assert.equal(nivel.solidos.some(([x, y, w]) => x === 1870 && y === 365 && w === 300), true);
    assert.equal(darts.some(([, x, y]) => x === 2120 && y === 365), true);
});

test('nivel 3: flujo nivel -> jefe -> siguiente nivel (Saltarín Mayor devuelve a El Bosque Sombrío)', () => {
    // la cadena de jefes del documento: 3.er jefe = Saltarín Mayor, y el nivel 4 = El Bosque Sombrío (Mundo 2)
    assert.equal(NIVELES.length, 11);
    assert.equal(NIVELES[2].jefe, 'saltarin');
    assert.equal(NIVELES[3].nombre, 'El Bosque Sombrío');
    assert.equal(NIVELES[4].nombre, 'La Cueva de la Marea Ácida');
    assert.equal(NIVELES[5].nombre, 'El Lago de Ácido');
    assert.equal(NIVELES[6].nombre, 'El Camino a la Fortaleza');
    assert.equal(NIVELES[7].nombre, 'El Interior de la Fortaleza');
    assert.equal(NIVELES[8].nombre, 'Las Torres y el Tejado');
    assert.equal(NIVELES[9].nombre, 'Cueva luminosa');
    assert.equal(NIVELES[10].nombre, 'Ruinas del atardecer');
    const i = 2;
    const volver = (i + 2 <= NIVELES.length) ? i + 2 : 1;
    assert.equal(volver, 4, 'al vencer al Saltarín Mayor se vuelve al mapa ?nivel=4');
    // ?nivel=N acepta 1..6 (NIVELES.length) y el 3 es el Acantilado
    assert.equal(src.includes('/[?&]nivel=(\\d+)/'), true);
    assert.equal(NIVELES[volver - 1].nombre, 'El Bosque Sombrío');
    // la función urlJefeNivel de escena.js usa jefe e historia=1
    assert.ok(src.includes('escenaJefe.html?jefe=${NIVELES[i].jefe}&historia=1&volver=${volver}'));
    // registros de enemigos válidos en enemies.js
    const enem = fs.readFileSync(path.join(__dirname, 'enemies.js'), 'utf8');
    for (const t of ['jumper', 'dart', 'thrower', 'spikes', 'spear']) assert.ok(enem.includes(`'${t}'`), 'enemies.js no conoce ' + t);
});
