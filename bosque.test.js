'use strict';
// Pruebas de las mecánicas del Mundo 2 · El Bosque Sombrío (honguito, lianas columpio y jaula de Brisa).
const test = require('node:test');
const assert = require('node:assert/strict');
const Bosque = require('./bosque.js');
const {
    B, crearHongo, crearHongos, actualizarHongo, actualizarHongos, tocaEsporas,
    crearLiana, crearLianas, puntoLiana, cuerpoColgando, actualizarLiana, actualizarLianas,
    puedeAgarrar, agarrarLiana, actualizarColgada, soltarLiana, soltarLianaPorDano,
    crearJaula, solidNudo, tocaNudo, romperJaula, actualizarJaula
} = Bosque;
const DT = 1 / 30;

test('honguito: cada ~3 s avisa 0,45 s y suelta una nube de esporas que dura 1,7 s', () => {
    const h = crearHongo(500, 390, 0.8);
    const ev = [];
    let t = 0;
    // hasta el aviso (0,8 s)
    for (let k = 0; k < 23; k++) { ev.push(...actualizarHongo(h, DT)); t += DT; }
    assert.equal(ev.some((e) => e.tipo === 'aviso'), false, 'aún no avisa antes de 0,8 s');
    let tAviso = null;
    for (let k = 0; k < 4 && tAviso === null; k++) {
        ev.push(...actualizarHongo(h, DT)); t += DT;
        if (h.infla) tAviso = t;
    }
    assert.ok(tAviso !== null && Math.abs(tAviso - 0.8) < 0.04, 'avisa a los ~0,8 s: ' + tAviso);
    assert.equal(ev.filter((e) => e.tipo === 'aviso').length, 1, 'avisa una vez');
    assert.equal(h.infla, true);
    assert.equal(h.nube, null, 'durante el aviso todavía no hay nube');
    // 0,45 s después suelta las esporas
    let tEsp = null;
    for (let k = 0; k < 20 && tEsp === null; k++) {
        ev.push(...actualizarHongo(h, DT)); t += DT;
        if (h.nube) tEsp = t;
    }
    const esp = ev.find((e) => e.tipo === 'esporas');
    assert.ok(esp, 'suelta las esporas tras el aviso');
    assert.ok(Math.abs((tEsp - tAviso) - 0.45) < 0.04, 'suelta las esporas 0,45 s tras el aviso: ' + (tEsp - tAviso).toFixed(3));
    assert.equal(esp.x, 500);
    assert.equal(esp.y, 390 - B.ESPORA_ALTO);
    assert.ok(h.nube && h.nube.r >= B.ESPORA_R_MIN);
    // la nube crece hasta el radio máximo en ~0,55 s y desaparece a los 1,7 s
    let maxR = 0;
    for (let k = 0; k < 16; k++) { actualizarHongo(h, DT); maxR = Math.max(maxR, h.nube ? h.nube.r : 0); }
    assert.ok(Math.abs(maxR - B.ESPORA_R_MAX) < 0.01, 'radio máximo ' + maxR);
    assert.ok(h.nube, 'la nube sigue activa a los ~1,8 s del aviso');
    const evFin = [];
    for (let k = 0; k < 40; k++) evFin.push(...actualizarHongo(h, DT));
    assert.ok(evFin.some((e) => e.tipo === 'nubeFin'), 'la nube se disipa');
    assert.equal(h.nube, null);
    assert.equal(h.infla, false);
    assert.ok(h.timer > 1.0 && h.timer <= B.HONGO_CICLO, 'el ciclo de 3 s sigue contando (la nube dura 1,7 s): ' + h.timer.toFixed(2));
});

test('honguito: si las esporas tocan al slime lo duermen 1 s, sin quitar vida; el 3.er hongo va con retraso propio', () => {
    const hongos = crearHongos([[300, 390], [700, 390], [1100, 390]]);
    assert.equal(hongos.length, 3);
    assert.ok(hongos[0].timer < hongos[1].timer && hongos[1].timer < hongos[2].timer, 'retrasos escalonados');
    assert.equal(B.DORMIR, 1.0);
    const h = crearHongos([[300, 390]])[0];
    h.timer = 0.01;
    for (let k = 0; k < 20; k++) actualizarHongos([h], DT);
    assert.ok(h.nube, 'nube activa');
    // el slime centrado en la nube (pies 19 px por debajo del centro) toca las esporas
    const dentro = { x: 300, y: h.nube.y + 19 };
    assert.equal(tocaEsporas([h], dentro), true);
    assert.equal(tocaEsporas([h], { x: 344, y: h.nube.y + 19 }), false, 'a 44 px del centro no toca');
    assert.equal(tocaEsporas([h], { x: 356, y: h.nube.y + 19 }), false, 'a 56 px del centro no toca');
    assert.equal(tocaEsporas([h], { x: 300, y: 390 }), true, 'de pie junto al hongo (centro del cuerpo a 15 px de la nube) sí toca');
    // sin nube no hay nada que toque
    h.nube = null;
    assert.equal(tocaEsporas([h], dentro), false);
});

test('lianas: se agarran en el aire con las manos cerca del nudo, se balancean y al soltarse conservan el impulso', () => {
    const lista = crearLianas([[600, 205]]);
    assert.equal(lista.length, 1);
    const l = lista[0];
    assert.equal(l.estado, 'quieta');
    assert.equal(l.largo, B.LIANA_LARGO);
    // quieta: se balancea suavemente alrededor de la vertical
    actualizarLianas(lista, 0.5);
    assert.ok(Math.abs(l.theta) <= 0.14);
    const bob = puntoLiana(l);
    // en el suelo no se agarra aunque pase por debajo
    assert.equal(puedeAgarrar(l, { x: bob.x, y: bob.y + B.MANOS, onGround: true, vx: 0, facing: 1 }), false);
    // en el aire con las manos en el nudo sí
    const pj = { x: bob.x, y: bob.y + B.MANOS, onGround: false, vx: 80, vy: 0, facing: 1 };
    assert.equal(puedeAgarrar(l, pj), true);
    assert.equal(puedeAgarrar(l, { ...pj, x: bob.x + 40 }), false, 'a 40 px ya no llega');
    // agarrarse con vx>0 da impulso hacia la derecha
    agarrarLiana(l, pj);
    assert.equal(l.estado, 'colgada');
    assert.equal(l.theta, 0);
    assert.ok(Math.abs(l.omega - B.LIANA_IMPULSO) < 1e-9);
    // péndulo: sube hacia la derecha frenando y luego vuelve
    let maxTheta = 0, maxOmega = 0;
    for (let k = 0; k < 60; k++) { actualizarColgada(l, DT, {}); maxTheta = Math.max(maxTheta, l.theta); maxOmega = Math.max(maxOmega, Math.abs(l.omega)); }
    assert.ok(maxTheta > 0.7 && maxTheta <= B.LIANA_ANG_MAX, 'amplitud del columpio: ' + maxTheta.toFixed(3));
    assert.ok(l.theta < maxTheta, 'ya está volviendo');
    // bombeando hacia la derecha se mantiene el columpio (no se queda parado)
    // soltar en el punto de máximo hacia la derecha da velocidad tangencial hacia arriba-derecha
    const l2 = crearLiana(600, 205);
    agarrarLiana(l2, { ...pj, vx: 90 });
    let giro = 0;
    while (l2.theta < 0.5 && giro < 120) { actualizarColgada(l2, DT, {}); giro++; }
    assert.ok(l2.theta >= 0.5, 'llega a theta 0.5');
    assert.ok(l2.omega > 0, 'sigue subiendo');
    const vel = soltarLiana(l2);
    assert.ok(vel.vx > 0, 'sale hacia la derecha: vx=' + vel.vx.toFixed(1));
    assert.ok(vel.vy < 0, 'sale hacia arriba: vy=' + vel.vy.toFixed(1));
    assert.equal(l2.estado, 'quieta');
    assert.equal(l2.enfriar, B.LIANA_ENFRIAR);
    // durante el enfriamiento no se puede volver a agarrar; después sí
    const bob2 = puntoLiana(l2);
    const pj2 = { x: bob2.x, y: bob2.y + B.MANOS, onGround: false, vx: 0, facing: 1 };
    assert.equal(puedeAgarrar(l2, pj2), false, 'enfriamiento activo');
    for (let k = 0; k < 15; k++) actualizarLiana(l2, DT);
    assert.equal(l2.enfriar, 0);
    const bob3 = puntoLiana(l2);
    assert.equal(puedeAgarrar(l2, { x: bob3.x, y: bob3.y + B.MANOS, onGround: false, vx: 0, facing: 1 }), true, 'tras el enfriamiento se vuelve a agarrar');
    // agarrarse mirando a la izquierda impulsa hacia la izquierda
    const l3 = crearLiana(600, 205);
    agarrarLiana(l3, { x: 600, y: 297 + B.MANOS, onGround: false, vx: 0, facing: -1 });
    assert.ok(l3.omega < 0);
    // soltar por daño (p. ej. un dardo) deja la liana libre con enfriamiento
    const r = soltarLianaPorDano(l3);
    assert.equal(l3.estado, 'quieta');
    assert.equal(l3.enfriar, 0.6);
    assert.equal(r, l3);
    // cuerpo colgando: los pies 30 px por debajo del nudo
    const c = cuerpoColgando(crearLiana(600, 205));
    assert.equal(c.x, 600);
    assert.equal(c.y, 205 + B.LIANA_LARGO + B.LIANA_CUERPO);
});

test('jaula de Brisa: el nudo es sólido, solo se rompe cayendo encima con abajo y la jaula cae hacia el ácido', () => {
    const j = crearJaula(4854, 276);
    assert.equal(j.estado, 'cerrada');
    assert.equal(j.brisa, false);
    // sólido en el nudo (mientras está cerrada)
    assert.equal(solidNudo(j, 4854, 277), true);
    assert.equal(solidNudo(j, 4854 + 8, 282), true);
    assert.equal(solidNudo(j, 4854 + 12, 278), false, 'fuera del ancho');
    assert.equal(solidNudo(j, 4854, 290), false, 'por debajo del nudo');
    // no se rompe si no caes aplastado con abajo
    const slime = { x: 4854, y: 276, squashed: false };
    assert.equal(tocaNudo(j, slime, 150), false);
    assert.equal(tocaNudo(j, { ...slime, squashed: true }, 20), false, 'muy despacio no rompe');
    assert.equal(tocaNudo(j, { ...slime, squashed: true, x: 4870 }, 150), false, 'fuera del nudo');
    assert.equal(tocaNudo(j, { ...slime, squashed: true, y: 300 }, 150), false, 'demasiado abajo');
    assert.equal(tocaNudo(j, { ...slime, squashed: true }, 150), true, 'cayendo con abajo sobre el nudo');
    assert.equal(romperJaula(j), true);
    assert.equal(j.estado, 'abierta');
    assert.equal(j.brisa, true);
    assert.equal(romperJaula(j), false, 'solo se rompe una vez');
    assert.equal(solidNudo(j, 4854, 277), false, 'el nudo deja de ser sólido');
    assert.equal(tocaNudo(j, { ...slime, squashed: true }, 150), false);
    // la jaula cae hacia el ácido y se para
    actualizarJaula(j, 0.1);
    assert.ok(j.t > 0.09 && j.caida > 10);
    for (let k = 0; k < 60; k++) actualizarJaula(j, DT);
    assert.ok(Math.abs(j.caida - B.JAULA_CAIDA) < 1e-9, 'cae como máximo 46 px: ' + j.caida);
    // una jaula abierta de entrada (Brisa ya rescatada) no es sólida ni se rompe
    const j2 = crearJaula(100, 200, { abierta: true });
    assert.equal(j2.estado, 'abierta');
    assert.equal(solidNudo(j2, 100, 201), false);
    assert.equal(romperJaula(j2), false);
});
