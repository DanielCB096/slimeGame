'use strict';
// Pruebas del nivel 4 (Mundo 2 · Nivel 1): El Bosque Sombrío.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { C, createPlayer, step } = require('./controller.js');
const Bosque = require('./bosque.js');
const Peligros = require('./peligros.js');
const Enemigos = require('./enemies.js');

// Extrae los datos de NIVELES de escena.js para comprobar El Bosque Sombrío (índice 3).
const src = fs.readFileSync(path.join(__dirname, 'escena.js'), 'utf8');
const NIVELES = eval(src.match(/const NIVELES = (\[[\s\S]*?\n    \]);/)[1]);
const nivel = NIVELES[3];
const solidAt = (x, y) => nivel.solidos.some(([sx, sy, sw, sh]) => x >= sx && x <= sx + sw && y > sy && y <= sy + sh);

function simularSalto(edgeX, y, lead = 2, startX) {
    const p = createPlayer(startX == null ? edgeX - 70 : startX, y);
    let salto = false;
    for (let f = 0; f < 300; f++) {
        const jump = p.onGround ? p.x >= edgeX - lead : true;
        step(p, { right: true, jump }, solidAt);
        if (p.vy < -100) salto = true;
        if (salto && p.onGround) break;
    }
    return { x: p.x, y: p.y, onGround: p.onGround };
}

test('nivel 4 (El Bosque Sombrío): 30 estrellas, 2 banderas, 5 charcos, 3 hongos, 3 lianas, 4 enemigos y rescate de Brisa', () => {
    assert.equal(nivel.nombre, 'El Bosque Sombrío');
    assert.equal(nivel.tema, 'bosque');
    assert.equal(nivel.estrellas.length, 30);
    assert.equal(nivel.banderas.length, 2);
    assert.equal(nivel.estrellasGrandes.length, 1, 'secreto de la ruta alta');
    assert.equal(nivel.charcos.length, 5, '5 charcos de ácido');
    assert.deepEqual(nivel.charcos.map(([x, y, w]) => w), [44, 52, 64, 220, 150], 'el grande de las lianas mide 220 px');
    assert.equal(nivel.hongos.length, 3, '3 honguitos de esporas');
    assert.equal(nivel.lianas.length, 3, '1 de práctica + 2 encadenadas');
    const porTipo = {};
    for (const [t] of nivel.enemigos) porTipo[t] = (porTipo[t] || 0) + 1;
    assert.deepEqual(porTipo, { spikes: 1, spear: 1, jumper: 1, dart: 1 }, '1 casco, 1 lancero, 1 saltarín y 1 lanzadardos');
    assert.equal(nivel.trampas.length + nivel.pinchos.length + nivel.rodillos.length + nivel.agua.length, 0);
    assert.ok(nivel.bocaAcido && nivel.sinCueva && nivel.caidaY);
    assert.deepEqual(nivel.rescate, { x: 4990, y: 284 }, 'jaula de Brisa sobre el 5.º charco');
    // banderas: raíz grande (tramo 2) y rama ancha (tramo 4)
    assert.deepEqual(nivel.banderas, [{ x: 1300, y: 302 }, { x: 3350, y: 344 }]);
    // ninguna estrella dentro de un bloque sólido
    for (const [x, y] of nivel.estrellas) assert.equal(solidAt(x, y), false, `estrella en sólido (${x},${y})`);
    for (const [x, y] of nivel.estrellasGrandes) assert.equal(solidAt(x, y), false, `estrella grande en sólido (${x},${y})`);
    // enemigos, hongos y banderas con suelo bajo los pies
    for (const [t, x, y] of nivel.enemigos) assert.equal(solidAt(x, y + 2), true, `enemigo sin suelo: ${t} en (${x},${y})`);
    for (const [x, y] of nivel.hongos) assert.equal(solidAt(x, y + 2), true, `hongo sin suelo (${x},${y})`);
    for (const b of nivel.banderas) assert.equal(solidAt(b.x, b.y + 2), true, `bandera sin suelo (${b.x},${b.y})`);
});

test('nivel 4: los 17 saltos obligatorios se alcanzan con la física del controlador', () => {
    const saltos = [
        // [borde de despegue, y, x mín, x máx, y objetivo, nombre, anticipación (px antes del borde)]
        [880, 390, 936, 2066, 390, 'salida del bosque -> raíces (hoyo 1)', 2],
        [996, 390, 996, 1116, 344, 'suelo -> primera raíz R1', 2],
        [1116, 344, 1160, 1380, 302, 'R1 -> raíz grande con bandera 1 (R2)', 2],
        [1380, 302, 1420, 1504, 256, 'R2 -> R3 (ruta alta)', 2],
        [1504, 256, 1540, 1624, 214, 'R3 -> R4', 2],
        [1624, 214, 1670, 1760, 174, 'R4 -> R5', 2],
        [1760, 174, 1790, 1890, 134, 'R5 -> R5b (secreto)', 2],
        [1890, 134, 1930, 2020, 212, 'R5b -> R6 (bajada)', 14],
        [2066, 390, 2120, 3200, 390, 'raíces -> tramo del honguito (hoyo 2)', 2],
        [3200, 390, 3260, 4400, 390, 'tramo del honguito -> lianas (hoyo 3)', 2],
        [4400, 390, 4400, 4530, 336, 'suelo -> rama del lanzadardos', 20],
        [4530, 336, 4600, 4680, 346, 'rama del lanzadardos -> C1 (claro de Brisa)', 2],
        [4600, 390, 4600, 4680, 346, 'suelo -> rama C1', 2],
        [4680, 346, 4700, 4780, 304, 'C1 -> C2', 2],
        [4780, 304, 4800, 4880, 260, 'C2 -> C3', 2],
        [4880, 260, 4890, 4990, 212, 'C3 -> rama de la cuerda (Btop)', 8],
        [5460, 390, 5520, 6120, 390, 'claro de Brisa -> cueva del ácido (hoyo 4)', 2]
    ];
    for (const [edgeX, y, x0, x1, ty, nombre, lead] of saltos) {
        const r = simularSalto(edgeX, y, lead);
        const yOk = Math.abs(r.y - ty) < 8 || (nombre.includes('->') && r.y <= ty + 1 && r.y >= ty - 8);
        assert.ok(r.onGround && r.x >= x0 - 2 && r.x <= x1 + 2 && yOk,
            `${nombre}: aterriza en x=${r.x.toFixed(1)}, y=${r.y.toFixed(1)} (esperado x ${x0}..${x1}, y≈${ty})`);
    }
});

test('nivel 4: hongos con su contexto (solo, junto al charco y con el saltarín) y dardos que alcanzan a la liana', () => {
    // 1.er hongo solo en espacio seguro; 2.º junto al 3.er charco; 3.º junto al saltarín
    const piscina3 = nivel.charcos[2];
    const [x2] = nivel.hongos[1];
    assert.ok(Math.abs(x2 - piscina3[0]) < 130, 'el 2.º hongo está junto al charco (' + x2 + ' vs ' + piscina3[0] + ')');
    const jumper = nivel.enemigos.find(([t]) => t === 'jumper');
    assert.ok(jumper && Math.abs(jumper[1] - nivel.hongos[2][0]) < 160, 'el 3.er hongo está junto al saltarín');
    // los hongos están lejos de las banderas (espacio seguro para aprender)
    for (const [hx] of nivel.hongos) for (const b of nivel.banderas) assert.ok(Math.abs(hx - b.x) > 300);
    // charco de 64 px: no se cruza andando; las lianas de práctica y encadenadas están a la altura de las manos
    assert.equal(nivel.lianas[0][1] + Bosque.B.LIANA_LARGO, 297);
    for (const [ax, ay] of nivel.lianas) assert.equal(ay + Bosque.B.LIANA_LARGO, 297, 'nudo a la altura del salto desde el suelo');
    // el lanzadardos de la rama (y=336) dispara a y = 336 - DART_Y = 317: alcanza al slime colgado cerca de la vertical
    const dart = nivel.enemigos.find(([t]) => t === 'dart');
    const yDardo = dart[2] - Enemigos.E.DART_Y;
    const cuerpoAbajo = 205 + Bosque.B.LIANA_LARGO + Bosque.B.LIANA_CUERPO;
    assert.ok(yDardo >= cuerpoAbajo - C.HIT_H && yDardo <= cuerpoAbajo, 'el dardo (' + yDardo + ') da al slime colgado (' + (cuerpoAbajo - C.HIT_H) + '..' + cuerpoAbajo + ')');
    // pero no al slime que va por el suelo antes del charco
    const charcoGrande = nivel.charcos[3];
    assert.ok(charcoGrande[2] >= 200, 'charco grande de 220 px imposible de saltar');
    assert.ok(yDardo < 390 - C.HIT_H, 'el dardo pasa por encima del slime en el suelo');
});

test('nivel 4: la liana de práctica se agarra saltando y las dos encadenadas cruzan el charco grande sin tocar el ácido', () => {
    function crearSim() {
        const p = createPlayer(60, 390);
        const lianas = Bosque.crearLianas(nivel.lianas);
        const charcos = nivel.charcos.map(([x, y, w]) => Peligros.crearCharco(x, y, w ? { ancho: w } : undefined));
        const st = { p, lianas, lianaActual: null, prevJump: false, eventos: [], acido: 0, grab: 0 };
        st.ir = (x, y) => { p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.onGround = true; p.facing = 1; };
        st.frame = (input) => {
            const jump = Boolean(input.jump);
            for (const l of lianas) if (l !== st.lianaActual) Bosque.actualizarLiana(l, C.DT);
            let bloqueado = false;
            if (st.lianaActual) {
                const l = st.lianaActual;
                if (jump && !st.prevJump) {
                    Bosque.actualizarColgada(l, C.DT, input);
                    const vel = Bosque.soltarLiana(l);
                    p.vx = vel.vx; p.vy = vel.vy; p.prevJump = true; p.coyote = 0;
                    st.lianaActual = null; st.prevJump = jump;
                    st.eventos.push('suelta');
                } else {
                    Bosque.actualizarColgada(l, C.DT, input);
                    const c = Bosque.cuerpoColgando(l);
                    p.x = c.x; p.y = c.y; p.vx = 0; p.vy = 0; p.onGround = false; p.squashed = false;
                    p.coyote = 0; p.dashes = C.MAX_DASHES; p.dashTime = 0;
                    p.prevJump = jump; p.prevDash = false;
                    st.prevJump = jump;
                    bloqueado = true;
                }
            }
            if (!bloqueado) step(p, input, solidAt);
            if (!st.lianaActual && !p.onGround) {
                for (const l of lianas) {
                    if (Bosque.puedeAgarrar(l, p)) {
                        Bosque.agarrarLiana(l, p); st.lianaActual = l; st.prevJump = jump;
                        const c = Bosque.cuerpoColgando(l);
                        p.x = c.x; p.y = c.y; p.vx = 0; p.vy = 0; p.onGround = false; p.dashes = C.MAX_DASHES;
                        st.grab++; st.eventos.push('agarra');
                        break;
                    }
                }
            }
            for (const ch of charcos) if (Peligros.tocaCharco(ch, p)) st.acido++;
        };
        return st;
    }
    // A) práctica: correr, saltar bajo la liana, columpiarse y soltar hacia la derecha
    {
        const st = crearSim();
        st.ir(3570, 390);
        let agarrada = false, soltada = false, t = 0;
        for (let f = 0; f < 400 && t < 9; f++, t += C.DT) {
            const p = st.p, l = st.lianaActual;
            let input = {};
            if (!agarrada) input = { right: true, jump: p.onGround ? (p.x >= 3625) : true };
            else if (l) { if (!soltada && l.theta > 0.62 && l.omega > 0) { input = { jump: true }; soltada = true; } }
            else input = { right: true };
            st.frame(input);
            if (st.lianaActual && !agarrada) agarrada = true;
            if (soltada && p.onGround) break;
        }
        assert.equal(agarrada, true, 'se agarra a la liana de práctica saltando desde el suelo');
        assert.equal(soltada, true, 'se suelta con salto y sale despedida');
        assert.equal(st.acido, 0);
        assert.equal(st.p.onGround, true);
        assert.ok(st.p.x > 3680, 'aterriza lejos del punto de agarre: ' + st.p.x.toFixed(1));
        assert.ok(Math.abs(st.p.y - 390) < 6, 'aterriza en el suelo: ' + st.p.y.toFixed(1));
    }
    // B) cadena: correr, saltar al charco grande, agarrarse a las dos lianas y caer al otro lado sin ácido
    {
        const st = crearSim();
        st.ir(4040, 390);
        let t = 0, soltando = 0, cruzo = false;
        for (let f = 0; f < 700 && t < 16; f++, t += C.DT) {
            const p = st.p;
            let input = {};
            if (!st.lianaActual) {
                if (p.onGround && p.x > 4365) { cruzo = true; break; }
                input = { right: true, jump: p.onGround ? (p.x >= 4118) : (p.vy < 0) };
                soltando = 0;
                if (p.y > 460) break;
            } else {
                const l = st.lianaActual;
                if (soltando === 0) {
                    if (l.theta > 0.6 && l.omega > 0) soltando = 1;
                    input = { right: true, jump: false };
                } else if (soltando === 1) { soltando = 2; input = { jump: false }; }
                else { soltando = 0; input = { jump: true }; }
            }
            st.frame(input);
        }
        assert.equal(st.grab, 2, 'se agarra a las dos lianas encadenadas');
        assert.equal(st.acido, 0, 'no toca el ácido del charco grande en ningún tick');
        assert.equal(cruzo, true, 'cruza al otro lado: x=' + st.p.x.toFixed(1) + ' y=' + st.p.y.toFixed(1));
        assert.equal(st.p.onGround, true);
        assert.ok(st.p.x >= 4360 && st.p.y <= 391, 'aterriza pasada la piscina (x=' + st.p.x.toFixed(1) + ', y=' + st.p.y.toFixed(1) + ')');
    }
});

test('nivel 4: Brisa se libera cayendo sobre el nudo con abajo (sin abajo solo se apoya en la cuerda)', () => {
    function simular(conAbajo) {
        const jaula = Bosque.crearJaula(nivel.rescate.x, nivel.rescate.y);
        const sol = (x, y) => solidAt(x, y) || Bosque.solidNudo(jaula, x, y);
        const p = createPlayer(4978, 212); // sobre la rama Btop, junto al borde derecho (4990)
        let roto = false, frames = 0;
        for (let f = 0; f < 260; f++) {
            const vyAntes = p.vy;
            step(p, { right: p.onGround && p.x < 4994, down: conAbajo }, sol);
            if (!roto && Bosque.tocaNudo(jaula, p, vyAntes)) { Bosque.romperJaula(jaula); roto = true; }
            Bosque.actualizarJaula(jaula, C.DT);
            frames++;
            if (roto && p.onGround) break;
            if (!conAbajo && p.onGround && f > 6 && p.x > 4985) break;
        }
        return { jaula, p, roto, frames };
    }
    // con abajo: se rompe la cuerda y cae en la rama de debajo (D, top 344) a salvo
    const a = simular(true);
    assert.equal(a.roto, true, 'caer con abajo rompe la cuerda');
    assert.equal(a.jaula.estado, 'abierta');
    assert.equal(a.jaula.brisa, true);
    assert.equal(a.p.onGround, true);
    assert.ok(Math.abs(a.p.y - 344) < 8, 'aterriza en la rama D (y≈344): ' + a.p.y.toFixed(1));
    assert.ok(a.jaula.caida >= 10, 'la jaula vacía cae hacia el ácido');
    // sin abajo: el nudo es sólido y solo se apoya encima; no se rompe
    const b = simular(false);
    assert.equal(b.roto, false, 'sin el movimiento hacia abajo no se rompe');
    assert.equal(b.jaula.estado, 'cerrada');
    assert.equal(b.jaula.brisa, false);
    assert.equal(b.p.onGround, true);
    assert.ok(Math.abs(b.p.y - 284) < 8, 'se queda de pie sobre el nudo (y≈284): ' + b.p.y.toFixed(1));
});
