'use strict';
// Pruebas de las mecánicas de El Camino a la Fortaleza: redes trampa y rescate de Tula.
const test = require('node:test');
const assert = require('node:assert/strict');
const {
    F, crearRed, crearRedes, tocaRed, atraparRed, actualizarRed, actualizarRedes,
    crearRescateTula, tocaCaparazon, reboteEnTula, actualizarTula
} = require('./fortaleza.js');
const DT = 1 / 30;

test('red trampa: atrapa al pasar por su zona 2 s, suelta, se enfría 1,6 s y vuelve a armarse', () => {
    const red = crearRed(1000, 348);
    assert.equal(red.estado, 'lista');
    assert.equal(red.duracion, F.RED_DURACION);
    assert.equal(red.duracion, 2.0);
    // el slime que anda por el suelo (pies 390) pasa por debajo de la red (colgada a 348) y entra en ella
    assert.equal(tocaRed(red, { x: 1000, y: 390 }), true, 'pasar por debajo entra en la red');
    // saltando a través también
    assert.equal(tocaRed(red, { x: 1010, y: 348 }), true);
    // fuera de su horizontal o demasiado por encima no
    assert.equal(tocaRed(red, { x: 1030, y: 390 }), false, 'a 30 px ya no toca');
    assert.equal(tocaRed(red, { x: 1000, y: 280 }), false, 'muy por encima no toca');
    // al atraparla queda colgado y no se puede volver a atrapar
    assert.equal(atraparRed(red), true);
    assert.equal(red.estado, 'atrapa');
    assert.equal(tocaRed(red, { x: 1000, y: 390 }), false, 'ya está atrapa');
    assert.equal(atraparRed(red), false);
    // a los 1,9 s sigue colgado; a los 2,0 s suelta
    let ev = null;
    for (let k = 0; k < 57; k++) ev = actualizarRed(red, DT);
    assert.equal(red.estado, 'atrapa', 'a 1,9 s sigue colgando');
    assert.equal(ev, null);
    ev = null;
    for (let k = 0; k < 4 && ev === null; k++) ev = actualizarRed(red, DT);
    assert.equal(ev, 'suelta', 'a los 2 s suelta');
    assert.equal(red.estado, 'enfriar');
    assert.ok(red.enfriar > 0);
    // durante el enfriamiento no atrapa
    assert.equal(tocaRed(red, { x: 1000, y: 390 }), false, 'enfriando no atrapa');
    assert.equal(atraparRed(red), false);
    // vuelve a estar lista a los 1,6 s
    let rearma = null;
    for (let k = 0; k < Math.round(F.RED_ENFRIAR / DT) + 3 && rearma === null; k++) rearma = actualizarRed(red, DT);
    assert.equal(rearma, 'lista');
    assert.equal(red.estado, 'lista');
    assert.equal(tocaRed(red, { x: 1000, y: 390 }), true, 'lista otra vez');
    // lista de redes con eventos independientes
    const redes = crearRedes([[500, 348], [900, 348], [1300, 348]]);
    assert.equal(redes.length, 3);
    atraparRed(redes[1]);
    const evs = [];
    for (let k = 0; k < 70; k++) evs.push(...actualizarRedes(redes, DT));
    assert.ok(evs.some((e) => e.tipo === 'suelta' && e.i === 1));
    assert.equal(redes[0].estado, 'lista', 'las demás siguen listas');
    assert.equal(redes[2].estado, 'lista');
});

test('rescate de Tula: tres rebotes de dardo en su caparazón abren la red grande; el 4.º ya no cuenta', () => {
    const tula = crearRescateTula(5030, 390, 4880);
    assert.equal(tula.estado, 'atrapada');
    assert.equal(tula.rebotes, 0);
    assert.equal(tula.cuerdas, 3);
    assert.equal(tula.puntoX, 4880);
    // dardo a la altura del caparazón (y entre 332 y 388) y dentro del ancho
    const dardo = (x, y) => ({ x, y, stuck: false, alive: true });
    assert.equal(tocaCaparazon(tula, dardo(5030, 371)), true);
    assert.equal(tocaCaparazon(tula, dardo(5030 + 20, 371)), false, 'fuera del caparazón por la derecha');
    assert.equal(tocaCaparazon(tula, dardo(5030, 390)), false, 'a los pies no es caparazón');
    assert.equal(tocaCaparazon(tula, dardo(5030, 300)), false, 'por encima del caparazón');
    assert.equal(tocaCaparazon(tula, { x: 5030, y: 371, stuck: true, alive: true }), false, 'un dardo clavado no rebota');
    assert.equal(tocaCaparazon(tula, { x: 5030, y: 371, stuck: false, alive: false }), false);
    // tres rebotes: los dos primeros no abren, el tercero sí
    assert.equal(reboteEnTula(tula), false);
    assert.equal(tula.rebotes, 1);
    assert.equal(tula.estado, 'atrapada');
    assert.equal(reboteEnTula(tula), false);
    assert.equal(tula.rebotes, 2);
    assert.equal(reboteEnTula(tula), true, 'el 3.er rebote abre la red');
    assert.equal(tula.rebotes, 3);
    assert.equal(tula.estado, 'libre');
    // ya libre: no rebota más ni vuelve a contar
    assert.equal(tocaCaparazon(tula, dardo(5030, 371)), false);
    assert.equal(reboteEnTula(tula), false);
    assert.equal(tula.rebotes, 3);
    actualizarTula(tula, DT);
    assert.ok(tula.t > 0, 'corre la animación tras liberarse');
    // se puede configurar con más cuerdas
    const t2 = crearRescateTula(100, 390, 50, { cuerdas: 2 });
    assert.equal(reboteEnTula(t2), false);
    assert.equal(reboteEnTula(t2), true);
});
