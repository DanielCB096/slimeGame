'use strict';
// Pruebas del nivel 9 (Mundo 3 · Nivel 3): Las Torres y el Tejado.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { C, createPlayer, step } = require('./controller.js');
const Puente = require('./puente.js');
const Tejado = require('./tejado.js');

const src = fs.readFileSync(path.join(__dirname, 'escena.js'), 'utf8');
const NIVELES = eval(src.match(/const NIVELES = (\[[\s\S]*?\]);\r?\n    let nivelIdx/)[1]);
const nivel = NIVELES[8];
const solidAt = (x, y) => nivel.solidos.some(([sx, sy, sw, sh]) => x >= sx && x <= sx + sw && y > sy && y <= sy + sh);

test('nivel 9 (Las Torres y el Tejado): 30 estrellas, 2 banderas, 10 tejas frágiles, 3 vigías y 4 ráfagas; la meta sigue a la Cueva luminosa', () => {
    assert.equal(nivel.nombre, 'Las Torres y el Tejado');
    assert.equal(nivel.tema, 'tejado');
    assert.equal(nivel.ancho, 6600);
    assert.equal(Boolean(nivel.bocaCapitan), false, 'el Capitán pasó a ser el jefe final después de Ruinas del atardecer');
    assert.equal(Boolean(nivel.jefe), false);
    assert.equal(nivel.estrellas.length, 30);
    assert.deepEqual(nivel.banderas, [{ x: 1200, y: 282 }, { x: 5310, y: 390 }]);
    assert.equal(nivel.estrellasGrandes.length, 1, 'secreto del tejado del Capitán');
    assert.equal(nivel.puente.length, 10, '2 puentes de 5 tejas frágiles');
    assert.equal(nivel.redes.length, 2);
    assert.deepEqual(nivel.redes, [[3340, 348], [3780, 348]]);
    assert.equal(nivel.vigias.length, 3, '3 vigías con catapulta');
    assert.equal(nivel.rafagas.length, 4, '4 zonas de ráfaga de viento');
    assert.equal(nivel.charcos.length + nivel.trampas.length + nivel.pinchos.length + nivel.rodillos.length + nivel.agua.length + nivel.hongos.length + nivel.lianas.length, 0);
    const porTipo = {};
    for (const [t] of nivel.enemigos) porTipo[t] = (porTipo[t] || 0) + 1;
    assert.deepEqual(porTipo, { dart: 1, spear: 2, spikes: 1 });
    // las dos pasarelas de tejas cubren exactamente sus huecos
    const tramos = [[1330, 1510], [3960, 4140]];
    for (const [a, b] of tramos) {
        const tejas = nivel.puente.filter(([x]) => x >= a && x < b).sort((p, q) => p[0] - q[0]);
        assert.equal(tejas.length, 5, '5 tejas en ' + a + '..' + b);
        let x = a;
        for (const [tx, ty, tw] of tejas) { assert.equal(tx, x, 'tejas contiguas en ' + tx); assert.equal(ty, 390); assert.equal(tw, 36); x += tw; }
        assert.equal(x, b, 'las tejas llegan al siguiente suelo');
        assert.equal(solidAt(a - 1, 392), true, 'hay suelo antes de las tejas');
        assert.equal(solidAt(b, 392), true, 'hay suelo después de las tejas');
        assert.equal(solidAt((a + b) / 2, 392), false, 'bajo las tejas hay hueco');
    }
    // nada dentro de sólidos
    for (const [x, y] of nivel.estrellas) assert.equal(solidAt(x, y), false, `estrella en sólido (${x},${y})`);
    for (const [x, y] of nivel.estrellasGrandes) assert.equal(solidAt(x, y), false, `estrella grande en sólido (${x},${y})`);
    for (const [t, x, y] of nivel.enemigos) assert.equal(solidAt(x, y + 2), true, `enemigo sin suelo: ${t} en (${x},${y})`);
    for (const [x, y] of nivel.vigias) assert.equal(solidAt(x, y + 2), true, `vigía sin suelo en (${x},${y})`);
    for (const [x, y] of nivel.redes) assert.equal(solidAt(x, y + 44), true, `red sin suelo en (${x},${y})`);
    for (const b of nivel.banderas) assert.equal(solidAt(b.x, b.y + 2), true);
    // cada ráfaga cubre su hueco (el jugador en el aire dentro de la zona)
    const huecosRafaga = [[770, 960, 900], [2600, 2830, 2720], [4380, 4560, 4460], [5100, 5300, 5200]];
    for (const [x0, x1, gapX] of huecosRafaga) {
        const r = nivel.rafagas.find((q) => q[0] === x0 && q[1] === x1);
        assert.ok(r, 'ráfaga en ' + x0 + '..' + x1);
        assert.ok(gapX >= x0 && gapX <= x1, 'la ráfaga cubre el hueco de ' + gapX);
        assert.equal(r[2], 150); assert.equal(r[3], 415); assert.equal(r[4], -1);
    }
});

function saltarGap(edge, nextX, opts = {}) {
    const p = createPlayer(edge - 70, 390);
    let salto = false;
    const rafagas = opts.rafagas || null;
    for (let f = 0; f < 240; f++) {
        const jump = p.onGround ? p.x >= edge - (opts.lead == null ? 2 : opts.lead) : true;
        step(p, { right: true, jump }, solidAt);
        if (rafagas && !p.onGround) {
            const emp = Tejado.empujeEn(rafagas, p.x, p.y - 16);
            if (emp) p.x += emp * C.DT;
        }
        if (p.vy < -100) salto = true;
        if (p.y > 460) return { cayo: true, x: p.x };
        if (salto && p.onGround) break;
    }
    return p;
}

test('nivel 9: todos los huecos se cruzan con la física real del controlador (en calma)', () => {
    const gaps = [
        [900, 960, 'azotea -> campanario'],
        [1810, 1870, 'campanario -> torre del reloj'],
        [2300, 2360, 'campanario alto -> torre del reloj'],
        [2720, 2790, 'hueco ancho de la torre (70 px)'],
        [3160, 3220, 'torre del reloj -> tejado inclinado'],
        [3600, 3660, 'tejado -> pasarela de tejas'],
        [4460, 4520, 'tejado -> azotea alta'],
        [4820, 4880, 'azotea -> azotea alta'],
        [5200, 5260, 'azotea alta -> mirador'],
        [5560, 5620, 'mirador -> tejado del Capitán']
    ];
    for (const [edge, next, nombre] of gaps) {
        const r = saltarGap(edge, next);
        assert.ok(!r.cayo && r.onGround && r.x >= next - 2 && r.x <= next + 200 && Math.abs(r.y - 390) < 8,
            `${nombre}: aterriza en x=${r.x.toFixed(1)} y=${r.y.toFixed(1)}`);
    }
});

test('nivel 9: las ráfagas empujan en el aire y obligan a saltar en calma', () => {
    // en racha el primer hueco no se cruza (empuja a la izquierda)
    const racha = Tejado.crearRafagas(nivel.rafagas);
    for (let i = 0; i < 30; i++) Tejado.actualizarRafagas(racha, C.DT); // 1.0 s -> racha
    assert.equal(racha[0].estado, 'racha');
    const conViento = saltarGap(900, 960, { rafagas: racha });
    assert.ok(conViento.cayo || conViento.x < 955 || !conViento.onGround, 'con racha no se cruza el hueco 900: ' + (conViento.x || 0).toFixed(1));
    // en calma sí se cruza
    for (let i = 0; i < 50; i++) Tejado.actualizarRafagas(racha, C.DT); // +1.67 s -> calma
    assert.equal(racha[0].estado, 'calma');
    const enCalma = saltarGap(900, 960, { rafagas: racha });
    assert.ok(!enCalma.cayo && enCalma.onGround && enCalma.x >= 960 && Math.abs(enCalma.y - 390) < 8, 'en calma sí cruza');
    // también se cruza el hueco ancho de la torre (70 px) en calma
    const ancho = saltarGap(2720, 2790);
    assert.ok(ancho.onGround && ancho.x >= 2790, 'hueco de 70 px: x=' + ancho.x.toFixed(1));
});

test('nivel 9: las pasarelas de tejas se cruzan corriendo y cada teja se cae a los 0,5 s si te quedas encima', () => {
    const tablas = Puente.crearTablas(nivel.puente);
    const sol = (x, y) => solidAt(x, y) || Puente.solidAtTablas(tablas, x, y);
    const p = createPlayer(1280, 390);
    let avisos = 0, caidas = 0, cruzo = false;
    for (let f = 0; f < 260; f++) {
        step(p, { right: true }, sol);
        for (const e of Puente.actualizarTablas(tablas, p, C.DT)) { if (e.tipo === 'aviso') avisos++; else if (e.tipo === 'cae') caidas++; }
        if (p.x >= 1512 && p.onGround) { cruzo = true; break; }
    }
    assert.equal(cruzo, true, 'cruza las 5 tejas corriendo: x=' + p.x.toFixed(1));
    assert.ok(avisos >= 4 && caidas >= 4, `crujen (${avisos}) y caen detrás (${caidas})`);
    // quedarse quieto encima de una teja: se cae a los ~0,5 s
    const tablas2 = Puente.crearTablas(nivel.puente);
    const sol2 = (x, y) => solidAt(x, y) || Puente.solidAtTablas(tablas2, x, y);
    const q = createPlayer(1390, 390);
    let seCayo = false;
    for (let f = 0; f < 60; f++) {
        step(q, {}, sol2);
        for (const e of Puente.actualizarTablas(tablas2, q, C.DT)) if (e.tipo === 'cae') seCayo = true;
        if (seCayo) break;
    }
    assert.equal(seCayo, true, 'la teja se cae a los ~0,5 s');
    assert.equal(Puente.esSolida(tablas2.find((t) => t.x <= 1390 && 1390 <= t.x + t.w)), false, 'la teja pisada deja de ser sólida');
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
        if (salto && p.onGround && Math.abs(p.y - yObj) < 8 && p.x >= x0 - 2 && p.x <= x1 + 2) return p;
    }
    return null;
}

test('nivel 9: las torres y el tejado del Capitán se escalonan y el secreto se recoge saltando', () => {
    const subidas = [
        [150, 390, 200, 340, 200, 310, 'suelo -> cornisa 1'],
        [250, 340, 360, 296, 360, 470, 'cornisa 1 -> cornisa 2'],
        [630, 390, 690, 336, 690, 790, 'suelo -> cornisa 3'],
        [970, 390, 1010, 332, 1010, 1120, 'suelo -> campana 1'],
        [1060, 332, 1160, 282, 1160, 1270, 'campana 1 -> bandera 1'],
        [1540, 390, 1580, 330, 1580, 1700, 'suelo -> mirador del campanario'],
        [1630, 330, 1760, 280, 1760, 1870, 'mirador -> campanario alto'],
        [2440, 390, 2480, 332, 2480, 2590, 'suelo -> torre del reloj 1'],
        [2530, 332, 2640, 282, 2640, 2750, 'torre del reloj 1 -> 2'],
        [2840, 390, 2880, 330, 2880, 2990, 'suelo -> torre del reloj 3'],
        [2930, 330, 3040, 280, 3040, 3150, 'torre del reloj 3 -> 4'],
        [4970, 390, 5020, 332, 5020, 5130, 'suelo -> mirador de la azotea'],
        [5660, 390, 5700, 330, 5700, 5810, 'tejado -> torre 1'],
        [5760, 330, 5870, 282, 5870, 5980, 'torre 1 -> torre 2'],
        [5930, 282, 6030, 236, 6030, 6150, 'torre 2 -> torre 3']
    ];
    for (const [sx, sy, borde, ty, x0, x1, nombre] of subidas) {
        const r = saltarA(sx, sy, borde, ty, x0, x1);
        assert.ok(r, `${nombre}: no se alcanza (aterriza en x=${r ? r.x.toFixed(1) : '?'})`);
    }
    // la estrella grande secreta está sobre la 3.ª torre y se recoge saltando desde ella
    const [sgx, sgy] = nivel.estrellasGrandes[0];
    assert.ok(sgx >= 6030 && sgx <= 6150 && sgy < 236);
    const p = createPlayer(sgx - 10, 236);
    let recogida = false;
    for (let f = 0; f < 70 && !recogida; f++) {
        step(p, { right: true, jump: true }, solidAt);
        if (Math.hypot(sgx - p.x, sgy - (p.y - 22)) < 26) recogida = true;
    }
    assert.equal(recogida, true, 'la estrella grande se recoge saltando en la torre 3');
});
