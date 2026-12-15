'use strict';
// Pruebas de las mecánicas de La Cueva de la Marea Ácida: marea rítmica y plataformas que se hunden.
const test = require('node:test');
const assert = require('node:assert/strict');
const {
    M, crearMarea, crearMareas, duracionMarea, actualizarMarea, actualizarMareas, tocaMarea,
    crearHundible, crearHundibles, solidHundible, solidHundibles, dePieEnHundible, actualizarHundible, actualizarHundibles
} = require('./marea.js');
const DT = 1 / 30;

test('marea: ciclo sube (3 s) -> alta (1,5 s) -> baja (3 s) -> reposo (1,5 s) en bucle', () => {
    const m = crearMarea({ x0: 100, x1: 400, yBaja: 446, yAlta: 290, subida: 3, alta: 1.5, bajada: 3, reposo: 1.5 });
    assert.equal(m.fase, 'reposo');
    assert.equal(m.nivel, 446);
    assert.ok(Math.abs(duracionMarea(m) - 9) < 1e-9);
    const en = (t) => { m.t = t; actualizarMarea(m, 0); return { fase: m.fase, nivel: m.nivel, progreso: m.progreso }; };
    // subida 0..3 s
    assert.equal(en(0).fase, 'sube');
    const mitad = en(1.5);
    assert.equal(mitad.fase, 'sube');
    assert.ok(Math.abs(mitad.progreso - 0.5) < 1e-9, 'a mitad de la subida: ' + mitad.progreso);
    assert.ok(Math.abs(mitad.nivel - 368) < 1e-9, 'nivel a mitad: ' + mitad.nivel);
    assert.ok(Math.abs(en(2.9).nivel - 295.2) < 0.05);
    // alta 3..4,5 s
    assert.equal(en(3.01).fase, 'alta');
    assert.equal(en(3.01).nivel, 290);
    assert.equal(en(4.4).fase, 'alta', 'se queda 1,5 s arriba');
    // bajada 4,5..7,5 s
    assert.equal(en(4.51).fase, 'baja');
    assert.ok(Math.abs(en(6.0).nivel - 368) < 1e-9, 'baja a mitad: ' + en(6.0).nivel);
    // reposo 7,5..9 s
    assert.equal(en(7.51).fase, 'reposo');
    assert.equal(en(8.9).nivel, 446);
    // en bucle: a los 9 s vuelve a subir
    m.t = 8.99;
    let ev = [];
    for (let k = 0; k < 60; k++) { const f = actualizarMarea(m, DT); if (f) ev.push(f); }
    assert.equal(m.fase, 'sube');
    // y los cambios de fase a lo largo de un ciclo completo son sube, alta, baja, reposo
    const m2 = crearMarea({ x0: 0, x1: 10, yBaja: 446, yAlta: 290, subida: 3, alta: 1.5, bajada: 3, reposo: 1.5 });
    const ev2 = [];
    for (let k = 0; k < Math.round(9.2 / DT); k++) { const f = actualizarMarea(m2, DT); if (f) ev2.push(f); }
    assert.deepEqual(ev2, ['sube', 'alta', 'baja', 'reposo', 'sube']);
});

test('marea: con retraso empieza abajo; tocaMarea solo dentro de la zona y con los pies bajo la superficie', () => {
    const m = crearMarea({ x0: 200, x1: 300, yBaja: 440, yAlta: 300, subida: 4, alta: 2, bajada: 4, retraso: 2 });
    // 2 s de espera abajo
    for (let k = 0; k < 55; k++) actualizarMarea(m, DT);
    assert.equal(m.fase, 'reposo');
    assert.equal(m.nivel, 440);
    for (let k = 0; k < 15; k++) actualizarMarea(m, DT);
    assert.equal(m.fase, 'sube', 'tras el retraso empieza a subir');
    // zona: x 200..300, superficie en 440 mientras sube
    const m2 = crearMarea({ x0: 200, x1: 300, yBaja: 440, yAlta: 300, subida: 4, alta: 2, bajada: 4 });
    assert.equal(tocaMarea(m2, { x: 250, y: 450 }), true, 'pies bajo el ácido dentro de la zona');
    assert.equal(tocaMarea(m2, { x: 250, y: 440 }), false, 'justo en la superficie no toca');
    assert.equal(tocaMarea(m2, { x: 250, y: 390 }), false, 'por encima de la superficie');
    assert.equal(tocaMarea(m2, { x: 150, y: 450 }), false, 'fuera de la zona por la izquierda');
    assert.equal(tocaMarea(m2, { x: 320, y: 450 }), false, 'fuera de la zona por la derecha');
    // cuando sube, el mismo jugador en y=390 (antes a salvo) queda cubierto
    for (let k = 0; k < 90; k++) actualizarMarea(m2, DT); // 3 s: nivel 440 + (300-440)*0.75 = 335
    assert.ok(m2.nivel < 390);
    assert.equal(tocaMarea(m2, { x: 250, y: 390 }), true, 'la marea alta cubre y=390');
    assert.equal(tocaMarea(m2, { x: 250, y: 310 }), false, 'una repisa por encima de la marea alta (nivel 300) sigue seca');
    // varias mareas a la vez con eventos por zona
    const mareas = crearMareas([
        { x0: 0, x1: 100, yBaja: 440, yAlta: 320, subida: 2, alta: 1, bajada: 2, reposo: 1 },
        { x0: 300, x1: 400, yBaja: 440, yAlta: 340, subida: 2, alta: 1, bajada: 2, reposo: 1, retraso: 5 }
    ]);
    assert.equal(mareas.length, 2);
    for (let k = 0; k < 65; k++) actualizarMareas(mareas, DT); // 2,16 s: la 1.ª ya está arriba
    assert.equal(mareas[0].fase, 'alta');
    assert.equal(mareas[1].fase, 'reposo', 'la 2.ª aún espera su retraso');
});

test('plataformas que se hunden: aguantan 2 s al pisarlas, dejan de ser sólidas y reaparecen a los 2,6 s', () => {
    const pl = crearHundible(100, 360, 88);
    assert.equal(pl.estado, 'firme');
    assert.equal(solidHundible(pl, 140, 370), true);
    assert.equal(solidHundible(pl, 100 - 5, 370), false, 'fuera del ancho');
    const dePie = { x: 140, y: 360, onGround: true };
    assert.equal(dePieEnHundible(pl, dePie), true);
    assert.equal(dePieEnHundible(pl, { ...dePie, y: 390 }), false, 'en el suelo, no encima');
    assert.equal(dePieEnHundible(pl, { ...dePie, onGround: false }), false, 'en el aire');
    assert.equal(dePieEnHundible(pl, { ...dePie, x: 60 }), false, 'fuera de la plataforma');
    // si nadie la pisa sigue firme
    for (let k = 0; k < 60; k++) assert.deepEqual(actualizarHundible(pl, { x: 0, y: 390, onGround: true }, DT, false), []);
    assert.equal(pl.estado, 'firme');
    // al pisarla avisa y empieza a hundirse
    let ev = actualizarHundible(pl, dePie, DT, false);
    assert.equal(pl.estado, 'hundiendo');
    assert.equal(ev[0].tipo, 'aviso');
    assert.ok(Math.abs(pl.timer - 2.0) < 0.02, 'timer inicial 2 s: ' + pl.timer);
    // a 1 s baja la mitad (13 px), sigue siendo sólida en su nueva altura
    for (let k = 0; k < 29; k++) actualizarHundible(pl, dePie, DT, false);
    assert.ok(Math.abs(pl.dy - 13) < 0.6, 'a mitad de hundirse: dy=' + pl.dy.toFixed(2));
    assert.ok(Math.abs(pl.y - 373) < 0.6);
    assert.equal(solidHundible(pl, 140, 380), true, 'sigue sólida mientras se hunde');
    // al llegar a 2 s se hunde del todo y deja de ser sólida
    ev = [];
    for (let k = 0; k < 35 && !ev.length; k++) ev.push(...actualizarHundible(pl, dePie, DT, false));
    assert.equal(pl.estado, 'hundida');
    assert.equal(ev[0].tipo, 'hunde');
    assert.equal(pl.dy, M.HUNDIR_BAJADA);
    assert.equal(pl.y, 360 + M.HUNDIR_BAJADA);
    assert.equal(solidHundible(pl, 140, 360 + 20), false, 'ya no es sólida');
    assert.equal(dePieEnHundible(pl, dePie), false);
    // reaparece a los 2,6 s
    let reap = false;
    for (let k = 0; k < Math.round(M.REAPARECE / DT) + 3 && !reap; k++) {
        for (const e of actualizarHundible(pl, dePie, DT, false)) if (e.tipo === 'reaparece') reap = true;
    }
    assert.equal(reap, true, 'evento de reaparición');
    assert.equal(pl.estado, 'firme');
    assert.equal(pl.y, 360);
    assert.equal(pl.dy, 0);
    assert.equal(solidHundible(pl, 140, 370), true);
});

test('plataforma con Saltarín: se hunde el doble (1 s) con el peso de los dos, y cada plataforma va por su cuenta', () => {
    const pls = crearHundibles([[100, 360, 88, true], [300, 360, 88, false], [500, 360, 88, false]]);
    assert.equal(pls.length, 3);
    assert.equal(pls[0].doble, true);
    const peso = (i, pl) => i === 0; // solo la primera tiene Saltarín vivo encima
    const pisada0 = { x: 140, y: 360, onGround: true };
    // la 1.ª empieza a hundirse con pesoExtra=true: timer 1.0 s
    actualizarHundibles(pls, pisada0, DT, { pesoExtra: peso });
    assert.equal(pls[0].estado, 'hundiendo');
    assert.ok(Math.abs(pls[0].timer - M.HUNDIR_DOBLE) < 1e-6, 'timer de 1 s: ' + pls[0].timer);
    assert.equal(pls[1].estado, 'firme', 'las demás no se mueven');
    // a los 0,5 s ya bajó la mitad de los 26 px, y a 1 s se hunde del todo
    for (let k = 0; k < 14; k++) actualizarHundibles(pls, pisada0, DT, { pesoExtra: peso });
    assert.ok(Math.abs(pls[0].dy - 13) < 1.6, 'a 0,5 s: dy=' + pls[0].dy.toFixed(2));
    let hundida = false;
    for (let k = 0; k < 20 && !hundida; k++) {
        for (const e of actualizarHundibles(pls, pisada0, DT, { pesoExtra: peso })) if (e.tipo === 'hunde' && e.i === 0) hundida = true;
    }
    assert.equal(hundida, true, 'con el peso del Saltarín se hunde en ~1 s (el doble de rápido)');
    assert.equal(pls[0].estado, 'hundida');
    // sin pesoExtra (Saltarín derrotado) la misma plataforma tarda 2 s
    const pl2 = crearHundible(100, 360, 88, { doble: true });
    actualizarHundible(pl2, pisada0, DT, false);
    assert.ok(Math.abs(pl2.timer - M.HUNDIR) < 1e-6, 'sin peso extra aguanta 2 s');
    // la 2.ª plataforma se hunde por su cuenta al pisarla
    const pisada1 = { x: 340, y: 360, onGround: true };
    actualizarHundibles(pls, pisada1, DT, { pesoExtra: peso });
    assert.equal(pls[1].estado, 'hundiendo');
    assert.equal(pls[2].estado, 'firme');
    assert.equal(solidHundibles(pls, 340, 370), true);
});
