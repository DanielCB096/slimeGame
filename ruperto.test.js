'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
    R, crearLengua, direccionLengua, buscarAnclaje, dispararLengua,
    actualizarColgada, cuerpoColgando, soltarLengua, cancelarLengua,
    actualizarLengua, distanciaSegmento
} = require('./ruperto.js');

const aprox = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);
const DT = 1 / 60;

test('Ruperto: constantes de la lengua-gancho (~4 m de alcance)', () => {
    assert.equal(R.ALCANCE, 336);
    assert.equal(R.BOCA, 24);
    assert.ok(R.MIN_LARGO > 0 && R.MIN_LARGO < 40);
    assert.ok(R.RADIO_JALON >= 10);
});

test('Ruperto: dirección de la lengua (diagonal arriba-delante por defecto, arriba vertical, abajo horizontal)', () => {
    let d = direccionLengua({}, 1);
    aprox(d.x, Math.SQRT1_2); aprox(d.y, -Math.SQRT1_2);
    d = direccionLengua({}, -1);
    aprox(d.x, -Math.SQRT1_2); aprox(d.y, -Math.SQRT1_2);
    // arriba sin lateral: vertical
    d = direccionLengua({ up: true }, 1);
    aprox(d.x, 0); aprox(d.y, -1);
    // arriba con lateral: diagonal hacia ese lado
    d = direccionLengua({ up: true, left: true }, 1);
    aprox(d.x, -Math.SQRT1_2); aprox(d.y, -Math.SQRT1_2);
    // abajo: horizontal en la dirección pulsada o en la que mira
    d = direccionLengua({ down: true }, 1);
    aprox(d.x, 1); aprox(d.y, 0);
    d = direccionLengua({ down: true, left: true }, 1);
    aprox(d.x, -1); aprox(d.y, 0);
    d = direccionLengua({ down: true }, -1);
    aprox(d.x, -1); aprox(d.y, 0);
    // izquierda/derecha sin arriba/abajo: diagonal arriba en ese sentido
    d = direccionLengua({ left: true }, 1);
    aprox(d.x, -Math.SQRT1_2); aprox(d.y, -Math.SQRT1_2);
    d = direccionLengua({ right: true }, -1);
    aprox(d.x, Math.SQRT1_2); aprox(d.y, -Math.SQRT1_2);
});

test('Ruperto: buscarAnclaje detecta techos y paredes dentro de 336 px y no engancha a menos de MIN_LARGO', () => {
    // techo en y=80 (sólido si y<80); boca en (100,126)
    const techo = (x, y) => y < 80;
    const g = buscarAnclaje(techo, 100, 126, { x: 0, y: -1 });
    assert.ok(g, 'encuentra el techo');
    assert.equal(g.x, 100);
    assert.ok(g.y >= 80 && g.y <= 84, 'ancla pegada al techo: ' + g.y);
    assert.ok(Math.abs(g.dist - (126 - g.y)) < 1e-6);
    // pared en x=200 (sólido si x>200)
    const pared = (x) => x > 200;
    const p = buscarAnclaje(pared, 100, 150, { x: 1, y: 0 });
    assert.ok(p, 'encuentra la pared');
    assert.ok(Math.abs(p.x - 200) < 0.01, 'ancla en la cara de la pared: ' + p.x);
    assert.equal(p.y, 150);
    // fuera de alcance: techo a 380 px de la boca
    const lejos = (x, y) => y < -130;
    assert.equal(buscarAnclaje(lejos, 100, 250, { x: 0, y: -1 }), null);
    // dentro del alcance a 330 px
    const cerca = (x, y) => y < -80;
    assert.ok(buscarAnclaje(cerca, 100, 250, { x: 0, y: -1 }));
    // sólido pegado a la boca: < MIN_LARGO, no engancha
    const pegado = (x, y) => y < 120;
    assert.equal(buscarAnclaje(pegado, 100, 126, { x: 0, y: -1 }), null);
    // diagonal: techo y<0 delante
    const diag = buscarAnclaje((x, y) => y < 0, 100, 100, { x: Math.SQRT1_2, y: -Math.SQRT1_2 });
    assert.ok(diag && diag.y <= 2 && diag.x > 100);
});

test('Ruperto: disparar engancha con longitud, ángulo y velocidad angular heredada; fallar deja la lengua recogiéndose', () => {
    const l = crearLengua();
    const player = { x: 100, y: 150, vx: 60, vy: 0, facing: 1, onGround: true };
    const techo = (x, y) => y < 80;
    const ok = dispararLengua(l, player, techo, { up: true });
    assert.equal(ok, true);
    assert.equal(l.estado, 'enganchado');
    assert.equal(l.ax, 100);
    assert.ok(Math.abs(l.ay - 82) <= 2);
    assert.ok(Math.abs(l.largo - (126 - l.ay)) < 1e-6);
    aprox(l.theta, 0, 1e-6);
    aprox(l.omega, player.vx / l.largo, 1e-6);
    // ya enganchado no vuelve a disparar
    assert.equal(dispararLengua(l, player, techo, { up: true }), false);

    // fallo: no hay sólido en la dirección
    const f = crearLengua();
    const okF = dispararLengua(f, player, () => false, {});
    assert.equal(okF, false);
    assert.equal(f.estado, 'fallo');
    assert.equal(f.enfriar, R.ENFRIAR);
    const dir = direccionLengua({}, 1);
    aprox(f.puntaX, player.x + dir.x * R.ALCANCE, 1e-6);
    aprox(f.puntaY, player.y - R.BOCA + dir.y * R.ALCANCE, 1e-6);
    // no se puede redisparar hasta que se recoja y pase el enfriamiento
    assert.equal(dispararLengua(f, player, () => false, {}), false);
    for (let i = 0; i < 12; i++) actualizarLengua(f, DT);
    assert.equal(f.estado, 'listo');
    assert.equal(f.enfriar, 0);
    assert.equal(dispararLengua(f, { ...player, vy: -50 }, techo, { up: true }), true);
    // sin sólido en alcance pero sólido fuera: también falla
    const g = crearLengua();
    assert.equal(dispararLengua(g, player, (x, y) => y < -300, { up: true }), false);
    assert.equal(g.estado, 'fallo');
});

test('Ruperto: péndulo con gravedad, bombeo izquierda/derecha y enrollado con abajo', () => {
    const l = crearLengua();
    l.estado = 'enganchado'; l.ax = 100; l.ay = 0; l.theta = 0.5; l.omega = 0; l.largo = 100;
    for (let i = 0; i < 12; i++) actualizarColgada(l, DT, {});
    assert.ok(l.theta < 0.5, 'la gravedad lo lleva hacia la vertical');
    assert.ok(l.omega < 0);
    const c = cuerpoColgando(l);
    aprox(c.x, l.ax + Math.sin(l.theta) * l.largo, 1e-6);
    aprox(c.y, l.ay + Math.cos(l.theta) * l.largo + R.BOCA, 1e-6);
    aprox(c.y, 100 * Math.cos(l.theta) + R.BOCA, 1e-6);

    // bombear a la derecha acelera hacia la derecha respecto a no bombear
    const base = crearLengua();
    Object.assign(base, { estado: 'enganchado', ax: 100, ay: 0, theta: 0, omega: 0, largo: 100 });
    const dcha = { ...base };
    const izq = { ...base };
    actualizarColgada(base, DT, {});
    actualizarColgada(dcha, DT, { right: true });
    actualizarColgada(izq, DT, { left: true });
    assert.ok(dcha.omega > base.omega && izq.omega < base.omega);
    for (let i = 0; i < 20; i++) actualizarColgada(dcha, DT, { right: true });
    assert.ok(dcha.omega > 0, 'el bombeo mantenido gana amplitud');

    // enrollar con abajo acorta el largo y sube los pies
    const col = crearLengua();
    Object.assign(col, { estado: 'enganchado', ax: 100, ay: 0, theta: 0, omega: 0, largo: 120 });
    const yAntes = cuerpoColgando(col).y;
    for (let i = 0; i < 20; i++) actualizarColgada(col, DT, { down: true });
    assert.ok(col.largo < 120, 'se enrolla con abajo');
    assert.ok(cuerpoColgando(col).y < yAntes, 'sube hacia el agarre');
    for (let i = 0; i < 200; i++) actualizarColgada(col, DT, { down: true });
    assert.equal(col.largo, R.MIN_LARGO, 'no se encoge más allá del mínimo');

    // el ángulo se limita a ±ANG_MAX sin dar la vuelta
    const lim = crearLengua();
    Object.assign(lim, { estado: 'enganchado', ax: 0, ay: 0, theta: R.ANG_MAX, omega: 3, largo: 100 });
    for (let i = 0; i < 30; i++) actualizarColgada(lim, DT, { right: true });
    assert.ok(lim.theta <= R.ANG_MAX + 1e-9);
    assert.ok(lim.omega <= R.OMEGA_MAX + 1e-9);
});

test('Ruperto: soltar conserva la velocidad tangencial, el salto da impulso y luego hay enfriamiento', () => {
    const l = crearLengua();
    Object.assign(l, { estado: 'enganchado', ax: 50, ay: 10, theta: 0.4, omega: -2, largo: 100 });
    const vSin = soltarLengua(l, {});
    aprox(vSin.vx, Math.cos(0.4) * 100 * -2, 1e-6);
    aprox(vSin.vy, -Math.sin(0.4) * 100 * -2, 1e-6);
    assert.equal(l.estado, 'listo');
    assert.equal(l.enfriar, R.ENFRIAR);
    assert.equal(l.retra, R.RETRAE_VISUAL);
    assert.deepEqual(l.ultimo, { ax: 50, ay: 10 });
    assert.equal(l.omega, 0);
    // no se redispara hasta pasar el enfriamiento
    const player = { x: 50, y: 120, vx: 0, vy: 0, facing: 1 };
    assert.equal(dispararLengua(l, player, () => true, { up: true }), false);
    for (let i = 0; i < 12; i++) actualizarLengua(l, DT);
    assert.ok(l.enfriar <= 0.0001);
    assert.ok(l.retra <= 0.0001);

    // soltar con salto añade impulso hacia arriba
    const s = crearLengua();
    Object.assign(s, { estado: 'enganchado', ax: 50, ay: 10, theta: 0.4, omega: -2, largo: 100 });
    const vCon = soltarLengua(s, { jump: true });
    aprox(vCon.vx, vSin.vx, 1e-6);
    aprox(vCon.vy, Math.max(R.VY_MIN - 20, Math.min(R.VY_MAX, vSin.vy - R.IMPULSO_SALTO)), 1e-6);
    assert.ok(vCon.vy < vSin.vy, 'el salto impulsa hacia arriba');
    // los límites de velocidad se respetan
    const rapido = crearLengua();
    Object.assign(rapido, { estado: 'enganchado', ax: 0, ay: 0, theta: 0, omega: R.OMEGA_MAX, largo: R.ALCANCE });
    const vMax = soltarLengua(rapido, { jump: true });
    assert.ok(vMax.vx <= R.VX_MAX && vMax.vx >= -R.VX_MAX);
    assert.ok(vMax.vy >= R.VY_MIN - 20 && vMax.vy <= R.VY_MAX);
});

test('Ruperto: cancelar reinicia la lengua y distanciaSegmento sirve para atraer estrellas', () => {
    const l = crearLengua();
    Object.assign(l, { estado: 'enganchado', ax: 10, ay: 20, largo: 80, theta: 0.3, omega: 1, t: 0.05, retra: 0.1, ultimo: { ax: 1, ay: 2 } });
    cancelarLengua(l);
    assert.deepEqual(l, {
        estado: 'listo', ax: 0, ay: 0, largo: 0, theta: 0, omega: 0, t: 0, enfriar: 0,
        puntaX: 0, puntaY: 0, retra: 0, ultimo: null
    });
    aprox(distanciaSegmento(5, 5, 0, 0, 10, 0), 5);
    aprox(distanciaSegmento(15, 0, 0, 0, 10, 0), 5);
    aprox(distanciaSegmento(5, -5, 0, 0, 10, 0), 5);
    aprox(distanciaSegmento(3, 4, 0, 0, 0, 0), 5);
});

test('Ruperto: cableado en index, escena, controlador y desbloqueo al rescate', () => {
    const base = __dirname;
    const escena = fs.readFileSync(path.join(base, 'escena.js'), 'utf8');
    const html = fs.readFileSync(path.join(base, 'index.html'), 'utf8');
    const inicio = fs.readFileSync(path.join(base, 'inicio.html'), 'utf8');
    const ctrl = fs.readFileSync(path.join(base, 'controller.js'), 'utf8');
    assert.match(escena, /window\.Ruperto/);
    assert.match(escena, /CLAVE_RUPERTO/);
    assert.match(escena, /localStorage\.setItem\(CLAVE_RUPERTO, '1'\)/);
    assert.match(escena, /\['ruperto', 'Ruperto'\]/);
    assert.match(escena, /window\.__nj/);
    assert.ok(html.includes('src="ruperto.js"'), 'index carga ruperto.js');
    assert.ok(html.indexOf('src="ruperto.js"') < html.indexOf('src="escena.js"'), 'ruperto.js va antes de escena.js');
    assert.ok(inicio.includes('Lengua-gancho'), 'la pantalla de Controles menciona la lengua-gancho');
    assert.ok(ctrl.includes('RUPERTO_RUN') && ctrl.includes('RUPERTO_JUMP'), 'estadisticas de Ruperto en el controlador');
});
