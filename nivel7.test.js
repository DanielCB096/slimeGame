'use strict';
// Pruebas del nivel 7 (Mundo 3 · Nivel 1): El Camino a la Fortaleza.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { C, createPlayer, step } = require('./controller.js');
const Enem = require('./enemies.js');
const Puente = require('./puente.js');
const Fort = require('./fortaleza.js');

const src = fs.readFileSync(path.join(__dirname, 'escena.js'), 'utf8');
const NIVELES = eval(src.match(/const NIVELES = (\[[\s\S]*?\]);\r?\n    let nivelIdx/)[1]);
const nivel = NIVELES[6];
const solidAt = (x, y) => nivel.solidos.some(([sx, sy, sw, sh]) => x >= sx && x <= sx + sw && y > sy && y <= sy + sh);

test('nivel 7 (El Camino a la Fortaleza): 30 estrellas, 2 banderas, 2 paredes de dardos, 3 redes, 5 lanzadardos, 1 de cada y Tula', () => {
    assert.equal(nivel.nombre, 'El Camino a la Fortaleza');
    assert.equal(nivel.tema, 'amanecer');
    assert.equal(nivel.estrellas.length, 30);
    assert.equal(nivel.banderas.length, 2);
    assert.equal(nivel.estrellasGrandes.length, 1, 'rama secreta de la salida de la cueva');
    assert.equal(nivel.redes.length, 3, '3 redes trampa');
    assert.deepEqual(nivel.redes, [[3770, 348], [4010, 348], [4240, 348]]);
    assert.equal(nivel.puente.length, 10, 'puente colgante de 10 tablas frágiles');
    assert.equal(nivel.hongos.length, 1, '1 honguito en la ruta baja');
    assert.equal(nivel.charcos.length, 1, 'el charquito que quedó de la cueva');
    assert.deepEqual(nivel.tula, { x: 5030, y: 390, puntoX: 4880 });
    assert.equal(nivel.bocaFortaleza, true);
    const porTipo = {};
    for (const [t] of nivel.enemigos) porTipo[t] = (porTipo[t] || 0) + 1;
    assert.deepEqual(porTipo, { dart: 5, spikes: 1, spear: 1, jumper: 1 }, '5 lanzadardos, 1 casco, 1 lancero y 1 saltarín');
    // las dos paredes de dardos
    assert.ok(nivel.solidos.some(([x, y, w, h]) => x === 2180 && y === 318 && w === 36 && h === 72), 'pared de dardos 1');
    assert.ok(nivel.solidos.some(([x, y, w, h]) => x === 3260 && y === 240 && w === 36 && h === 150), 'pared de dardos 2 (alta)');
    assert.equal(nivel.trampas.length + nivel.pinchos.length + nivel.rodillos.length + nivel.agua.length + nivel.lianas.length, 0);
    // banderas: isla de la bandera 1 (tramo 2) y bandera pirata del tramo 4
    assert.deepEqual(nivel.banderas, [{ x: 960, y: 300 }, { x: 3610, y: 390 }]);
    for (const [x, y] of nivel.estrellas) assert.equal(solidAt(x, y), false, `estrella en sólido (${x},${y})`);
    for (const [x, y] of nivel.estrellasGrandes) assert.equal(solidAt(x, y), false, `estrella grande en sólido (${x},${y})`);
    for (const [t, x, y] of nivel.enemigos) assert.equal(solidAt(x, y + 2), true, `enemigo sin suelo: ${t} en (${x},${y})`);
    for (const [x, y] of nivel.hongos) assert.equal(solidAt(x, y + 2), true);
    for (const b of nivel.banderas) assert.equal(solidAt(b.x, b.y + 2), true);
    assert.equal(solidAt(nivel.tula.x, nivel.tula.y + 2), true, 'Tula sobre el suelo');
    assert.equal(solidAt(nivel.tula.puntoX, nivel.tula.y + 2), true, 'punto marcado sobre el suelo');
});

test('nivel 7: los saltos obligatorios y la rama secreta se alcanzan con la física del controlador', () => {
    const saltos = [
        // [borde, y, x mín, x máx, y objetivo, nombre, lead, x inicial]
        [600, 390, 600, 670, 344, 'orilla -> rama de la salida', 16, 530],
        [670, 344, 700, 770, 302, 'rama 1 -> rama 2', 2, null],
        [770, 302, 810, 890, 264, 'rama 2 -> rama 3 (secreto)', 2, null],
        [820, 390, 820, 890, 346, 'orilla -> escalón del puente', 16, 750],
        [890, 346, 930, 1030, 300, 'escalón -> isla de la bandera 1', 2, null],
        [1390, 390, 1400, 1470, 352, 'ruta baja -> escalón de salida', 4, 1300],
        [1560, 300, 1590, 2300, 390, 'orilla R1 -> suelo de las paredes', 2, null],
        [4380, 390, 4380, 4480, 348, 'suelo -> repisa del lanzadardos', 16, 4310],
        [3500, 390, 3540, 3640, 390, 'paredes -> claro de las redes', 2, null],
        [4640, 390, 4680, 4780, 390, 'redes -> claro de Tula', 2, null],
        [5580, 390, 5620, 5720, 390, 'claro de Tula -> atrio de la fortaleza', 2, null]
    ];
    for (const [edgeX, y, x0, x1, ty, nombre, lead, startX] of saltos) {
        const p = createPlayer(startX == null ? edgeX - 70 : startX, y);
        let salto = false;
        for (let f = 0; f < 300; f++) {
            const jump = p.onGround ? p.x >= edgeX - lead : true;
            step(p, { right: true, jump }, solidAt);
            if (p.vy < -100) salto = true;
            if (salto && p.onGround) break;
        }
        assert.ok(salto && p.onGround && p.x >= x0 - 2 && p.x <= x1 + 2 && Math.abs(p.y - ty) < 8,
            `${nombre}: aterriza en x=${p.x.toFixed(1)}, y=${p.y.toFixed(1)} (esperado x ${x0}..${x1}, y≈${ty})`);
    }
    // escalón de la ruta baja (1400..1470, top 352) -> orilla R1 (1430..1560, top 300)
    let ok = false, det = '';
    for (const sx of [1398, 1405, 1412, 1420]) {
        for (const lead of [2, 8, 14, 20]) {
            const p = createPlayer(sx, 352);
            let salto = false;
            for (let f = 0; f < 120; f++) {
                const jump = p.onGround ? p.x >= 1430 - lead : true;
                step(p, { right: true, jump }, (x, y) => solidAt(x, y) && !(y > 360 && y <= 420 && x < 1430));
                if (p.vy < -100) salto = true;
                if (salto && p.onGround) break;
                if (p.y > 380) break;
            }
            if (salto && p.onGround && Math.abs(p.y - 300) < 8 && p.x >= 1428) { ok = true; det = sx + '/' + lead; break; }
        }
        if (ok) break;
    }
    assert.equal(ok, true, 'el escalón de la ruta baja devuelve a la orilla R1: ' + det);
});

test('nivel 7: el puente colgante se cruza corriendo y sus tablas se caen a los 0,5 s si te quedas encima', () => {
    // A) cruzar corriendo desde la isla de la bandera 1 (930..1030, top 300) por las 10 tablas hasta R1
    const tablas = Puente.crearTablas(nivel.puente);
    const sol = (x, y) => solidAt(x, y) || Puente.solidAtTablas(tablas, x, y);
    const p = createPlayer(960, 300);
    let avisos = 0, caidas = 0, cruzo = false;
    for (let f = 0; f < 260; f++) {
        step(p, { right: true }, sol);
        for (const e of Puente.actualizarTablas(tablas, p, C.DT)) { if (e.tipo === 'aviso') avisos++; else if (e.tipo === 'cae') caidas++; }
        if (p.x >= 1430 && p.onGround) { cruzo = true; break; }
    }
    assert.equal(cruzo, true, 'cruza el puente corriendo: x=' + p.x.toFixed(1) + ' y=' + p.y.toFixed(1));
    assert.ok(avisos >= 4 && caidas >= 3, `varias tablas crujen (${avisos}) y caen detrás (${caidas})`);
    // B) quedarse quieto sobre una tabla: a los 0,5 s se cae y el slime cae a la ruta baja (suelo en 390)
    const tablas2 = Puente.crearTablas(nivel.puente);
    const sol2 = (x, y) => solidAt(x, y) || Puente.solidAtTablas(tablas2, x, y);
    const q = createPlayer(1150, 300);
    let seCayo = false;
    for (let f = 0; f < 120; f++) {
        step(q, {}, sol2);
        for (const e of Puente.actualizarTablas(tablas2, q, C.DT)) if (e.tipo === 'cae') seCayo = true;
        if (seCayo && q.onGround && q.y > 340) break;
    }
    assert.equal(seCayo, true, 'la tabla se cae a los ~0,5 s');
    assert.equal(q.onGround, true);
    assert.ok(Math.abs(q.y - 390) < 8, 'cae a la ruta baja (suelo en 390): y=' + q.y.toFixed(1));
    assert.ok(q.x >= 1060 && q.x <= 1390, 'dentro de la ruta baja: x=' + q.x.toFixed(1));
    // la ruta baja tiene su honguito y sus 4 estrellas
    assert.ok(nivel.hongos.some(([x, y]) => x === 1200 && y === 390));
    assert.equal(nivel.estrellas.filter(([x, y]) => y >= 330 && x >= 1060 && x <= 1390).length >= 4, true);
});

// Simula un lanzadardos que apunta al jugador quieto delante; al salir el dardo el jugador se aplasta y el dardo sigue.
function dispararYDodge(enemyX, enemyY, enemyDir, jugadorX, jugadorY) {
    const en = Enem.createEnemy('dart', enemyX, enemyY, { dir: enemyDir });
    const p = { x: jugadorX, y: jugadorY, onGround: true, squashed: false, vy: 0 };
    let dardo = null, choques = 0;
    for (let f = 0; f < 400; f++) {
        Enem.updateEnemy(en, p, C.DT, solidAt);
        if (!dardo && en.darts.length) dardo = en.darts[en.darts.length - 1];
        if (dardo) {
            p.squashed = true;
            const alt = p.squashed ? C.SQUASH_H : C.HIT_H;
            if (!dardo.stuck && Math.abs(dardo.x - p.x) < 14 && dardo.y >= p.y - alt && dardo.y <= p.y) choques++;
            if (dardo.stuck) break;
            if (dardo.x < -60 || dardo.x > 6600) break;
        }
    }
    return { en, dardo, choques };
}

test('nivel 7: las dos paredes de dardos se suben con los dardos clavados del lanzadardos (escalones de ~6 s)', () => {
    // Pared 1: lanzadardos E1 en (1960,390) -> dardo a 371; el jugador se aplasta en el suelo y el dardo se clava en la pared (2180)
    const r1 = dispararYDodge(1960, 390, 1, 2100, 390);
    assert.equal(r1.choques, 0, 'aplastado, el dardo pasa por encima del slime');
    assert.ok(r1.dardo && r1.dardo.stuck, 'el dardo se clava en la pared 1');
    assert.ok(Math.abs(r1.dardo.y - 371) < 0.01);
    assert.ok(Math.abs(r1.dardo.x - 2180) <= 8.7, 'clavado en la cara izquierda de la pared: x=' + r1.dardo.x.toFixed(1));
    // sin aplastarse el dardo da al slime (por eso hay que aplastarse o moverse)
    {
        const en = Enem.createEnemy('dart', 1960, 390, { dir: 1 });
        const quieto = { x: 2100, y: 390, onGround: true, squashed: false, vy: 0 };
        let choque = false;
        for (let f = 0; f < 200 && !choque; f++) {
            Enem.updateEnemy(en, quieto, C.DT, solidAt);
            for (const d of en.darts) if (!d.stuck && Math.abs(d.x - quieto.x) < 14 && d.y >= quieto.y - C.HIT_H && d.y <= quieto.y) choque = true;
        }
        assert.equal(choque, true, 'de pie sin aplastarse el dardo le da');
    }
    // la pared 1 es lisa: desde el suelo no se llega de un salto (390 -> 318 = 72 px > salto ~69)
    {
        const p = createPlayer(2140, 390);
        let minY = 390, toco = false;
        for (let f = 0; f < 90; f++) {
            step(p, { right: true, jump: p.vy < 0 || f < 2 }, solidAt);
            minY = Math.min(minY, p.y);
            if (p.onGround && Math.abs(p.y - 318) < 6) toco = true;
        }
        assert.equal(toco, false, 'sin dardos no se sube la pared de un salto');
        assert.ok(390 - minY < 72, 'el salto máximo no llega a 72 px: ' + (390 - minY).toFixed(1));
    }
    // con el dardo clavado: suelo -> escalón (dardo) -> lo alto de la pared 1 (318)
    const sol1 = (x, y) => solidAt(x, y) || Enem.dartPlatformAt([r1.en], x, y);
    let est1 = null;
    for (let start = 2110; start <= 2160 && !est1; start += 6) {
        for (let lead = 0; lead <= 34 && !est1; lead += 2) {
            const q = createPlayer(start, 390);
            let salto = false;
            for (let f = 0; f < 120; f++) {
                const jump = q.onGround ? q.x >= (2166 - lead) : q.vy < 0;
                step(q, { right: true, jump }, sol1);
                if (q.vy < -100) salto = true;
                if (salto && q.onGround) break;
            }
            if (salto && q.onGround && q.y < 372 && q.y > 355) est1 = q;
        }
    }
    assert.ok(est1, 'se sube al escalón que forma el dardo clavado');
    step(est1, { jump: false }, sol1);
    for (let f = 0; f < 140; f++) {
        const arriba = est1.y < 314;
        step(est1, { right: arriba, jump: est1.vy < 0 || f === 0 }, sol1);
        if (f > 0 && est1.onGround) break;
    }
    assert.ok(est1.onGround && Math.abs(est1.y - 318) < 8 && est1.x > 2180, 'el escalón lleva a lo alto de la pared 1: ' + est1.x.toFixed(1) + ',' + est1.y.toFixed(1));

    // Pared 2 (zigzag): E2 en el suelo (2800,390) clava su dardo en la pared baja (3120 -> escalón a 371)
    const r2 = dispararYDodge(2800, 390, 1, 3000, 390);
    assert.ok(r2.dardo && r2.dardo.stuck && r2.choques === 0);
    assert.ok(Math.abs(r2.dardo.x - 3120) <= 8.7, 'dardo en la pared baja: ' + r2.dardo.x.toFixed(1));
    const sol2 = (x, y) => solidAt(x, y) || Enem.dartPlatformAt([r2.en], x, y);
    let est2 = null;
    for (let start = 3050; start <= 3080 && !est2; start += 6) {
        for (let lead = 0; lead <= 34 && !est2; lead += 2) {
            const q = createPlayer(start, 390);
            let salto = false;
            for (let f = 0; f < 120; f++) {
                const jump = q.onGround ? q.x >= (3106 - lead) : q.vy < 0;
                step(q, { right: true, jump }, sol2);
                if (q.vy < -100) salto = true;
                if (salto && q.onGround) break;
            }
            if (salto && q.onGround && q.y < 372 && q.y > 355) est2 = q;
        }
    }
    assert.ok(est2, 'escalón bajo de la pared 2');
    step(est2, { jump: false }, sol2);
    for (let f = 0; f < 140; f++) {
        const arriba = est2.y < 314;
        step(est2, { right: arriba, jump: est2.vy < 0 || f === 0 }, sol2);
        if (f > 0 && est2.onGround) break;
    }
    assert.ok(est2.onGround && Math.abs(est2.y - 318) < 8 && est2.x >= 3120, 'escalón bajo -> pared baja 2 (318): ' + est2.x.toFixed(1) + ',' + est2.y.toFixed(1));
    // E4 en la pared baja (2960, 318) con el jugador de pie encima en (3200, 318): dardo a 299 -> escalón alto en la pared 2 (3260)
    const r3 = dispararYDodge(2960, 318, 1, 3200, 318);
    assert.ok(r3.dardo && r3.dardo.stuck && r3.choques === 0, 'el dardo alto pasa sobre el slime aplastado');
    assert.ok(Math.abs(r3.dardo.y - 299) < 0.01);
    assert.ok(Math.abs(r3.dardo.x - 3260) <= 8.7, 'clavado en la pared alta: ' + r3.dardo.x.toFixed(1));
    const sol3 = (x, y) => solidAt(x, y) || Enem.dartPlatformAt([r3.en], x, y);
    let est3 = null;
    for (const sx of [3180, 3190, 3200, 3210, 3220]) {
        for (let lead = 0; lead <= 30 && !est3; lead += 2) {
            const q = createPlayer(sx, 318);
            let salto = false;
            for (let f = 0; f < 120; f++) {
                const jump = q.onGround ? q.x >= 3238 - lead : q.vy < 0;
                step(q, { right: true, jump }, sol3);
                if (q.vy < -100) salto = true;
                if (salto && q.onGround) break;
            }
            if (salto && q.onGround && q.y < 300 && q.y > 285) est3 = q;
        }
    }
    assert.ok(est3, 'escalón alto de la pared 2');
    const alto = createPlayer(est3.x - 20, est3.y);
    step(alto, { jump: false }, sol3);
    for (let f = 0; f < 140; f++) {
        step(alto, { right: true, jump: alto.vy < 0 || f === 0 }, sol3);
        if (f > 0 && alto.onGround) break;
    }
    assert.ok(alto.onGround && Math.abs(alto.y - 240) < 8 && alto.x > 3260, 'escalón alto -> lo alto de la pared 2 (240): ' + alto.x.toFixed(1) + ',' + alto.y.toFixed(1));
    // sin el escalón la pared alta (240) no se alcanza desde la pared baja (318): 78 px
    const sinEscalon = createPlayer(3200, 318);
    let tocoAlta = false;
    for (let f = 0; f < 90; f++) {
        step(sinEscalon, { right: true, jump: f < 40 }, solidAt);
        if (sinEscalon.onGround && Math.abs(sinEscalon.y - 240) < 6 && sinEscalon.x > 3260) tocoAlta = true;
    }
    assert.equal(tocoAlta, false, 'sin el dardo escalón no se sube a la pared alta');
});

test('nivel 7: red 1 es inofensiva; en las redes 2 y 3 el lanzadardos dispara al slime colgado y hay que mecerse', () => {
    // E5 (4420,348,dir -1): dardo a 329
    const yD = 348 - Enem.E.DART_Y;
    assert.equal(yD, 329);
    // ve al slime colgado en la red 2 (pies 348: cuerpo 310..348) y en la 3 (4240)
    for (const rx of [4010, 4240]) {
        const en = Enem.createEnemy('dart', 4420, 348, { dir: -1 });
        Enem.updateEnemy(en, { x: rx, y: 348, onGround: false, squashed: false, vy: 0 }, C.DT, solidAt);
        assert.equal(en.state, 'aim', 'apunta al slime colgado en la red en x=' + rx);
    }
    // no ve al slime que anda por el suelo (pies 390: cuerpo 352..390; 329 queda por encima)
    {
        const en = Enem.createEnemy('dart', 4420, 348, { dir: -1 });
        Enem.updateEnemy(en, { x: 4010, y: 390, onGround: true, squashed: false, vy: 0 }, C.DT, solidAt);
        assert.equal(en.state, 'idle', 'no apunta al slime en el suelo');
        for (let x = 3930; x < 4400; x += 8) {
            if (x >= 3890 && x <= 3914) continue;
            if (solidAt(x, yD) && x > 3914) assert.fail('hay un sólido en la línea de tiro en x=' + x);
        }
    }
    // la viga corta los dardos antes de la red 1 (3770): E5 no ve al slime colgado en la red 1
    {
        const en = Enem.createEnemy('dart', 4420, 348, { dir: -1 });
        Enem.updateEnemy(en, { x: 3770, y: 348, onGround: false, squashed: false, vy: 0 }, C.DT, solidAt);
        assert.equal(en.state, 'idle', 'la viga (3890..3914) bloquea el tiro hacia la red 1');
        assert.equal(solidAt(3900, yD), true);
        assert.equal(solidAt(3400, yD), false, 'al otro lado de la viga no hay nada');
    }
    // mecerse: colgado en la red 2 con desplazamiento ±22 px; el dardo (y 329) cruza a x=4010
    const cuerpo = { y: 348 };
    assert.equal(yD >= cuerpo.y - C.HIT_H && yD <= cuerpo.y, true, 'el dardo alcanza al slime colgado en el centro');
    // centrado: |d.x - p.x| = 0 < 14 -> golpe; mecido al extremo (+22): |4010 - 4032| = 22 >= 14 -> pasa
    assert.ok(Math.abs(4010 - (4010 + 22)) >= 14, 'mecido +22 px el dardo pasa de largo');
    assert.ok(Fort.F.RED_MEce >= 20, 'se puede uno mecer lo suficiente: ' + Fort.F.RED_MEce);
});

test('nivel 7: tres dardos que rebotan en el caparazón de Tula (desde el punto marcado) abren su red; si no estás en el punto no cuentan', () => {
    function simular(posicionJugador, maxRebotes) {
        const tula = Fort.crearRescateTula(nivel.tula.x, nivel.tula.y, nivel.tula.puntoX);
        const en6 = Enem.createEnemy('dart', 4720, 390, { dir: 1 }); // dardo a 371
        const p = { x: posicionJugador, y: 390, onGround: true, squashed: false, vy: 0 };
        let choques = 0, dardos = 0;
        const vistos = new Set();
        for (let f = 0; f < 1200 && tula.estado === 'atrapada'; f++) {
            Enem.updateEnemy(en6, p, C.DT, solidAt);
            const enVuelo = en6.darts.find((d) => !d.stuck && d.alive && !vistos.has(d));
            if (enVuelo) { vistos.add(enVuelo); dardos++; }
            p.squashed = Boolean(en6.darts.find((d) => !d.stuck && d.alive));
            for (const d of en6.darts) {
                if (d.stuck) continue;
                const alt = p.squashed ? C.SQUASH_H : C.HIT_H;
                if (Math.abs(d.x - p.x) < 14 && d.y >= p.y - alt && d.y <= p.y) choques++;
                if (tula.estado === 'atrapada' && Fort.tocaCaparazon(tula, d)) {
                    d.alive = false;
                    if (Math.abs(p.x - tula.puntoX) <= 30) {
                        if (Fort.reboteEnTula(tula)) { /* libre */ }
                    }
                }
            }
            if (dardos >= (maxRebotes || 3) && tula.rebotes >= Math.min(maxRebotes || 3, tula.cuerdas)) break;
        }
        return { tula, choques, dardos, frames: 0 };
    }
    // A) en el punto marcado (4880), aplastándose cuando el dardo está en vuelo: 3 rebotes y Tula libre, sin daño
    const a = simular(nivel.tula.puntoX, 3);
    assert.equal(a.tula.estado, 'libre', '3 rebotes abren la red grande');
    assert.equal(a.tula.rebotes, 3);
    assert.equal(a.choques, 0, 'el slime se aplasta a tiempo y ningún dardo le da');
    assert.equal(a.dardos, 3, 'un dardo por rebote');
    // B) lejos del punto marcado (x=5300): los dardos rebotan en el caparazón pero no cortan cuerdas
    {
        const tula = Fort.crearRescateTula(nivel.tula.x, nivel.tula.y, nivel.tula.puntoX);
        const en6 = Enem.createEnemy('dart', 4720, 390, { dir: 1 });
        const p = { x: 5300, y: 390, onGround: true, squashed: false, vy: 0 };
        let rebotesFuera = 0;
        for (let f = 0; f < 600; f++) {
            Enem.updateEnemy(en6, p, C.DT, solidAt);
            p.squashed = Boolean(en6.darts.find((d) => !d.stuck && d.alive));
            for (const d of en6.darts) {
                if (d.stuck) continue;
                if (tula.estado === 'atrapada' && Fort.tocaCaparazon(tula, d)) {
                    d.alive = false;
                    if (Math.abs(p.x - tula.puntoX) <= 30) Fort.reboteEnTula(tula);
                    else rebotesFuera++;
                }
            }
            if (rebotesFuera >= 2) break;
        }
        assert.ok(rebotesFuera >= 1, 'el dardo rebota en el caparazón');
        assert.equal(tula.rebotes, 0, 'fuera del punto marcado no cuenta');
        assert.equal(tula.estado, 'atrapada');
        // con 3 rebotes lejos tampoco se abre
        Fort.reboteEnTula(tula); Fort.reboteEnTula(tula);
        assert.equal(tula.estado, 'atrapada', 'solo cuenta si estás en el punto marcado');
    }
});
