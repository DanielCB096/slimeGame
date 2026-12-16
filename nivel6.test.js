'use strict';
// Pruebas del nivel 6 (Mundo 2 · Nivel 3): El Lago de Ácido.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { C, createPlayer, step } = require('./controller.js');
const Lago = require('./lago.js');
const Marea = require('./marea.js');
const Bosque = require('./bosque.js');
const Enemigos = require('./enemies.js');

const src = fs.readFileSync(path.join(__dirname, 'escena.js'), 'utf8');
const NIVELES = eval(src.match(/const NIVELES = (\[[\s\S]*?\]);\r?\n    let nivelIdx/)[1]);
const nivel = NIVELES[5];
const solidAt = (x, y) => nivel.solidos.some(([sx, sy, sw, sh]) => x >= sx && x <= sx + sw && y > sy && y <= sy + sh);
const rect = (x, y, r) => x >= r[0] && x <= r[0] + r[2] && y > r[1] && y <= r[1] + r[3];
function solNivel(extra = []) {
    const hind = Marea.crearHundibles(nivel.hundibles);
    return (x, y) => solidAt(x, y) || Marea.solidHundibles(hind, x, y) || extra.some((r) => rect(x, y, r));
}

test('nivel 6 (El Lago de Ácido): 30 estrellas, 2 banderas, 3 balsas, 5 hundibles, 5 hongos, 2 válvulas, lago, Ruperto y 4 enemigos', () => {
    assert.equal(nivel.nombre, 'El Lago de Ácido');
    assert.equal(nivel.tema, 'lago');
    assert.equal(nivel.estrellas.length, 30);
    assert.equal(nivel.banderas.length, 2);
    assert.equal(nivel.estrellasGrandes.length, 1, 'secreto bajo la trayectoria de la balsa');
    assert.equal(nivel.balsas.length, 3, '2 balsas de vaivén + 1 balsa-río');
    assert.equal(nivel.hundibles.length, 5);
    assert.equal(nivel.hongos.length, 5);
    assert.equal(nivel.valvulas.length, 2, 'válvula 1 + válvula 2 opcional');
    assert.equal(nivel.lianas.length, 1);
    assert.equal(nivel.bocaGuardian, true);
    assert.equal(nivel.jefe, 'guardian', 'la meta es el puente a la isla del Guardián del Ácido');
    assert.ok(nivel.jefeAviso && nivel.sinCueva && nivel.caidaY);
    assert.deepEqual(nivel.lago, { x0: 940, x1: 6010, yIni: 330, y1: 372, y2: 414 });
    assert.deepEqual(nivel.ruperto, { x: 5525, y: 352 });
    assert.equal(nivel.corrientes.length, 1);
    const porTipo = {};
    for (const [t] of nivel.enemigos) porTipo[t] = (porTipo[t] || 0) + 1;
    assert.deepEqual(porTipo, { spikes: 1, dart: 1, jumper: 1, spear: 1 }, '1 casco, 1 lanzadardos, 1 saltarín y 1 lancero');
    assert.equal(nivel.trampas.length + nivel.pinchos.length + nivel.rodillos.length + nivel.charcos.length + nivel.agua.length, 0);
    // banderas: isla de cristal del tramo 2 e isla alta del tramo 4
    assert.deepEqual(nivel.banderas, [{ x: 1380, y: 320 }, { x: 3520, y: 300 }]);
    // nada dentro de bloques sólidos
    for (const [x, y] of nivel.estrellas) assert.equal(solidAt(x, y), false, `estrella en sólido (${x},${y})`);
    for (const [x, y] of nivel.estrellasGrandes) assert.equal(solidAt(x, y), false, `estrella grande en sólido (${x},${y})`);
    // enemigos, hongos y banderas sobre suelo (o el saltarín sobre la isla de los hongos)
    for (const [t, x, y] of nivel.enemigos) assert.equal(solidAt(x, y + 2), true, `enemigo sin suelo: ${t} en (${x},${y})`);
    for (const [x, y] of nivel.hongos) assert.equal(solidAt(x, y + 2), true, `hongo sin suelo (${x},${y})`);
    for (const b of nivel.banderas) assert.equal(solidAt(b.x, b.y + 2), true, `bandera sin suelo (${b.x},${b.y})`);
    // las dos válvulas descansan sobre su isla (48x48, borde superior 22 px sobre la plataforma)
    for (const [vx, vy] of nivel.valvulas) {
        assert.equal(solidAt(vx - 20, vy + 23), true, 'válvula sobre isla en x=' + vx);
        assert.equal(solidAt(vx + 20, vy + 23), true);
    }
    // la islita de Ruperto está donde está Ruperto
    assert.equal(solidAt(nivel.ruperto.x, nivel.ruperto.y + 2), true);
});

test('nivel 6: los 27 saltos obligatorios (balsas y hundibles incluidos) se alcanzan con la física del controlador', () => {
    // Balsa 1 congelada en sus extremos: [izq 1510..1600], [der 1700..1790]; balsa 2: [2040..2130], [2300..2390]; balsa 3: [3640..3730], [4560..4650]
    const saltos = [
        // [borde, y, x mín, x máx, y objetivo, nombre, lead, x inicial, sólidos extra]
        [760, 390, 760, 830, 348, 'orilla -> escalón Pa', 14, 690, []],
        [830, 348, 840, 930, 310, 'Pa -> Pb', 4, null, []],
        [930, 310, 960, 1050, 320, 'Pb -> isla de cristal C1', 2, null, []],
        [1050, 320, 1080, 1160, 320, 'C1 -> S1 (se hunde)', 2, null, []],
        [1160, 320, 1190, 1290, 320, 'S1 -> F1 (fija al lado)', 2, null, []],
        [1290, 320, 1310, 1480, 320, 'F1 -> isla I1 (bandera 1)', 2, null, []],
        [1480, 320, 1510, 1600, 320, 'I1 -> balsa 1 (extremo izquierdo)', 2, null, [[1510, 320, 90, 14]]],
        [1790, 320, 1820, 1930, 320, 'balsa 1 (extremo derecho) -> I2', 2, null, [[1700, 320, 90, 14]]],
        [1930, 320, 1950, 2020, 320, 'I2 -> S2 (muelle de la balsa 2)', 14, null, []],
        [2020, 320, 2040, 2130, 320, 'S2 -> balsa 2 (extremo izquierdo)', 2, null, [[2040, 320, 90, 14]]],
        [2390, 320, 2420, 2570, 320, 'balsa 2 (extremo derecho) -> I3', 2, null, [[2300, 320, 90, 14]]],
        [2570, 320, 2600, 3100, 320, 'I3 -> isla de los honguitos (I4)', 2, null, []],
        [3310, 320, 3340, 3440, 320, 'S3 -> roca flotante R', 2, null, []],
        [3440, 320, 3470, 3610, 300, 'R -> isla alta I5 (bandera 2)', 2, null, []],
        [3610, 300, 3640, 3730, 320, 'I5 -> balsa 3 (extremo izquierdo)', 2, null, [[3640, 320, 90, 14]]],
        [4650, 320, 4690, 4830, 320, 'balsa 3 (extremo derecho) -> I6', 2, null, [[4560, 320, 90, 14]]],
        [4830, 320, 4860, 5010, 320, 'I6 -> I7', 2, null, []],
        [5010, 320, 5040, 5240, 320, 'I7 -> I8 (isla de la válvula 1)', 2, null, []],
        [5240, 320, 5260, 5350, 326, 'I8 -> S4', 8, null, []],
        [5350, 326, 5380, 5450, 336, 'S4 -> S5', 8, null, []],
        [5450, 336, 5470, 5580, 352, 'S5 -> islita de Ruperto', 2, null, []],
        [5580, 352, 5620, 5780, 320, 'islita -> I10 (isla de la válvula 2)', 2, null, []],
        [5780, 320, 5810, 5980, 320, 'I10 -> puente de roca M1', 2, null, []],
        [5980, 320, 6010, 6530, 320, 'M1 -> isla del Guardián (meta)', 2, null, []],
        [1810, 360, 1820, 1930, 320, 'repisa secreta -> I2', 4, null, []]
    ];
    for (const [edgeX, y, x0, x1, ty, nombre, lead, startX, extra] of saltos) {
        const sol = solNivel(extra);
        const p = createPlayer(startX == null ? edgeX - 70 : startX, y);
        let salto = false;
        for (let f = 0; f < 300; f++) {
            const jump = p.onGround ? p.x >= edgeX - lead : true;
            step(p, { right: true, jump }, sol);
            if (p.vy < -100) salto = true;
            if (salto && p.onGround) break;
        }
        assert.ok(salto && p.onGround && p.x >= x0 - 2 && p.x <= x1 + 2 && Math.abs(p.y - ty) < 8,
            `${nombre}: aterriza en x=${p.x.toFixed(1)}, y=${p.y.toFixed(1)} (esperado x ${x0}..${x1}, y≈${ty})`);
    }
});

test('nivel 6: balsas que llevan al jugador, lanzadardos que obliga a aplastarse, hongos por turnos y secreto bajo la balsa', () => {
    // A) la balsa 1 lleva consigo al jugador que va encima
    const b = Lago.crearBalsas(nivel.balsas)[0];
    const p = createPlayer(b.x + 40, b.y);
    p.onGround = true;
    const sol = solNivel([b]);
    let t = 0;
    for (let k = 0; k < 45; k++, t += C.DT) {
        let pisada = null;
        for (const bb of [b]) if (Lago.dePieEnBalsa(bb, p)) pisada = bb;
        Lago.actualizarBalsa(b, C.DT);
        if (pisada) p.x += b.x - b.xAntes;
        step(p, {}, (x, y) => solidAt(x, y) || Lago.solidBalsa(b, x, y));
        assert.ok(p.onGround, 'sigue de pie sobre la balsa');
    }
    assert.ok(b.x > 1510 + 40, 'la balsa se ha movido: ' + b.x.toFixed(1));
    assert.ok(Math.abs(p.x - (b.x + 40)) < 3, 'el jugador viaja con la balsa: p.x=' + p.x.toFixed(1) + ' b.x=' + b.x.toFixed(1));
    // B) el lanzadardos de I3 (y=320 -> dardo a 301) apunta al slime de pie en la balsa 2 y no al aplastado
    const dart = Enemigos.createEnemy('dart', 2510, 320, { dir: -1 });
    const yDardo = 320 - Enemigos.E.DART_Y;
    assert.equal(yDardo, 301);
    assert.ok(yDardo >= 320 - C.HIT_H && yDardo <= 320, 'de pie (hitbox 38) le da');
    assert.ok(yDardo < 320 - C.SQUASH_H, 'aplastado (hitbox 16) pasa por encima');
    const solD = (x, y) => solidAt(x, y);
    Enemigos.updateEnemy(dart, { x: 2200, y: 320, squashed: false }, C.DT, solD);
    assert.equal(dart.state, 'aim', 'apunta al slime de pie en la balsa 2 (x 2040..2390)');
    dart.state = 'idle'; dart.cooldown = 0;
    Enemigos.updateEnemy(dart, { x: 2200, y: 320, squashed: true }, C.DT, solD);
    assert.equal(dart.state, 'idle', 'no ve al slime aplastado: el dardo pasa por encima');
    for (let x = 2140; x < 2488; x += 8) assert.equal(solidAt(x, yDardo), false, 'línea de tiro despejada en x=' + x);
    // C) los 3 hongos de la isla (retrasos 0,3 / 1,45 / 2,6) mantienen siempre una nube en el aire
    const isla = nivel.hongos.slice(1, 4).map(([x, y, r]) => Bosque.crearHongo(x, y, r));
    let sinNube = 0, tH = 0;
    for (let k = 0; k < 210; k++) { // 7 s
        Bosque.actualizarHongos(isla, C.DT); tH += C.DT;
        if (tH > 1.0 && !isla.some((h) => h.nube)) sinNube++;
    }
    assert.equal(sinNube, 0, 'siempre hay al menos una nube de esporas activa tras el primer aviso');
    // D) el secreto (bajo la trayectoria de la balsa 1) está sumergido al inicio, seco tras la válvula 1 y no se coge desde la balsa
    const lago = Lago.crearLago(nivel.lago);
    const [sgx, sgy] = nivel.estrellasGrandes[0];
    assert.equal(sgx, 1770); assert.equal(sgy, 324);
    assert.equal(solidAt(sgx, 360 + 2), true, 'repisa secreta bajo el agua al inicio (top 360)');
    assert.equal(Lago.secoEnLago(lago, 360), false, 'sumergida con el lago en 330');
    assert.ok(Math.hypot(sgx - (1770), (320 - 22) - sgy) > 24, 'de pie en la balsa (pies 320, centro 298) no se alcanza');
    Lago.bajarLago(lago, 1);
    for (let k = 0; k < 40; k++) Lago.actualizarLago(lago, C.DT);
    assert.equal(Lago.secoEnLago(lago, 360), true, 'seca con el lago en 372 (válvula 1)');
    // la balsa 1 llega hasta x=1700 (borde derecho 1790), justo encima de la repisa (1730..1810)
    assert.ok(nivel.balsas[0][4] + 90 >= 1770 && nivel.balsas[0][4] + 90 <= 1810);
});

// Prensar una válvula con la física real: correr, saltar antes de la válvula, colocarse encima y caer con abajo.
function prensarValvula(v, startX) {
    const sol = (x, y) => solidAt(x, y) || Lago.solidValvula(v, x, y);
    const p = createPlayer(startX, 320);
    let disparado = false;
    for (let f = 0; f < 200; f++) {
        const vyAntes = p.vy;
        let input = { right: true, jump: false };
        if (!disparado) {
            if (p.onGround && p.x >= v.x - 42) { disparado = true; input.jump = true; }
        } else if (p.vy < 0) {
            input = { right: p.x < v.x - 12, left: p.x > v.x + 2, jump: true };
        } else {
            input = { right: p.x < v.x - 3, left: p.x > v.x + 3, jump: false, down: true };
        }
        step(p, input, sol);
        if (Lago.tocaValvula(v, p, vyAntes)) { Lago.prensarValvula(v); return { ok: true, p, sol }; }
        if (p.y > 380) break;
    }
    return { ok: false, p, sol };
}

test('nivel 6: la válvula 1 se prensa cayendo con abajo, baja el lago a 372 y descubre la islita de Ruperto', () => {
    const lago = Lago.crearLago(nivel.lago);
    const vs = Lago.crearValvulas(nivel.valvulas);
    const v1 = vs[0];
    const rupTop = nivel.ruperto.y;
    // al inicio la islita está bajo el ácido: no se puede ni pisar
    assert.equal(Lago.secoEnLago(lago, rupTop), false);
    assert.equal(Lago.tocaLago(lago, { x: nivel.ruperto.x, y: rupTop }), true, 'la islita está cubierta por el lago');
    // andar contra la válvula sin caer encima no la activa (es sólida y bloquea)
    {
        const p = createPlayer(5080, 320);
        const sol = (x, y) => solidAt(x, y) || Lago.solidValvula(v1, x, y);
        for (let k = 0; k < 40; k++) step(p, { right: true }, sol);
        assert.equal(v1.estado, 'cerrada', 'correr contra la válvula no la prensa');
        assert.ok(p.x < v1.x - 20, 'la válvula bloquea el paso mientras está cerrada');
    }
    // cayendo con abajo encima sí
    const r = prensarValvula(v1, 5080);
    assert.equal(r.ok, true, 'se prensa cayendo encima con abajo');
    assert.equal(v1.estado, 'prensa');
    assert.equal(Lago.solidValvula(v1, v1.x, v1.y + 10), false, 'prensada queda a ras');
    // la válvula 1 baja el lago suavemente de 330 a 372
    assert.equal(Lago.bajarLago(lago, v1.paso), true);
    assert.equal(lago.objetivo, 372);
    let llega = 0;
    for (let k = 0; k < 40; k++) if (Lago.actualizarLago(lago, C.DT) === 'llega') llega++;
    assert.equal(llega, 1);
    assert.equal(lago.nivel, 372);
    assert.equal(Lago.secoEnLago(lago, rupTop), true, 'islita seca tras la válvula 1');
    assert.equal(Lago.tocaLago(lago, { x: nivel.ruperto.x, y: rupTop }), false, 'ya no toca el ácido en la islita');
    // se puede cruzar de I8 a la islita por S4 y S5 (hundibles) con el controlador
    const hund = Marea.crearHundibles(nivel.hundibles);
    const solH = (x, y) => solidAt(x, y) || Marea.solidHundibles(hund, x, y) || Lago.solidValvula(v1, x, y);
    const p = r.p;
    p.x = 5060; p.y = 320; p.vx = 0; p.vy = 0; p.onGround = true;
    let rescate = false, acido = 0;
    const s4 = hund[3], s5 = hund[4];
    for (let f = 0; f < 200; f++) {
        // autopilot: correr y saltar al borde de cada apoyo
        let input = { right: true, jump: false };
        if (p.onGround) {
            let borde = 100000;
            for (const [sx, sy, sw] of nivel.solidos) if (p.x >= sx - 2 && p.x <= sx + sw + 2 && Math.abs(p.y - sy) < 8) borde = Math.min(borde, sx + sw);
            for (const h of [s4, s5]) if (h.estado !== 'hundida' && p.x >= h.x - 2 && p.x <= h.x + h.w + 2 && Math.abs(p.y - h.y) < 8) borde = Math.min(borde, h.x + h.w);
            if (borde - p.x <= 16) input.jump = !p.prevJump;
        } else input.jump = p.vy < 0;
        step(p, input, solH);
        for (const ev of Marea.actualizarHundibles(hund, p, C.DT, { pesoExtra: () => false })) { /* ciclo de las hundibles */ }
        if (Lago.tocaLago(lago, p)) acido++;
        if (Math.hypot(p.x - nivel.ruperto.x, p.y - (rupTop - 20)) < 32) { rescate = true; break; }
        if (p.y > 460) break;
    }
    assert.equal(acido, 0, 'no toca el ácido tras bajar el lago');
    assert.equal(rescate, true, 'llega a la islita y toca a Ruperto: x=' + p.x.toFixed(1) + ' y=' + p.y.toFixed(1));
});

test('nivel 6: la válvula 2 opcional drena a 414, seca la plataforma baja (LowC) y se puede volver a la islita', () => {
    const lago = Lago.crearLago(nivel.lago);
    const vs = Lago.crearValvulas(nivel.valvulas);
    const v2 = vs[1];
    // antes de la 2.ª válvula, LowC (top 394) está bajo el ácido tras la válvula 1 (lago 372)
    Lago.bajarLago(lago, 1);
    for (let k = 0; k < 40; k++) Lago.actualizarLago(lago, C.DT);
    assert.equal(Lago.secoEnLago(lago, 394), false, 'LowC bajo el ácido con el lago en 372');
    // la válvula 2 está en I10 (5620..5780, top 320) y se prensa igual
    const r = prensarValvula(v2, 5660);
    assert.equal(r.ok, true, 'válvula 2 prensada cayendo con abajo');
    assert.equal(r.p.x > 5620 && r.p.x < 5780, true);
    // vuelve a pulsarla no repite (ya está prensada)
    assert.equal(Lago.prensarValvula(v2), false);
    assert.equal(Lago.bajarLago(lago, v2.paso), true);
    assert.equal(lago.objetivo, 414);
    for (let k = 0; k < 40; k++) Lago.actualizarLago(lago, C.DT);
    assert.equal(lago.nivel, 414);
    assert.equal(Lago.secoEnLago(lago, 394), true, 'LowC seca con el lago en 414');
    assert.equal(Lago.tocaLago(lago, { x: 5600, y: 394 }), false);
    // las 2 estrellas de LowC (5596,358) y (5612,358) quedan alcanzables y no están en ningún sólido
    assert.ok(nivel.estrellas.some(([x, y]) => x === 5596 && y === 358));
    assert.ok(nivel.estrellas.some(([x, y]) => x === 5612 && y === 358));
    // caer desde la islita de Ruperto a LowC y volver saltando a la islita
    const sol = (x, y) => solidAt(x, y);
    {
        const p = createPlayer(5560, 352);
        let cayo = false;
        for (let f = 0; f < 90; f++) { step(p, { right: true }, sol); if (p.onGround && Math.abs(p.y - 394) < 8) { cayo = true; break; } }
        assert.equal(cayo, true, 'se cae desde la islita a la plataforma baja');
        assert.ok(p.x > 5580 && p.x < 5660);
    }
    {
        let ok = false, det = '';
        for (const sx of [5590, 5600, 5610]) {
            const p = createPlayer(sx, 394);
            let salto = false;
            for (let f = 0; f < 120; f++) {
                step(p, { left: true, jump: true }, sol);
                if (p.vy < -100) salto = true;
                if (salto && p.onGround) break;
            }
            if (p.onGround && Math.abs(p.y - 352) < 8 && p.x <= 5580) { ok = true; det = p.x.toFixed(1) + ',' + p.y.toFixed(1); break; }
        }
        assert.equal(ok, true, 'saltar desde LowC en el hueco libre (5580..5620) y volver a la islita: ' + det);
    }
});

test('nivel 6: la liana cruza de la isla de los honguitos a la roca flotante y el lancero del río cae al ácido', () => {
    // A) liana (3170, 205) desde I4 (top 320) hasta S3/R
    const hind = Marea.crearHundibles(nivel.hundibles);
    const sol = (x, y) => solidAt(x, y) || Marea.solidHundibles(hind, x, y);
    const p = createPlayer(3060, 320);
    const lianas = Bosque.crearLianas(nivel.lianas);
    let la = null, prevJ = false, ag = false, solt = false, soltando = 0, ok = false, t = 0;
    for (let f = 0; f < 400 && t < 9; f++, t += C.DT) {
        let input = { right: true, jump: false };
        if (la) {
            if (soltando === 0) { if (la.theta > 0.58 && la.omega > 0) soltando = 1; input = { jump: false }; }
            else if (soltando === 1) { soltando = 2; input = { jump: false }; }
            else { soltando = 0; input = { jump: true }; }
            for (const l of lianas) if (l !== la) Bosque.actualizarLiana(l, C.DT);
            if (input.jump && !prevJ) {
                Bosque.actualizarColgada(la, C.DT, input);
                const vel = Bosque.soltarLiana(la);
                p.vx = vel.vx; p.vy = vel.vy; p.coyote = 0; la = null; solt = true; prevJ = true;
            } else {
                Bosque.actualizarColgada(la, C.DT, input);
                const c = Bosque.cuerpoColgando(la);
                p.x = c.x; p.y = c.y; p.vx = 0; p.vy = 0; p.onGround = false; p.prevJump = Boolean(input.jump); prevJ = Boolean(input.jump);
                ag = true;
                continue;
            }
        } else {
            input = { right: true, jump: p.onGround ? (p.x >= 3092) : p.vy < 0 };
            if (solt) input = { right: true, jump: false };
            prevJ = Boolean(input.jump);
        }
        step(p, input, sol);
        if (!la && !p.onGround) {
            for (const l of lianas) if (Bosque.puedeAgarrar(l, p)) {
                Bosque.agarrarLiana(l, p); la = l; prevJ = Boolean(input.jump);
                const c = Bosque.cuerpoColgando(l); p.x = c.x; p.y = c.y; p.vx = 0; p.vy = 0; p.dashes = C.MAX_DASHES; ag = true; break;
            }
        }
        if (solt && p.onGround) { ok = true; break; }
    }
    assert.equal(ag, true, 'se agarra a la liana saltando desde I4');
    assert.equal(solt, true, 'se suelta con salto');
    assert.equal(ok, true, 'aterriza en S3 (3230..3310) o en la roca: x=' + p.x.toFixed(1) + ' y=' + p.y.toFixed(1));
    assert.ok(p.x >= 3230 && p.x <= 3440 && Math.abs(p.y - 320) < 8);
    // B) el lancero de I6 (4690..4830) persigue a un objetivo al borde izquierdo, se queda sin suelo y cae
    const spear = Enemigos.createEnemy('spear', 4760, 320, { dir: -1, minX: 4700, maxX: 4800 });
    const solE = (x, y) => solidAt(x, y);
    let cayo = false;
    for (let f = 0; f < 120; f++) {
        Enemigos.updateEnemy(spear, { x: 4670, y: 320, onGround: false, vy: 0 }, C.DT, solE);
        if (spear.state === 'fall') { cayo = true; break; }
    }
    assert.equal(cayo, true, 'el lancero termina en el ácido por su propio impulso (estado fall)');
});
