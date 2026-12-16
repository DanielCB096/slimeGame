'use strict';
// Pruebas del nivel 8 (Mundo 3 · Nivel 2): El Interior de la Fortaleza.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { C, createPlayer, step } = require('./controller.js');
const Enem = require('./enemies.js');
const Fort = require('./fortaleza.js');
const Barriles = require('./barriles.js');

const src = fs.readFileSync(path.join(__dirname, 'escena.js'), 'utf8');
const NIVELES = eval(src.match(/const NIVELES = (\[[\s\S]*?\]);\r?\n    let nivelIdx/)[1]);
const nivel = NIVELES[7];
const solidAt = (x, y) => nivel.solidos.some(([sx, sy, sw, sh]) => x >= sx && x <= sx + sw && y > sy && y <= sy + sh);

test('nivel 8 (El Interior de la Fortaleza): 30 estrellas, 2 banderas, 6 vigías, pared de dardos, 3 redes, bodega y salida a las torres', () => {
    assert.equal(nivel.nombre, 'El Interior de la Fortaleza');
    assert.equal(nivel.tema, 'fortaleza');
    assert.equal(nivel.ancho, 6000);
    assert.equal(nivel.bocaTorres, true);
    assert.equal(nivel.estrellas.length, 30);
    assert.deepEqual(nivel.banderas, [{ x: 1380, y: 300 }, { x: 2518, y: 318 }]);
    assert.equal(nivel.estrellasGrandes.length, 1, 'secreto de la bodega');
    assert.equal(nivel.redes.length, 3, '3 redes trampa');
    assert.deepEqual(nivel.redes, [[3360, 348], [3640, 348], [3920, 348]]);
    assert.equal(nivel.vigias.length, 6, '6 vigías con catapulta');
    assert.equal(nivel.charcos.length, 1);
    assert.equal(nivel.huecos.length, 5, '5 huecos entre tramos');
    const porTipo = {};
    for (const [t] of nivel.enemigos) porTipo[t] = (porTipo[t] || 0) + 1;
    assert.deepEqual(porTipo, { dart: 1, spear: 1 }, '1 lanzadardos (pared de dardos) y 1 lancero (salida)');
    // la pared de dardos
    assert.ok(nivel.solidos.some(([x, y, w, h]) => x === 2500 && y === 318 && w === 36 && h === 72), 'pared de dardos');
    // bodega: estantes y salida
    assert.ok(nivel.solidos.some(([x, y, w]) => x === 4450 && y === 332 && w === 120));
    assert.ok(nivel.solidos.some(([x, y, w]) => x === 4620 && y === 286 && w === 110));
    assert.ok(nivel.solidos.some(([x, y, w]) => x === 4870 && y === 332 && w === 130));
    assert.ok(nivel.solidos.some(([x, y, w]) => x === 5030 && y === 280 && w === 100));
    assert.equal(nivel.trampas.length + nivel.pinchos.length + nivel.rodillos.length + nivel.agua.length + nivel.lianas.length, 0);
    // nada dentro de sólidos
    for (const [x, y] of nivel.estrellas) assert.equal(solidAt(x, y), false, `estrella en sólido (${x},${y})`);
    for (const [x, y] of nivel.estrellasGrandes) assert.equal(solidAt(x, y), false, `estrella grande en sólido (${x},${y})`);
    for (const [t, x, y] of nivel.enemigos) assert.equal(solidAt(x, y + 2), true, `enemigo sin suelo: ${t} en (${x},${y})`);
    for (const [x, y] of nivel.vigias) assert.equal(solidAt(x, y + 2), true, `vigía sin suelo en (${x},${y})`);
    for (const [x, y] of nivel.redes) assert.equal(solidAt(x, y + 44), true, `red sin suelo en (${x},${y})`);
    for (const b of nivel.banderas) assert.equal(solidAt(b.x, b.y + 2), true);
    assert.equal(solidAt(nivel.charcos[0][0], 392), true, 'charco sobre el suelo');
    // cada vigía mira hacia donde avanza el jugador (a la izquierda) y está lejos de los bordes de su suelo
    for (const [x, y, opt] of nivel.vigias) {
        assert.equal(opt.dir, -1);
        assert.equal(solidAt(x - 120, y + 2), true, 'suelo a la izquierda del vigía en ' + x);
    }
});

function saltarA(startX, startY, bordeX, yObj, x0, x1) {
    for (let lead = 0; lead <= 76; lead += 2) {
        const p = createPlayer(startX, startY);
        let salto = false;
        for (let f = 0; f < 180; f++) {
            const jump = p.onGround ? p.x >= bordeX - lead : true;
            step(p, { right: true, jump }, solidAt);
            if (p.vy < -100) salto = true;
            if (salto && p.onGround) break;
        }
        if (salto && p.onGround && Math.abs(p.y - yObj) < 8 && p.x >= x0 - 2 && p.x <= x1 + 2) return { p, lead };
    }
    return null;
}

test('nivel 8: los huecos y los estantes de la bodega se alcanzan con la física del controlador', () => {
    const saltos = [
        // [borde, y, x mín, x máx, y objetivo, nombre, x inicial]
        [900, 390, 960, 1050, 390, 'entrada -> galería', 820],
        [1500, 390, 1560, 1650, 390, 'galería 1 -> galería 2', 1420],
        [2120, 390, 2180, 2270, 390, 'galería 2 -> pared de dardos', 2040],
        [3060, 390, 3120, 3210, 390, 'pared de dardos -> pasillo de redes', 2980],
        [4280, 390, 4340, 4430, 390, 'pasillo -> bodega', 4200]
    ];
    for (const [edgeX, y, x0, x1, ty, nombre, startX] of saltos) {
        const r = saltarA(startX, y, edgeX, ty, x0, x1);
        assert.ok(r, `${nombre}: no se alcanza`);
    }
    // estantes de la bodega
    const estantes = [
        [4370, 390, 4450, 332, 4450, 4570, 'suelo -> estante A'],
        [4520, 332, 4620, 286, 4620, 4730, 'estante A -> estante B'],
        [4800, 390, 4870, 332, 4870, 5000, 'suelo -> estante C'],
        [4930, 332, 5030, 280, 5030, 5130, 'estante C -> estante D']
    ];
    for (const [sx, sy, borde, ty, x0, x1, nombre] of estantes) {
        const r = saltarA(sx, sy, borde, ty, x0, x1);
        assert.ok(r, `${nombre}: no se alcanza`);
    }
    // la estrella grande secreta se recoge saltando desde el estante B
    const [sgx, sgy] = nivel.estrellasGrandes[0];
    assert.ok(sgy <= 286 && sgy >= 200, 'secreto por encima del estante B');
    const p = createPlayer(sgx - 10, 286);
    let recogida = false;
    for (let f = 0; f < 70 && !recogida; f++) {
        step(p, { right: true, jump: true }, solidAt);
        if (Math.hypot(sgx - p.x, sgy - (p.y - 22)) < 26) recogida = true;
    }
    assert.equal(recogida, true, 'la estrella grande secreta se recoge saltando desde el estante B');
    // y desde el suelo no se llega ni se recoge de un salto
    const q = createPlayer(sgx - 20, 390);
    let recogidaSuelo = false, minY = 390;
    for (let f = 0; f < 80; f++) {
        step(q, { right: true, jump: q.vy < 0 || f < 2 }, solidAt);
        minY = Math.min(minY, q.y);
        if (Math.hypot(sgx - q.x, sgy - (q.y - 22)) < 26) recogidaSuelo = true;
    }
    assert.equal(recogidaSuelo, false, 'sin subir a la bodega no se alcanza el secreto');
});

test('nivel 8: la pared de dardos se sube con el dardo clavado del lanzadardos (escalón de ~6 s)', () => {
    const en = Enem.createEnemy('dart', 2240, 390, { dir: 1 });
    const p = { x: 2400, y: 390, onGround: true, squashed: false, vy: 0 };
    let dardo = null, choques = 0;
    for (let f = 0; f < 400; f++) {
        Enem.updateEnemy(en, p, C.DT, solidAt);
        if (!dardo && en.darts.length) dardo = en.darts[en.darts.length - 1];
        if (dardo) {
            p.squashed = true;
            const alt = C.SQUASH_H;
            if (!dardo.stuck && Math.abs(dardo.x - p.x) < 14 && dardo.y >= p.y - alt && dardo.y <= p.y) choques++;
            if (dardo.stuck) break;
        }
    }
    assert.equal(choques, 0, 'aplastado, el dardo pasa por encima del slime');
    assert.ok(dardo && dardo.stuck, 'el dardo se clava en la pared');
    assert.ok(Math.abs(dardo.y - 371) < 0.01);
    assert.ok(Math.abs(dardo.x - 2500) <= 8.7, 'clavado en la cara izquierda de la pared: x=' + dardo.x.toFixed(1));
    // sin dardo no se sube la pared (72 px > salto máximo ~69)
    const sin = createPlayer(2440, 390);
    let toco = false;
    for (let f = 0; f < 90; f++) {
        step(sin, { right: true, jump: f < 40 }, solidAt);
        if (sin.onGround && Math.abs(sin.y - 318) < 6 && sin.x > 2500) toco = true;
    }
    assert.equal(toco, false, 'la pared no se sube de un salto desde el suelo');
    // con el dardo clavado: suelo -> escalón (dardo) -> lo alto de la pared (318)
    const sol = (x, y) => solidAt(x, y) || Enem.dartPlatformAt([en], x, y);
    let est = null;
    for (let start = 2430; start <= 2480 && !est; start += 6) {
        for (let lead = 0; lead <= 34 && !est; lead += 2) {
            const q = createPlayer(start, 390);
            let salto = false;
            for (let f = 0; f < 120; f++) {
                const jump = q.onGround ? q.x >= (2486 - lead) : q.vy < 0;
                step(q, { right: true, jump }, sol);
                if (q.vy < -100) salto = true;
                if (salto && q.onGround) break;
            }
            if (salto && q.onGround && q.y < 372 && q.y > 355) est = q;
        }
    }
    assert.ok(est, 'se sube al escalón que forma el dardo clavado');
    step(est, { jump: false }, sol);
    for (let f = 0; f < 140; f++) {
        const arriba = est.y < 314;
        step(est, { right: arriba, jump: est.vy < 0 || f === 0 }, sol);
        if (f > 0 && est.onGround) break;
    }
    assert.ok(est.onGround && Math.abs(est.y - 318) < 8 && est.x > 2500 && est.x <= 2540,
        'el escalón lleva a lo alto de la pared: ' + est.x.toFixed(1) + ',' + est.y.toFixed(1));
});

test('nivel 8: los vigías lanzan barriles que ruedan por su tramo; el caparazón de Tula los rebota', () => {
    // primer vigía (840,390,dir -1) frente al jugador en 700: avisa, lanza y el barril rueda a la izquierda
    const [vx, vy, vopt] = nivel.vigias[0];
    const v = Barriles.crearVigia(vx, vy, vopt);
    const jugador = { x: 700, y: 390 };
    let evAvisa = null, evLanza = null;
    for (let f = 0; f < 60 && !evLanza; f++) {
        const ev = Barriles.actualizarVigia(v, jugador, C.DT);
        if (ev && ev.tipo === 'avisa') evAvisa = ev;
        if (ev && ev.tipo === 'lanza') evLanza = ev;
    }
    assert.ok(evAvisa, 'avisa antes de lanzar');
    assert.ok(evLanza, 'lanza el barril');
    const b = Barriles.crearBarril(v.x + v.dir * 22, v.y, v.dir);
    assert.equal(b.vx, -Barriles.B.BARRIL_VEL);
    // choca con el jugador de pie (si no salta)
    let impacto = false;
    for (let f = 0; f < 90 && !impacto; f++) {
        assert.equal(Barriles.actualizarBarril(b, C.DT, solidAt), null, 'rueda por el suelo del tramo');
        if (Barriles.tocaBarril(b, jugador, C.HIT_H)) impacto = true;
    }
    assert.equal(impacto, true, 'el barril alcanza al jugador de pie');
    // Tula en caparazón: lo detiene, rebota y el barril vuelve a romperse en el borde del tramo
    const tula = { x: 700, y: 390 };
    const b2 = Barriles.crearBarril(v.x + v.dir * 22, v.y, v.dir);
    let reboto = false, roto = false;
    for (let f = 0; f < 400 && !roto; f++) {
        if (Barriles.actualizarBarril(b2, C.DT, solidAt) === 'rompe') { roto = true; break; }
        if (Barriles.tocaBarril(b2, tula, 26)) {
            assert.equal(Barriles.rebotarBarril(b2), true);
            reboto = true;
        }
    }
    assert.equal(reboto, true, 'el caparazón de Tula detiene el barril');
    assert.equal(roto, true, 'tras el rebote se rompe en el borde del tramo (900)');
    assert.ok(b2.x <= 900 && b2.x >= 860, 'se rompe junto al borde derecho: ' + b2.x.toFixed(1));
    // el vigía de la pared (2940) lanza su barril contra la pared (2500) y se rompe en ella
    const b3 = Barriles.crearBarril(2940 - 22, 390, -1);
    let rotoPared = null;
    for (let f = 0; f < 300 && !rotoPared; f++) rotoPared = Barriles.actualizarBarril(b3, C.DT, solidAt);
    assert.equal(rotoPared, 'rompe', 'el barril se rompe contra la pared de dardos');
    assert.ok(b3.x > 2536 && b3.x <= 2560, 'se rompe en la cara derecha de la pared (2536): ' + b3.x.toFixed(1));
});

test('nivel 8: las 3 redes atrapan al slime en el pasillo y el charco ácido queda entre la 1.ª y la 2.ª', () => {
    const redes = Fort.crearRedes(nivel.redes);
    const p = { x: 3360, y: 390 };
    assert.equal(Fort.tocaRed(redes[0], p), true, 'la red 1 atrapa al pasar por el pasillo');
    assert.equal(Fort.tocaRed(redes[1], p), false);
    assert.equal(Fort.atraparRed(redes[0]), true);
    assert.equal(redes[0].estado, 'atrapa');
    let soltada = false;
    for (let f = 0; f < 90 && !soltada; f++) if (Fort.actualizarRed(redes[0], C.DT) === 'suelta') soltada = true;
    assert.equal(soltada, true, 'suelta a los ~2 s');
    // el charco [3500,390,46] está entre la red 1 (3360) y la red 2 (3640)
    const cx = nivel.charcos[0][0];
    assert.ok(cx > 3360 && cx < 3640);
});
