'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { C, createPlayer, step } = require('./controller.js');

// suelo en y=100: sólido si y >= 100
const solid = (x, y) => y > 100;
const run = (p, input, n = 1) => { for (let i = 0; i < n; i++) step(p, input, solid); return p; };
const idle = { jump: false, dash: false };

test('corre hasta la velocidad máxima y frena al soltar', () => {
    const p = run(createPlayer(0, 100), { ...idle, right: true }, 30);
    assert.equal(Math.round(p.vx), C.MAX_RUN);
    run(p, idle, 30);
    assert.equal(p.vx, 0);
});

test('salta y la altura depende de mantener pulsado', () => {
    const corto = createPlayer(0, 100); run(corto, { ...idle, jump: true }, 3); run(corto, idle, 7);
    const largo = createPlayer(0, 100); run(largo, { ...idle, jump: true }, 10);
    assert.ok(largo.y < corto.y, 'mantener el salto sube más');
    assert.ok(largo.y < 100);
});

test('coyote time permite saltar recién salido de una plataforma', () => {
    const p = createPlayer(0, 99.9); p.onGround = false; p.coyote = C.COYOTE * 0.5;
    step(p, { ...idle, jump: true }, () => false);
    assert.ok(p.vy < 0, 'salta dentro del margen');
    const q = createPlayer(0, 99.9); q.onGround = false; q.coyote = 0;
    step(q, { ...idle, jump: true }, () => false);
    assert.ok(q.vy > 0, 'fuera del margen no salta');
});

test('el buffer guarda un salto pulsado justo antes de aterrizar', () => {
    const p = createPlayer(0, 90); p.onGround = false; p.coyote = 0; p.vy = 120;
    step(p, { ...idle, jump: true }, solid);
    assert.ok(p.buffer > 0);
    run(p, { ...idle, jump: true }, 5);
    assert.ok(p.vy < 0, 'salta al tocar suelo con el buffer activo');
});

test('el dash va en 8 direcciones, gasta carga y se recarga en el suelo', () => {
    const p = createPlayer(0, 100);
    step(p, { ...idle, right: true, up: true, dash: true }, () => false);
    assert.ok(p.vx > 0 && p.vy < 0);
    assert.equal(p.dashes, 0);
    assert.ok(Math.abs(Math.hypot(p.vx, p.vy) - C.DASH_SPEED) < 1e-6);
    for (let i = 0; i < 20; i++) step(p, idle, solid);
    assert.equal(p.dashes, C.MAX_DASHES);
});

test('cae con gravedad y aterriza en el sólido', () => {
    const p = createPlayer(0, 0); p.onGround = false; p.coyote = 0;
    run(p, idle, 40);
    assert.equal(p.onGround, true);
    assert.ok(p.y <= 100 && p.y > 99, `quedó en ${p.y}`);
});

// pared vertical en x=200 para y<100; suelo en y>100
const solidConPared = (x, y) => y > 100 || (x >= 200 && y > 30);
test('deslizarse por la pared frena la caida', () => {
    const p = createPlayer(194, 50); p.onGround = false; p.coyote = 0; p.vy = 150;
    for (let i = 0; i < 6; i++) step(p, idle, solidConPared);
    assert.equal(Math.round(p.vy), 40);
});
test('saltar desde la pared impulsa hacia arriba y hacia fuera', () => {
    const p = createPlayer(194, 60); p.onGround = false; p.coyote = 0;
    step(p, { ...idle, jump: true }, solidConPared);
    assert.equal(Math.round(p.vy), -215);
    assert.equal(Math.round(p.vx), -140);
    assert.equal(p.facing, -1);
});

test('aplastarse con abajo: el slime se aplasta y en el suelo corre más lento', () => {
    const p = run(createPlayer(0, 100), { ...idle, down: true, right: true }, 30);
    assert.equal(p.squashed, true);
    assert.equal(Math.round(p.vx), C.SQUASH_RUN, 'velocidad de aplastado en el suelo');
    run(p, idle, 30);
    assert.equal(p.squashed, false, 'al soltar se desaplasta');
    // en el aire no limita la velocidad horizontal, pero sigue aplastado (para caer sobre válvulas)
    const a = createPlayer(0, 40); a.onGround = false; a.vy = 0;
    for (let i = 0; i < 10; i++) step(a, { ...idle, down: true, right: true }, () => false);
    assert.equal(a.squashed, true);
    assert.ok(a.vx > C.SQUASH_RUN, 'en el aire no corre lento');
    assert.equal(C.SQUASH_H, 16);
    assert.equal(C.HIT_H, 38);
});

test('el dash quita el aplastado', () => {
    const p = createPlayer(0, 100);
    step(p, { ...idle, down: true }, solid);
    assert.equal(p.squashed, true);
    step(p, { ...idle, down: true, dash: true, right: true }, solid);
    assert.equal(p.squashed, false);
});

test('Brisa (murciélaga): al mantener salto en el aire planea a 55 px/s y cruza más distancia', () => {
    // mismo salto con slime y con Brisa: mantener salto tras el vértice
    const correrYCaer = (personaje, mantener) => {
        const p = createPlayer(0, 100, personaje);
        run(p, { ...idle, right: true }, 20);
        const x0 = p.x;
        for (let i = 0; i < 90; i++) step(p, { right: true, jump: mantener }, () => false);
        return p;
    };
    const brisa = correrYCaer('brisa', true);
    const slime = correrYCaer('slime', true);
    assert.equal(brisa.personaje, 'brisa');
    assert.equal(slime.personaje, 'slime');
    // Brisa cae despacio: tras 3 s sigue mucho más alta que el slime (que ya habría caído 170 px/s)
    assert.ok(brisa.y < slime.y - 150, `Brisa y=${brisa.y.toFixed(0)} vs slime y=${slime.y.toFixed(0)}`);
    // su velocidad de caída planeando es GLIDE_FALL
    const q = createPlayer(0, 40, 'brisa'); q.onGround = false; q.coyote = 0; q.vy = 120; q.prevJump = true;
    step(q, { jump: true }, () => false);
    assert.ok(Math.abs(q.vy - C.GLIDE_FALL) < 1e-6, 'planea a 55 px/s: ' + q.vy);
    for (let i = 0; i < 20; i++) step(q, { jump: true }, () => false);
    assert.equal(Math.round(q.vy), C.GLIDE_FALL);
    // si suelta el salto, cae normal (hasta MAX_FALL)
    for (let i = 0; i < 20; i++) step(q, { jump: false }, () => false);
    assert.ok(q.vy > 150, 'sin mantener salto cae rápido: ' + q.vy);
    // el slime no planea: con salto mantenido tras el vértice cae a MAX_FALL
    const s = createPlayer(0, 40, 'slime'); s.onGround = false; s.coyote = 0; s.vy = 120; s.prevJump = true;
    for (let i = 0; i < 20; i++) step(s, { jump: true }, () => false);
    assert.ok(Math.abs(s.vy - C.MAX_FALL) < 1e-6, 'el slime cae a 170: ' + s.vy);
    // Brisa también puede aplastarse (para válvulas) y tiene el mismo dash y salto
    const v = run(createPlayer(0, 100, 'brisa'), { ...idle, down: true, right: true }, 30);
    assert.equal(v.squashed, true);
    assert.equal(Math.round(v.vx), C.SQUASH_RUN);
});

test('Tula (tortuga): más lenta, salto más bajo y con abajo se mete al caparazón sin saltar', () => {
    const slime = run(createPlayer(0, 100), { ...idle, right: true }, 30);
    const tula = run(createPlayer(0, 100, 'tula'), { ...idle, right: true }, 30);
    assert.equal(Math.round(tula.vx), C.TULA_RUN);
    assert.ok(tula.vx < slime.vx, 'Tula es más lenta que el slime');
    // mismo salto mantenido: Tula alcanza menos altura
    const s = createPlayer(0, 100); run(s, { ...idle, jump: true }, 12);
    const t = createPlayer(0, 100, 'tula'); run(t, { ...idle, jump: true }, 12);
    assert.ok(t.y > s.y + 8, `Tula salta menos: tula y=${t.y.toFixed(1)} slime y=${s.y.toFixed(1)}`);
    // caparazón: abajo la protege (squashed) y rueda más despacio
    const cap = run(createPlayer(0, 100, 'tula'), { ...idle, down: true, right: true }, 30);
    assert.equal(cap.squashed, true);
    assert.equal(Math.round(cap.vx), C.TULA_SHELL_RUN);
    // en caparazón no salta aunque pulse salto
    const q = createPlayer(0, 100, 'tula');
    for (let i = 0; i < 6; i++) step(q, { down: true, jump: true }, solid);
    assert.equal(q.squashed, true);
    assert.ok(q.vy >= 0 && Math.abs(q.y - 100) < 1, `en caparazón no salta: vy=${q.vy} y=${q.y}`);
    // al soltar abajo sale del caparazón
    run(cap, idle, 2);
    assert.equal(cap.squashed, false);
});

test('Ruperto (rana): mas lento que el slime y salto mas bajo (55 px), entre Tula y el slime', () => {
    const slime = run(createPlayer(0, 100), { ...idle, right: true }, 30);
    const ru = run(createPlayer(0, 100, 'ruperto'), { ...idle, right: true }, 30);
    assert.equal(Math.round(ru.vx), C.RUPERTO_RUN);
    assert.ok(ru.vx < slime.vx, 'Ruperto es mas lento que el slime');
    assert.ok(C.RUPERTO_RUN > C.TULA_RUN, 'y algo mas rapido que Tula');
    const s = createPlayer(0, 100); run(s, { ...idle, jump: true }, 14);
    const r = createPlayer(0, 100, 'ruperto'); run(r, { ...idle, jump: true }, 14);
    assert.ok(r.y > s.y + 5, `Ruperto salta menos: ruperto y=${r.y.toFixed(1)} slime y=${s.y.toFixed(1)}`);
    const q = createPlayer(0, 100, 'ruperto'); let minY = q.y;
    for (let i = 0; i < 40; i++) { step(q, { jump: true }, () => false); minY = Math.min(minY, q.y); }
    const apex = 100 - minY;
    assert.ok(apex >= 50 && apex < 60, 'apice real de Ruperto ~55 px: ' + apex.toFixed(2));
    // puede aplastarse (dardos/valvulas) y usar dash como los demas
    const v = run(createPlayer(0, 100, 'ruperto'), { ...idle, down: true, right: true }, 30);
    assert.equal(v.squashed, true);
    assert.equal(Math.round(v.vx), C.SQUASH_RUN);
    assert.ok(Number.isFinite(ru.dashes) && ru.dashes === C.MAX_DASHES);
});
