'use strict';
// Pruebas de las mecánicas de El Lago de Ácido: balsas, válvulas, nivel del lago y corrientes.
const test = require('node:test');
const assert = require('node:assert/strict');
const {
    L, crearBalsa, crearBalsas, actualizarBalsa, actualizarBalsas, solidBalsa, solidBalsas, dePieEnBalsa,
    crearValvula, crearValvulas, solidValvula, solidValvulas, tocaValvula, prensarValvula, actualizarValvula,
    crearLago, bajarLago, actualizarLago, tocaLago, secoEnLago, crearCorrientes, dentroCorriente
} = require('./lago.js');
const DT = 1 / 30;

test('balsas: la de vaivén va y vuelve sola entre x0 y x1; la del río avanza y reaparece por la orilla', () => {
    const b = crearBalsa(0, 320, 90, { x0: 100, x1: 200, vel: 60, dir: 1, tipo: 'vaiven' });
    assert.equal(b.x, 100);
    assert.equal(b.dir, 1);
    for (let k = 0; k < 30; k++) actualizarBalsa(b, DT); // 1 s -> +60 px
    assert.ok(Math.abs(b.x - 160) < 0.01, 'avanza 60 px/s: ' + b.x);
    let tope = 0, seVolvio = false;
    for (let k = 0; k < 90; k++) { actualizarBalsa(b, DT); tope = Math.max(tope, b.x); if (b.dir === -1) seVolvio = true; }
    assert.ok(tope <= 200 + 1e-6 && tope >= 199, 'no pasa de x1: ' + tope);
    assert.equal(seVolvio, true, 'al llegar al extremo derecho vuelve');
    let minX = 1e9, maxX = -1e9;
    for (let k = 0; k < 300; k++) { actualizarBalsa(b, DT); minX = Math.min(minX, b.x); maxX = Math.max(maxX, b.x); }
    assert.ok(minX >= 100 - 1e-6 && minX <= 101 && maxX >= 199 && maxX <= 200 + 1e-6, 'rebota entre x0 y x1: ' + minX + '..' + maxX);
    // sólida solo en su rectángulo y en su posición actual
    assert.equal(solidBalsa(b, b.x + 10, 330), true);
    assert.equal(solidBalsa(b, b.x + 10, 320), false, 'el borde superior no bloquea');
    assert.equal(solidBalsa(b, b.x + 91, 330), false, 'fuera del ancho');
    // la balsa del río se mueve siempre hacia la derecha y reaparece en x0
    const r = crearBalsa(0, 320, 90, { x0: 300, x1: 400, vel: 60, tipo: 'rio' });
    for (let k = 0; k < 30; k++) actualizarBalsa(r, DT);
    assert.ok(Math.abs(r.x - 360) < 0.01);
    assert.equal(r.dir, 1);
    let vueltas = 0, ant = r.x;
    for (let k = 0; k < 90; k++) { actualizarBalsa(r, DT); if (r.x < ant) vueltas++; ant = r.x; }
    assert.ok(vueltas >= 1, 'al pasar x1 reaparece en x0 (río)');
    assert.ok(r.x >= 300 && r.x <= 400);
    // de pie sobre la balsa (los pies pueden quedar hasta 8 px por encima)
    assert.equal(dePieEnBalsa(b, { x: b.x + 20, y: b.y - 3, onGround: true }), true);
    assert.equal(dePieEnBalsa(b, { x: b.x + 20, y: b.y - 3, onGround: false }), false);
    assert.equal(dePieEnBalsa(b, { x: b.x + 120, y: b.y - 3, onGround: true }), false);
    // actualizarBalsas mueve todas
    const lista = crearBalsas([[0, 320, 90, 100, 200, 60, 'vaiven'], [0, 320, 90, 300, 400, 60, 'rio']]);
    assert.equal(lista.length, 2);
    actualizarBalsas(lista, DT);
    assert.ok(lista[0].x > 100 && lista[1].x > 300);
    assert.equal(solidBalsas(lista, lista[0].x + 5, 330), true);
    assert.equal(solidBalsas(lista, 50, 330), false);
});

test('válvula: solo se prensa cayendo encima con abajo; una vez prensada no es sólida ni se repite', () => {
    const v = crearValvula(500, 300);
    assert.equal(v.estado, 'cerrada');
    assert.equal(solidValvula(v, 500, 310), true, 'sobresale de la plataforma');
    assert.equal(solidValvula(v, 500 + 23, 310), false, 'fuera del ancho');
    assert.equal(solidValvula(v, 500, 295), false, 'por encima');
    // no se activa andando ni sin abajo ni subiendo ni despacio
    assert.equal(tocaValvula(v, { x: 500, y: 300, squashed: false }, 150), false, 'sin abajo no');
    assert.equal(tocaValvula(v, { x: 500, y: 300, squashed: true }, 10), false, 'muy despacio no');
    assert.equal(tocaValvula(v, { x: 500, y: 300, squashed: true }, -150), false, 'subiendo no');
    assert.equal(tocaValvula(v, { x: 530, y: 300, squashed: true }, 150), false, 'fuera no');
    assert.equal(tocaValvula(v, { x: 500, y: 330, squashed: true }, 150), false, 'demasiado abajo no');
    assert.equal(tocaValvula(v, { x: 500, y: 296, squashed: true }, 150), true, 'cayendo aplastado sobre la válvula');
    assert.equal(prensarValvula(v), true);
    assert.equal(v.estado, 'prensa');
    assert.equal(solidValvula(v, 500, 310), false, 'prensada queda a ras de la plataforma');
    assert.equal(tocaValvula(v, { x: 500, y: 296, squashed: true }, 150), false, 'ya usada no repite');
    assert.equal(prensarValvula(v), false);
    actualizarValvula(v, DT);
    assert.ok(v.t > 0, 'corre la animación de prensa');
    // lista con pasos 1 y 2
    const vs = crearValvulas([[500, 300], [900, 300, 2]]);
    assert.equal(vs.length, 2);
    assert.equal(vs[0].paso, 1);
    assert.equal(vs[1].paso, 2);
    assert.equal(solidValvulas(vs, 900, 310), true);
    assert.equal(solidValvulas(vs, 100, 310), false);
});

test('lago: empieza en yIni, cada válvula lo baja suavemente a y1 y y2; tocaLago y secoEnLago', () => {
    const lago = crearLago({ x0: 900, x1: 5800, yIni: 330, y1: 372, y2: 414, vel: 60 });
    assert.equal(lago.nivel, 330);
    assert.equal(bajarLago(lago, 1), true);
    assert.equal(lago.objetivo, 372);
    let ev = actualizarLago(lago, DT);
    assert.equal(ev, 'bajando');
    assert.ok(lago.nivel > 330 && lago.nivel <= 332.01, 'baja a ~60 px/s: ' + lago.nivel);
    // a los ~0,7 s (42 px / 60 px/s) llega al objetivo
    let llega = 0;
    for (let k = 0; k < 40 && lago.nivel < 372; k++) { ev = actualizarLago(lago, DT); if (ev === 'llega') llega++; }
    assert.ok(llega >= 1, 'avisa cuando llega');
    assert.equal(lago.nivel, 372);
    assert.equal(lago.bajando, false);
    assert.equal(actualizarLago(lago, DT), null, 'ya parado no hace nada');
    // una válvula ya usada (mismo paso) no vuelve a bajar el lago
    assert.equal(bajarLago(lago, 1), false);
    assert.equal(lago.objetivo, 372);
    // la segunda válvula lo lleva a y2
    assert.equal(bajarLago(lago, 2), true);
    assert.equal(lago.objetivo, 414);
    for (let k = 0; k < 40; k++) actualizarLago(lago, DT);
    assert.equal(lago.nivel, 414);
    // peligro: dentro del rango horizontal y con los pies por debajo de la superficie
    const l2 = crearLago({ x0: 900, x1: 5800, yIni: 330, y1: 372, y2: 414 });
    assert.equal(tocaLago(l2, { x: 2000, y: 340 }), true);
    assert.equal(tocaLago(l2, { x: 2000, y: 330 }), false, 'justo en la superficie no toca');
    assert.equal(tocaLago(l2, { x: 2000, y: 320 }), false, 'por encima, seco');
    assert.equal(tocaLago(l2, { x: 200, y: 400 }), false, 'fuera del lago (en la orilla)');
    // secoEnLago: la islita de Ruperto (352) está sumergida al inicio y seca tras la 1.ª válvula
    assert.equal(secoEnLago(l2, 352), false, 'islita bajo el ácido al inicio');
    bajarLago(l2, 1);
    for (let k = 0; k < 40; k++) actualizarLago(l2, DT);
    assert.equal(secoEnLago(l2, 352), true, 'islita seca tras la 1.ª válvula (lago en 372)');
    assert.equal(secoEnLago(l2, 394), false, 'plataforma baja (394) aún bajo el ácido');
    bajarLago(l2, 2);
    for (let k = 0; k < 40; k++) actualizarLago(l2, DT);
    assert.equal(secoEnLago(l2, 394), true, 'plataforma baja seca tras la 2.ª válvula (lago en 414)');
    // la roca secreta bajo la balsa (360) queda seca ya con la 1.ª válvula
    const l3 = crearLago({ x0: 900, x1: 5800, yIni: 330, y1: 372, y2: 414 });
    assert.equal(secoEnLago(l3, 360), false);
    bajarLago(l3, 1);
    for (let k = 0; k < 40; k++) actualizarLago(l3, DT);
    assert.equal(secoEnLago(l3, 360), true);
});

test('corrientes de aire caliente: rectángulos donde Brisa sufre el empuje horizontal', () => {
    const cs = crearCorrientes([[3520, 4640, 120, 450, 70], [100, 200, 0, 450]]);
    assert.equal(cs.length, 2);
    assert.equal(cs[0].vx, 70);
    assert.equal(cs[1].vx, 70, 'velocidad por defecto');
    assert.equal(dentroCorriente(cs[0], 3700, 300), true);
    assert.equal(dentroCorriente(cs[0], 3500, 300), false, 'fuera por la izquierda');
    assert.equal(dentroCorriente(cs[0], 3700, 100), false, 'fuera por arriba');
    assert.equal(dentroCorriente(cs[0], 3700, 451), false, 'fuera por abajo');
});
