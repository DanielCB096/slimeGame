'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { E, createEnemy, updateEnemy, touchResult, dartPlatformAt, rockPlatformAt } = require('./enemies.js');

const DT = 1 / 30;
const piso = (x, y) => y > 100;
const avanzar = (e, p, n = 1, sol = piso) => { for (let i = 0; i < n; i++) updateEnemy(e, p, DT, sol); return e; };
const jugador = (x, y = 100, extra = {}) => ({ x, y, vy: 0, onGround: true, dashTime: 0, ...extra });

test('el lancero patrulla, avisa 0.4 s, embiste a 2.5-3x y descansa 0.8 s', () => {
    const e = createEnemy('spear', 200, 100, { dir: 1 });
    const p = jugador(400);
    avanzar(e, p);
    assert.equal(e.state, 'warn');
    assert.equal(e.x, 200, 'se detiene al verte');
    let ticks = 0;
    while (e.state === 'warn' && ticks < 60) { avanzar(e, p); ticks++; }
    assert.equal(e.state, 'charge');
    assert.ok(ticks >= 10 && ticks <= 13, `aviso de ~0.4 s (${ticks} ticks)`);
    assert.equal(e.targetX, 400, 'recuerda dónde estabas al avisar');
    const x0 = e.x;
    avanzar(e, p);
    const vel = (e.x - x0) / DT;
    assert.ok(vel >= 2.5 * E.SPEAR_PATROL && vel <= 3 * E.SPEAR_PATROL, `velocidad de embestida ${vel}`);
    p.x = 100; // si te mueves, la embestida sigue hasta donde estabas
    ticks = 0;
    while (e.state === 'charge' && ticks < 300) { avanzar(e, p); ticks++; }
    assert.equal(e.state, 'recover');
    assert.equal(e.x, 400, 'llega al punto donde estabas');
    const xRec = e.x;
    ticks = 0;
    while (e.state === 'recover' && ticks < 120) { avanzar(e, p); ticks++; }
    assert.equal(e.x, xRec, 'quieto y cansado durante la recuperación');
    assert.ok(ticks >= 22 && ticks <= 25, `recuperación de ~0.8 s (${ticks} ticks)`);
    assert.equal(e.state, 'patrol');
});

test('el lancero no ve por la espalda ni a otra altura', () => {
    const espalda = createEnemy('spear', 200, 100, { dir: 1 });
    avanzar(espalda, jugador(100));
    assert.equal(espalda.state, 'patrol');
    const arriba = createEnemy('spear', 200, 100, { dir: 1 });
    avanzar(arriba, jugador(400, 40));
    assert.equal(arriba.state, 'patrol');
});

test('la embestida del lancero choca con la pared y no se sale de la plataforma', () => {
    const conPared = (x, y) => y > 100 || (x >= 260 && x <= 300 && y > 50);
    const e = createEnemy('spear', 200, 100, { dir: 1 });
    const p = jugador(400);
    let ticks = 0;
    while (e.state !== 'recover' && ticks < 300) { avanzar(e, p, 1, conPared); ticks++; }
    assert.equal(e.state, 'recover');
    assert.ok(e.x < 260, `se detiene antes de la pared (x=${e.x})`);
    assert.ok(e.x < 400);
});

test('el slime con casco de punta patrulla su plataforma sin perseguir y no se puede pisar ni atravesar con dash', () => {
    const plataforma = (x, y) => y > 100 && x >= 0 && x <= 300;
    const e = createEnemy('spikes', 150, 100, { dir: 1 });
    const p = jugador(10);
    let minX = e.x, maxX = e.x, giros = 0, dirAntes = e.dir;
    for (let i = 0; i < 700; i++) {
        avanzar(e, p, 1, plataforma);
        minX = Math.min(minX, e.x); maxX = Math.max(maxX, e.x);
        if (e.dir !== dirAntes) { giros++; dirAntes = e.dir; }
    }
    assert.ok(giros >= 2, 'va y vuelve por la plataforma');
    assert.ok(minX >= 0 && maxX <= 300, `no se sale de la plataforma (${minX}..${maxX})`);
    assert.ok(minX < 30 && maxX > 270, 'recorre casi toda la plataforma');
    e.x = 150;
    assert.equal(touchResult(e, { x: 150, y: 96, dashTime: 0 }, 120), 'damage', 'caerle encima daña');
    assert.equal(touchResult(e, { x: 150, y: 100, dashTime: 0.1 }, 0), 'damage', 'el dash tampoco lo atraviesa: es un peligro que se esquiva');
    assert.equal(touchResult(e, { x: 150, y: 100, dashTime: 0 }, 0), 'damage');
});

test('el lanzarrocas descansa fuera de 5 m y apunta 0.5 s antes de lanzar', () => {
    const lejos = createEnemy('thrower', 300, 100);
    const p = jugador(300 + E.THROWER_RANGE + 1);
    avanzar(lejos, p, 120);
    assert.equal(lejos.state, 'idle');
    assert.equal(lejos.rocks.length, 0, 'en reposo no lanza nada');

    const e = createEnemy('thrower', 300, 100);
    p.x = 600;
    avanzar(e, p);
    assert.equal(e.state, 'aim');
    assert.equal(e.rocks.length, 0, 'primero apunta con la roca en alto');
    avanzar(e, p, 13);
    assert.equal(e.rocks.length, 0, 'aún no ha lanzado');
    let ticks = 0;
    while (e.rocks.length === 0 && ticks < 10) { avanzar(e, p); ticks++; }
    assert.equal(e.rocks.length, 1);
    assert.equal(e.state, 'reload');
});

test('la roca cae en arco donde estabas al lanzar y marca ese punto', () => {
    const e = createEnemy('thrower', 300, 100);
    const p = jugador(600);
    avanzar(e, p);
    while (e.rocks.length === 0) avanzar(e, p);
    const roca = e.rocks[0];
    assert.equal(roca.targetX, 600, 'objetivo fijado al lanzar');
    assert.equal(roca.targetY, 100, 'sombra en el suelo bajo donde estabas');
    assert.ok(roca.vx > 0 && roca.vy < 0, 'sale hacia ti y hacia arriba');
    p.x = 300 + E.THROWER_RANGE + 200; // te vas lejos: la roca no te persigue y el lanzarrocas no vuelve a disparar
    let minY = roca.y, ultimaX = roca.x, ticks = 0;
    while (!roca.settled && ticks < 200) { avanzar(e, p); minY = Math.min(minY, roca.y); ultimaX = roca.x; ticks++; }
    assert.equal(roca.settled, true, 'la roca aterriza y se asienta');
    assert.ok(minY < 100, 'describe un arco por encima del suelo');
    assert.ok(Math.abs(ultimaX - 600) < 15, `cae donde estabas (x=${ultimaX})`);
    assert.ok(ticks >= 25 && ticks <= 40, `vuelo de ~1 s (${ticks} ticks)`);
    // la roca asentada es plataforma temporal (8 s) y luego desaparece
    assert.equal(roca.x, 600);
    assert.equal(roca.targetY, 100);
    assert.equal(rockPlatformAt([e], 600, 100), false, 'justo en el borde superior no colisiona');
    assert.equal(rockPlatformAt([e], 600, 106), true, 'se puede pisar la roca asentada');
    assert.equal(rockPlatformAt([e], 640, 106), false, 'fuera del ancho de la roca');
    avanzar(e, p, Math.round((E.ROCK_SETTLED_TIME - 0.2) / DT));
    assert.equal(e.rocks.length, 1, 'sigue ahí antes de los 8 s');
    avanzar(e, p, Math.round(0.4 / DT));
    assert.equal(e.rocks.length, 0, 'desaparece tras ROCK_SETTLED_TIME');
});

test('la roca lanzada sobre un hueco sin suelo se asienta a la altura del suelo como puente', () => {
    const e = createEnemy('thrower', 300, 100);
    // jugador en el aire sobre un hueco (x=600 sin suelo)
    const hueco = (x, y) => y > 100 && x < 550;
    const p = jugador(600);
    avanzar(e, p, 1, hueco);
    while (e.rocks.length === 0) avanzar(e, p, 1, hueco);
    const roca = e.rocks[0];
    assert.equal(roca.targetY, 390, 'sin suelo se asienta a y=390');
    let ticks = 0;
    while (!roca.settled && ticks < 200) { avanzar(e, p, 1, hueco); ticks++; }
    assert.equal(roca.settled, true);
    assert.equal(rockPlatformAt([e], 600, 395), true, 'sirve de puente en el hueco');
});

test('el lanzarrocas recarga 1.5-2 s, cancela si sales del radio y vuelve a reposo', () => {
    const e = createEnemy('thrower', 300, 100);
    const p = jugador(600);
    avanzar(e, p);
    while (e.rocks.length === 0) avanzar(e, p);
    avanzar(e, p, 44); // 1.47 s
    assert.equal(e.state, 'reload', 'sigue recargando');
    let recarga = 44;
    while (e.state === 'reload' && recarga < 120) { avanzar(e, p); recarga++; }
    assert.ok(recarga >= 52 && recarga <= 54, `recarga de ~1.75 s (${recarga} ticks)`);
    assert.equal(e.state, 'idle');
    const rocasAntes = e.rocks.length; // la primera roca puede seguir asentada como plataforma
    let apunta = 0;
    while (e.rocks.length === rocasAntes && apunta < 40) { avanzar(e, p); apunta++; }
    assert.equal(e.rocks.length, rocasAntes + 1, 'lanza una segunda roca tras apuntar de nuevo');
    assert.ok(apunta >= 15 && apunta <= 17, `vuelve a apuntar ~0.5 s (${apunta} ticks)`);

    const cancelado = createEnemy('thrower', 300, 100);
    cancelado.state = 'aim'; cancelado.timer = E.THROWER_AIM;
    avanzar(cancelado, jugador(600), 5);
    avanzar(cancelado, jugador(300 + E.THROWER_RANGE + 50), 60);
    assert.equal(cancelado.state, 'idle');
    assert.equal(cancelado.rocks.length, 0, 'si sales del radio no lanza');
});

test('el saltarín salta al instante si saltas cerca, no persigue y descansa al caer', () => {
    const e = createEnemy('jumper', 300, 100);
    const lejos = jugador(650, 100, { vy: -230, onGround: false });
    avanzar(e, lejos);
    assert.equal(e.state, 'idle', 'lejos no reacciona');
    const enSuelo = jugador(350);
    avanzar(e, enSuelo);
    assert.equal(e.state, 'idle', 'si corres por el suelo sin saltar, no salta');
    const saltando = jugador(350, 100, { vy: -230, onGround: false });
    avanzar(e, saltando);
    assert.equal(e.state, 'air', 'salta al instante');
    assert.equal(e.vy, E.JUMPER_VY);
    let maxAltura = 0, ticks = 0;
    while (e.state === 'air' && ticks < 100) { avanzar(e, saltando); maxAltura = Math.max(maxAltura, 100 - e.y); ticks++; }
    assert.equal(e.state, 'recover');
    assert.equal(e.x, 300, 'no se mueve en horizontal');
    assert.equal(e.y, 100, 'cae en su sitio');
    assert.ok(maxAltura >= 60 && maxAltura <= 75, `sube a tu misma altura (${maxAltura.toFixed(1)} px)`);
    let rec = 0;
    while (e.state === 'recover' && rec < 60) { avanzar(e, saltando, 1); rec++; }
    assert.ok(rec >= 20 && rec <= 23, `descansa ~0.7 s (${rec} ticks)`);
    assert.equal(e.state, 'idle');
    avanzar(e, saltando);
    assert.equal(e.state, 'air', 'pasado el descanso vuelve a saltar');
});

test('al saltarín se le vence con dash o pisándolo en el suelo, no en el aire', () => {
    const e = createEnemy('jumper', 100, 100);
    assert.equal(touchResult(e, { x: 100, y: 96, dashTime: 0 }, 120), 'stomp');
    e.state = 'air';
    assert.equal(touchResult(e, { x: 100, y: 96, dashTime: 0 }, 120), 'damage', 'en el aire te intercepta');
    assert.equal(touchResult(e, { x: 100, y: 100, dashTime: 0.1 }, 0), 'dash');
    assert.equal(touchResult(e, { x: 150, y: 100, dashTime: 0 }, 0), null);
});

test('el lanzadardos no tiene rango: dispara aunque estés muy lejos, si te ve de frente', () => {
    const e = createEnemy('dart', 2000, 100, { dir: -1 });
    const p = jugador(50);
    avanzar(e, p);
    assert.equal(e.state, 'aim', 'a ~23 m de distancia igual apunta');
    let ticks = 0;
    while (e.darts.length === 0 && ticks < 40) { avanzar(e, p); ticks++; }
    assert.equal(e.darts.length, 1);
    assert.equal(e.state, 'shoot');
    assert.ok(ticks >= 14 && ticks <= 16, `aviso de ~0.5 s (${ticks} ticks)`);
    const d = e.darts[0];
    assert.equal(d.vx, -E.DART_SPEED, 'sale hacia el jugador');
    assert.equal(d.y, 81, 'a la altura del lanzador (pies - 19)');
});

test('el lanzadardos no dispara por la espalda, a otra altura ni con pared en medio', () => {
    const espalda = createEnemy('dart', 1000, 100, { dir: -1 });
    avanzar(espalda, jugador(3000));
    assert.equal(espalda.state, 'idle', 'si estás detrás no te ve');
    const miraDerecha = createEnemy('dart', 1000, 100, { dir: 1 });
    avanzar(miraDerecha, jugador(50));
    assert.equal(miraDerecha.state, 'idle');
    const altura = createEnemy('dart', 1000, 100, { dir: -1 });
    avanzar(altura, jugador(300, 40));
    assert.equal(altura.state, 'idle', 'si estás muy por encima no está a la vista');
    const conPared = (x, y) => y > 100 || (x >= 500 && x <= 520 && y > 60);
    const tapado = createEnemy('dart', 1000, 100, { dir: -1 });
    avanzar(tapado, jugador(300), 3, conPared);
    assert.equal(tapado.state, 'idle', 'una pared entre los dos bloquea la vista');
    const despejado = createEnemy('dart', 1000, 100, { dir: -1 });
    avanzar(despejado, jugador(300), 3, piso);
    assert.equal(despejado.state, 'aim');
});

test('el lanzadardos cancela el apuntado si sales de vista, recarga 1.6 s y vuelve a disparar', () => {
    const e = createEnemy('dart', 1000, 100, { dir: -1 });
    const p = jugador(300);
    avanzar(e, p);
    assert.equal(e.state, 'aim');
    p.x = 1400; // pasas por detrás
    avanzar(e, p);
    assert.equal(e.state, 'idle');
    assert.equal(e.darts.length, 0, 'no dispara si te vas antes');
    p.x = 300;
    avanzar(e, p);
    assert.equal(e.state, 'aim');
    let ticks = 0;
    while (e.darts.length === 0 && ticks < 40) { avanzar(e, p); ticks++; }
    const primero = e.darts[0];
    assert.equal(e.state, 'shoot');
    // se queda recargando aunque salgas de vista
    p.x = 1400;
    let recarga = 0;
    while (e.state !== 'idle' && recarga < 120) { avanzar(e, p); recarga++; }
    assert.equal(e.state, 'idle');
    assert.ok(recarga >= 44 && recarga <= 50, `recarga de ~1.6 s (${recarga} ticks)`);
    assert.equal(e.darts.length, 1, 'no lanza más dardos durante la recarga');
    // al volver a estar a la vista vuelve a apuntar y dispara otro dardo
    p.x = 300;
    avanzar(e, p);
    assert.equal(e.state, 'aim');
    ticks = 0;
    while (e.darts.length < 2 && ticks < 40) { avanzar(e, p); ticks++; }
    assert.ok(e.darts.length >= 2 && e.darts[e.darts.length - 1] !== primero, 'lanza un segundo dardo');
});

test('el dardo vuela recto (sin gravedad) y se clava ~6 s como escalón al chocar con un sólido', () => {
    const e = createEnemy('dart', 600, 100, { dir: -1 });
    const p = jugador(900); // detrás: el lanzadardos no apunta
    e.darts.push({ x: 400, y: 81, vx: -E.DART_SPEED, alive: true, stuck: false, dir: -1, timer: 0 });
    const pared = (x, y) => y > 100 || (x <= 300 && y > 60);
    avanzar(e, p, 1, pared);
    assert.equal(e.darts.length, 1);
    assert.ok(Math.abs(e.darts[0].x - (400 - E.DART_SPEED * DT)) < 1e-9, 'avanza a velocidad constante');
    assert.equal(e.darts[0].y, 81, 'no cae: vuela horizontal');
    assert.equal(e.darts[0].vx, -E.DART_SPEED, 'no se frena');
    assert.equal(dartPlatformAt([e], 400, 83), false, 'en vuelo no es plataforma');
    avanzar(e, p, 15, pared);
    assert.equal(e.darts.length, 1, 'al chocar con la pared no desaparece: se clava');
    const d = e.darts[0];
    assert.equal(d.stuck, true);
    assert.equal(d.vx, 0);
    assert.ok(Math.abs(d.x - 300) <= 4, `clavado junto a la pared (x=${d.x})`);
    // escalón temporal: se puede pisar la vara y caduca a los ~6 s
    assert.equal(dartPlatformAt([e], d.x + 10, d.y + 2), true, 'la vara clavada es plataforma');
    assert.equal(dartPlatformAt([e], d.x + 10, d.y - 8), false, 'por encima no');
    avanzar(e, p, Math.round((E.DART_STUCK_TIME - 0.2) / DT), pared);
    assert.equal(e.darts.length, 1, 'sigue clavado antes de 6 s');
    avanzar(e, p, Math.round(0.4 / DT), pared);
    assert.equal(e.darts.length, 0, 'desaparece tras DART_STUCK_TIME');
});

test('el slime aplastado esquiva los dardos: el lanzadardos no lo ve y el dardo pasa por encima', () => {
    const e = createEnemy('dart', 1000, 100, { dir: -1 });
    const aplastado = jugador(300, 100, { squashed: true });
    avanzar(e, aplastado, 5);
    assert.equal(e.state, 'idle', 'aplastado pasa por debajo de su línea de tiro');
    const dePie = jugador(300, 100, { squashed: false });
    avanzar(e, dePie, 1);
    assert.equal(e.state, 'aim', 'de pie sí lo ve');
});

test('el lancero cansado (recover) es inofensivo y el que se queda sin suelo durante la carga se cae', () => {
    const e = createEnemy('spear', 100, 100, { dir: 1 });
    e.state = 'recover'; e.timer = 0.8;
    assert.equal(touchResult(e, { x: 100, y: 100, dashTime: 0 }, 0), null, 'cansado no daña');
    e.state = 'charge';
    assert.equal(touchResult(e, { x: 100, y: 100, dashTime: 0 }, 0), 'damage', 'embistiendo sí daña');
    // carga sobre una plataforma que se acaba a x=240: se cae al suelo de abajo (y=200) en vez de quedar flotando
    const borde = (x, y) => (y > 100 && x <= 240) || y > 200;
    const f = createEnemy('spear', 200, 100, { dir: 1 });
    f.state = 'charge'; f.charging = true; f.targetX = 400;
    let ticks = 0;
    while (f.state === 'charge' && ticks < 100) { avanzar(f, jugador(400, 100), 1, borde); ticks++; }
    assert.equal(f.state, 'fall', 'sin suelo pasa a caer');
    ticks = 0;
    while (f.state === 'fall' && ticks < 300) { avanzar(f, jugador(400, 100), 1, borde); ticks++; }
    assert.ok(f.alive, 'cae y aterriza en el suelo de abajo');
    assert.equal(f.state, 'recover');
    assert.ok(f.y > 100);
});

test('al cuadrado rojo se le pisa por encima y el dash lo atraviesa', () => {
    const e = createEnemy('spear', 100, 100);
    assert.equal(touchResult(e, { x: 100, y: 96, dashTime: 0 }, 120), 'stomp');
    assert.equal(touchResult(e, { x: 110, y: 100, dashTime: 0 }, 0), 'damage');
    assert.equal(touchResult(e, { x: 100, y: 100, dashTime: 0.1 }, 0), 'dash');
});
