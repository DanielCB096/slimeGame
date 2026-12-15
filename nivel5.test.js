'use strict';
// Pruebas del nivel 5 (Mundo 2 · Nivel 2): La Cueva de la Marea Ácida.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { C, createPlayer, step } = require('./controller.js');
const Marea = require('./marea.js');
const Enemigos = require('./enemies.js');

// Extrae los datos de NIVELES de escena.js para comprobar La Cueva de la Marea Ácida (índice 4).
const src = fs.readFileSync(path.join(__dirname, 'escena.js'), 'utf8');
const NIVELES = eval(src.match(/const NIVELES = (\[[\s\S]*?\n    \]);/)[1]);
const nivel = NIVELES[4];
const solidAt = (x, y) => nivel.solidos.some(([sx, sy, sw, sh]) => x >= sx && x <= sx + sw && y > sy && y <= sy + sh);
const solidConHundibles = (x, y) => solidAt(x, y) || Marea.solidHundibles(Marea.crearHundibles(nivel.hundibles), x, y);

test('nivel 5 (La Cueva de la Marea Ácida): 30 estrellas, 2 banderas, 4 mareas, 7 plataformas que se hunden, 3 hongos y 4 enemigos', () => {
    assert.equal(nivel.nombre, 'La Cueva de la Marea Ácida');
    assert.equal(nivel.tema, 'marea');
    assert.equal(nivel.estrellas.length, 30);
    assert.equal(nivel.banderas.length, 2);
    assert.equal(nivel.estrellasGrandes.length, 1, 'secreto de la repisa alta (planeo de Brisa)');
    assert.equal(nivel.mareas.length, 4, '4 zonas de marea');
    assert.equal(nivel.hundibles.length, 7, '4 en la cadena del lago + 3 en la compuerta');
    assert.equal(nivel.hundibles.filter((h) => h[3]).length, 1, 'solo la del medio de la cadena lleva Saltarín');
    assert.equal(nivel.hongos.length, 3);
    assert.deepEqual(nivel.lianas, []);
    const porTipo = {};
    for (const [t] of nivel.enemigos) porTipo[t] = (porTipo[t] || 0) + 1;
    assert.deepEqual(porTipo, { thrower: 1, jumper: 1, spear: 1, dart: 1 }, '1 lanzarrocas, 1 saltarín, 1 lancero y 1 lanzadardos');
    assert.equal(nivel.trampas.filter(([t]) => t === 'estalactita').length, 5, '5 estalactitas');
    assert.equal(nivel.trampas.filter(([t]) => t === 'piedra').length, 0);
    assert.equal(nivel.pinchos.length + nivel.rodillos.length + nivel.charcos.length + nivel.agua.length, 0);
    assert.ok(nivel.bocaCompuerta && nivel.sinCueva && nivel.caidaY);
    assert.equal(nivel.lagos.length, 2, 'lago del lanzarrocas y lago de la cadena');
    // banderas: repisa de las estalactitas (tramo 2) y primera repisa de refugio (tramo 4)
    assert.deepEqual(nivel.banderas, [{ x: 1460, y: 302 }, { x: 4575, y: 266 }]);
    // ninguna estrella dentro de un bloque sólido
    for (const [x, y] of nivel.estrellas) assert.equal(solidAt(x, y), false, `estrella en sólido (${x},${y})`);
    for (const [x, y] of nivel.estrellasGrandes) assert.equal(solidAt(x, y), false, `estrella grande en sólido (${x},${y})`);
    // enemigos con suelo (el saltarín va sobre la plataforma que se hunde del medio), hongos y banderas
    for (const [t, x, y] of nivel.enemigos) {
        const sobreHundible = nivel.hundibles.some(([hx, hy, hw]) => x >= hx && x <= hx + hw && y === hy);
        assert.ok(solidAt(x, y + 2) || sobreHundible, `enemigo sin suelo: ${t} en (${x},${y})`);
    }
    for (const [x, y] of nivel.hongos) assert.equal(solidAt(x, y + 2), true, `hongo sin suelo (${x},${y})`);
    for (const b of nivel.banderas) assert.equal(solidAt(b.x, b.y + 2), true, `bandera sin suelo (${b.x},${b.y})`);
});

test('nivel 5: los 26 saltos obligatorios se alcanzan con la física del controlador', () => {
    const saltos = [
        // [borde de despegue, y, x mín, x máx, y objetivo, nombre, lead, x inicial]
        [660, 390, 660, 730, 346, 'suelo -> escalón del puente', 18, 600],
        [730, 346, 740, 1170, 302, 'escalón -> puente sobre la marea T1', 8],
        [1170, 302, 1200, 1760, 390, 'puente -> orilla de las estalactitas', 16],
        [1280, 390, 1280, 1370, 346, 'suelo -> repisa A1', 16, 1210],
        [1370, 346, 1400, 1530, 302, 'A1 -> repisa de la bandera 1 (A2)', 2],
        [1530, 302, 1580, 1670, 262, 'A2 -> A3 (ruta alta de Brisa)', 2],
        [1760, 390, 1820, 2526, 390, 'orilla -> orilla del lanzarrocas (lago de 60)', 2],
        [2526, 390, 2570, 2646, 352, 'orilla -> plataforma L1 de la marea T2', 2],
        [2646, 352, 2706, 2782, 352, 'L1 -> L2', 2],
        [2782, 352, 2820, 3240, 390, 'L2 -> orilla de las plataformas que se hunden', 2],
        [3240, 390, 3290, 3378, 360, 'orilla -> S1 de la cadena', 2, 3175],
        [3378, 360, 3424, 3512, 360, 'S1 -> S2', 2],
        [3512, 360, 3558, 3646, 360, 'S2 -> S3 (la del Saltarín)', 2],
        [3646, 360, 3692, 3780, 360, 'S3 -> S4', 2],
        [3780, 360, 3830, 4290, 390, 'S4 -> orilla de la marea alta', 2],
        [4290, 390, 4310, 4380, 350, 'orilla -> P1 de la sala de la marea alta', 2, 4230],
        [4380, 350, 4420, 4490, 306, 'P1 -> P2', 2],
        [4490, 306, 4520, 4640, 266, 'P2 -> refugio R1 (bandera 2)', 2],
        [4640, 266, 4680, 4750, 310, 'R1 -> P3', 16],
        [4750, 310, 4790, 4920, 352, 'P3 -> repisa baja del lancero', 2],
        [4920, 352, 4980, 5400, 390, 'repisa baja -> orilla de la compuerta', 2],
        [5400, 390, 5430, 5514, 376, 'orilla -> S5', 2, 5340],
        [5514, 376, 5552, 5636, 376, 'S5 -> S6', 2],
        [5636, 376, 5676, 5752, 330, 'S6 -> plataforma fija P (refugio de la compuerta)', 2],
        [5752, 330, 5796, 5880, 376, 'P -> S7', 2],
        [5880, 376, 5920, 6680, 390, 'S7 -> atrio de la compuerta (meta)', 2]
    ];
    for (const [edgeX, y, x0, x1, ty, nombre, lead, startX] of saltos) {
        const p = createPlayer(startX == null ? edgeX - 70 : startX, y);
        let salto = false;
        for (let f = 0; f < 300; f++) {
            const jump = p.onGround ? p.x >= edgeX - lead : true;
            step(p, { right: true, jump }, solidConHundibles);
            if (p.vy < -100) salto = true;
            if (salto && p.onGround) break;
        }
        assert.ok(salto && p.onGround && p.x >= x0 - 2 && p.x <= x1 + 2 && Math.abs(p.y - ty) < 8,
            `${nombre}: aterriza en x=${p.x.toFixed(1)}, y=${p.y.toFixed(1)} (esperado x ${x0}..${x1}, y≈${ty})`);
    }
});

test('nivel 5: contexto de las mareas, refugios, hongos y dardos de la compuerta', () => {
    const [T1, T2, T3, T4] = nivel.mareas;
    // T1: bajo el puente seguro (top 302 < yAlta 330) y con el ciclo 4/2/4 del documento
    assert.equal(T1.subida, 4); assert.equal(T1.alta, 2); assert.equal(T1.bajada, 4);
    assert.ok(nivel.solidos.some(([x, y, w]) => x === 740 && y === 302 && w === 430));
    assert.ok(302 < T1.yAlta, 'el puente queda por encima de la marea alta');
    // T2: las dos plataformas bajas (top 352) se cubren con la marea alta (336)
    assert.ok(T2.yAlta < 352 && T2.yAlta < T2.yBaja);
    // T3: la del documento «más alta y rápida (3 / 1,5 / 3 s)»; refugios (266) secos; P1/P3/baja se inundan
    assert.equal(T3.subida, 3); assert.equal(T3.alta, 1.5); assert.equal(T3.bajada, 3);
    assert.ok(T3.yAlta < T1.yAlta, 'la marea de la sala alta llega más arriba que la de la entrada');
    assert.ok(266 < T3.yAlta, 'el refugio R1 (266) queda por encima de la marea alta');
    assert.ok(350 > T3.yAlta && 310 > T3.yAlta && 352 > T3.yAlta, 'P1, P3 y la repisa baja se inundan con la marea alta');
    // el 3.er hongo está en el refugio (dormirse ahí solo cuesta tiempo)
    assert.equal(nivel.hongos[2][0], 4605);
    assert.equal(nivel.hongos[2][1], 266);
    // T4: cubre las 3 plataformas que se hunden (top 376) pero deja seca la plataforma fija P (top 330)
    assert.ok(376 > T4.yAlta && 330 < T4.yAlta, 'S5..S7 se inundan; P queda como refugio');
    // Saltarín de la del medio: su x coincide con el centro de S3 (la única con doble)
    const s3 = nivel.hundibles.find((h) => h[3]);
    const jumper = nivel.enemigos.find(([t]) => t === 'jumper');
    assert.equal(jumper[1], s3[0] + s3[2] / 2);
    assert.equal(jumper[2], s3[1]);
    // el dardo del lanzadardos (y=390 -> vuela a 371) da al slime de pie sobre las plataformas (top 376)
    const dart = nivel.enemigos.find(([t]) => t === 'dart');
    const yDardo = dart[2] - Enemigos.E.DART_Y;
    for (const [hx, hy, hw] of nivel.hundibles.slice(4)) {
        assert.ok(yDardo >= hy - C.HIT_H && yDardo <= hy, `el dardo (${yDardo}) alcanza al slime sobre la plataforma en ${hy}`);
    }
    // línea de visión despejada entre el lanzadardos (6000) y las plataformas de la compuerta
    for (let x = 5470; x < 5978; x += 8) assert.equal(solidAt(x, yDardo), false, 'nada tapa el dardo en x=' + x);
    // estalactitas del techo en la cueva
    assert.equal(nivel.trampas.every(([t, x, y]) => t === 'estalactita' && y === 34), true);
});

// Autopilot: correr hacia la derecha y saltar al borde de cada apoyo (los hundibles bajan mientras se pisan).
function apoyoEn(p, hundibles, x, y) {
    const ss = nivel.solidos.map(([sx, sy, sw]) => ({ x: sx, y: sy, w: sw, id: 's' }));
    for (let i = 0; i < hundibles.length; i++) { const h = hundibles[i]; if (h.estado !== 'hundida') ss.push({ x: h.x, y: h.y, w: h.w, id: i }); }
    let best = null;
    for (const o of ss) if (x >= o.x - 2 && x <= o.x + o.w + 2 && Math.abs(y - o.y) < 8) if (!best || o.y < best.y) best = o;
    return best;
}

test('nivel 5: la cadena de 4 plataformas que se hunden se cruza corriendo; la del Saltarín se hunde el doble', () => {
    const p = createPlayer(3090, 390); // sobre el suelo del tramo 3 (2820..3240)
    const hs = Marea.crearHundibles(nivel.hundibles);
    const sol = (x, y) => solidAt(x, y) || Marea.solidHundibles(hs, x, y);
    const tAviso = {}, tHunde = {};
    let t = 0, acido = 0, cruzo = false;
    for (let f = 0; f < 20 / C.DT; f++, t += C.DT) {
        const input = { right: true, jump: false };
        const a = p.onGround ? apoyoEn(p, hs, p.x, p.y) : null;
        if (p.onGround) {
            if (a && a.x + a.w - p.x <= 8) input.jump = !p.prevJump;
        } else input.jump = p.vy < 0;
        step(p, input, sol);
        const peso = (i, pl) => Boolean(pl.doble && i === 2); // Saltarín vivo sobre S3
        for (const ev of Marea.actualizarHundibles(hs, p, C.DT, { pesoExtra: peso })) {
            if (ev.tipo === 'aviso') tAviso[ev.i] = t;
            else if (ev.tipo === 'hunde') tHunde[ev.i] = t;
        }
        for (const m of Marea.crearMareas(nivel.mareas)) { Marea.actualizarMarea(m, C.DT); if (Marea.tocaMarea(m, p)) acido++; }
        for (const [lx0, lx1, ly] of (nivel.lagos || [])) if (p.x >= lx0 && p.x <= lx1 && p.y > ly) acido++;
        if (p.y > 480) break;
        if (p.onGround && p.x >= 3835) { cruzo = true; break; }
    }
    assert.equal(cruzo, true, 'cruza la cadena y llega a la orilla de la marea alta: x=' + p.x.toFixed(1) + ' y=' + p.y.toFixed(1));
    assert.equal(acido, 0, 'no toca el lago de ácido');
    for (let i = 0; i < 4; i++) assert.ok(tAviso[i] != null, 'la plataforma ' + i + ' avisa al pisarla');
    // S3 (con el Saltarín) aguanta ~1 s; las demás ~2 s
    assert.ok(tHunde[2] != null, 'S3 se hunde del todo');
    assert.ok(tHunde[2] - tAviso[2] >= 0.9 && tHunde[2] - tAviso[2] <= 1.2, 'S3 se hunde el doble de rápido: ' + (tHunde[2] - tAviso[2]).toFixed(2) + ' s');
    for (const i of [0, 1]) {
        assert.ok(tHunde[i] != null, 'S' + (i + 1) + ' se hunde del todo');
        const d = tHunde[i] - tAviso[i];
        assert.ok(d >= 1.85 && d <= 2.15, 'S' + (i + 1) + ' aguanta ~2 s: ' + d.toFixed(2) + ' s');
    }
    // S4 también se queda hundiendo o hundida (el slime ya saltó a la orilla)
    assert.notEqual(hs[3].estado, 'firme', 'S4 sigue su ciclo de hundimiento: ' + hs[3].estado);
});

test('nivel 5: la compuerta se cruza con ritmo (S5, S6, refugio en P esperando la marea, S7 y orilla)', () => {
    const p = createPlayer(5388, 390); // orilla G6 (4980..5400)
    const hs = Marea.crearHundibles(nivel.hundibles);
    const ms = Marea.crearMareas(nivel.mareas);
    const m4 = ms[3];
    const sol = (x, y) => solidAt(x, y) || Marea.solidHundibles(hs, x, y);
    // esperar a que la marea de la compuerta esté baja (empieza su reposo)
    for (let k = 0; k < 4000; k++) { const prev = m4.fase; Marea.actualizarMarea(m4, C.DT); if (prev !== 'reposo' && m4.fase === 'reposo') break; }
    let t = 0, acido = 0, enRefugio = 0, cruzo = false, esperas = 0;
    for (let f = 0; f < 30 / C.DT; f++, t += C.DT) {
        const input = { right: true, jump: false };
        const a = p.onGround ? apoyoEn(p, hs, p.x, p.y) : null;
        const sobreP = a && a.id === 's' && a.x === 5676; // plataforma fija P (top 330)
        const puedeSalir = m4.fase === 'reposo' || (m4.fase === 'baja' && m4.nivel >= 390);
        if (sobreP && !puedeSalir) { input.right = false; esperas++; }
        else if (p.onGround) { if (a && a.x + a.w - p.x <= 8) input.jump = !p.prevJump; }
        else input.jump = p.vy < 0;
        step(p, input, sol);
        if (sobreP) enRefugio++;
        for (const ev of Marea.actualizarHundibles(hs, p, C.DT, { pesoExtra: () => false })) { if (ev.tipo === 'aviso' && ev.i >= 4) enRefugio += 0; }
        for (const m of ms) { Marea.actualizarMarea(m, C.DT); if (Marea.tocaMarea(m, p)) acido++; }
        for (const [lx0, lx1, ly] of (nivel.lagos || [])) if (p.x >= lx0 && p.x <= lx1 && p.y > ly) acido++;
        if (p.y > 485) break;
        if (p.onGround && p.x >= 5930) { cruzo = true; break; }
    }
    assert.equal(cruzo, true, 'cruza la compuerta y llega al atrio: x=' + p.x.toFixed(1) + ' y=' + p.y.toFixed(1));
    assert.equal(acido, 0, 'no toca el ácido de la marea');
    assert.ok(enRefugio > 10, 'pisa la plataforma fija P');
    assert.ok(esperas > 60, 'espera en el refugio a que baje la marea: ' + esperas + ' ticks');
    assert.ok(t > 8, 'la espera en el refugio forma parte del ritmo: ' + t.toFixed(1) + ' s');
});

test('nivel 5: la repisa secreta (A4) solo se alcanza con el planeo de Brisa; el slime cae a la orilla', () => {
    function saltarDesdeA3(personaje, holdUntil) {
        const p = createPlayer(1600, 262, personaje); // sobre A3 (1580..1670, top 262)
        let salto = false;
        for (let f = 0; f < 300; f++) {
            let jump;
            if (!salto) jump = p.onGround ? p.x >= 1662 : true;
            else jump = p.x < holdUntil;
            step(p, { right: true, jump }, solidAt);
            if (p.vy < -100) salto = true;
            if (salto && p.onGround) break;
        }
        return { x: p.x, y: p.y, onGround: p.onGround };
    }
    const brisa = saltarDesdeA3('brisa', 1830);
    assert.equal(brisa.onGround, true);
    assert.ok(brisa.x >= 1810 && brisa.x <= 1910 && Math.abs(brisa.y - 300) < 8, 'Brisa planea y aterriza en A4 (1810..1910, top 300): ' + brisa.x.toFixed(1) + ',' + brisa.y.toFixed(1));
    const slime = saltarDesdeA3('slime', 1830);
    assert.equal(slime.onGround, true);
    assert.ok(slime.y > 380, 'el slime no llega a A4 y cae a la orilla (x=' + slime.x.toFixed(1) + ', y=' + slime.y.toFixed(1) + ')');
    // la estrella grande secreta está sobre A4
    assert.deepEqual(nivel.estrellasGrandes, [[1860, 262]]);
});
