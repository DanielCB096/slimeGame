'use strict';
// Pruebas del HUD limpio de los niveles: título grande al entrar, corazones animados e intentos.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, 'escena.js'), 'utf8');

test('título de nivel: "Nivel N: Nombre" con 1 s de espera y 1 s de desvanecido suave', () => {
    assert.match(src, /const TITULO_NIVEL_HOLD = 1\.0, TITULO_NIVEL_FADE = 1\.0;/);
    assert.match(src, /const texto = `Nivel \$\{nivelIdx \+ 1\}: \$\{nivel\.nombre\}`;/);
    assert.match(src, /if \(tituloNivelT >= TITULO_NIVEL_HOLD \+ TITULO_NIVEL_FADE\) return;/);
    assert.match(src, /alpha = 1 - k \* k \* \(3 - 2 \* k\);/);
    // se reinicia al cargar un nivel y al reiniciar con R
    assert.match(src, /lives = 3; invuln = 0; ganado = false; tiempo = 0; intentos = 1; finTimer = 0; saliendo = false;\s*\n\s*tituloNivelT = 0; corazonesGolpe = 0; vidasHudPrev = 3;/);
    assert.match(src, /ganado = false; tiempo = 0; lives = 3; invuln = 0; finTimer = 0;\s*\n\s*tituloNivelT = 0; corazonesGolpe = 0; vidasHudPrev = 3;/);
    assert.match(src, /dibujarTituloNivel\(\);/);
});

test('HUD del nivel: solo corazones arriba izquierda, tiempo arriba centro e intentos arriba derecha; sin barra de depuración ni progreso', () => {
    // ya no existe la barra de estado inferior con dashes/vy/coyote/tiempo ni la barra de progreso
    assert.equal(src.includes('const estado = `nivel ${nivelIdx + 1}/${NIVELES.length}'), false);
    assert.equal(src.includes('dashes: ${p.dashes}'), false);
    assert.equal(src.includes('ctx.fillRect(bx, by, bw * Math.max(0, Math.min(1, p.x / META.x)), bh)'), false);
    // corazones, reloj central e intentos
    assert.match(src, /const tam = 11, x0 = 28, y0 = 27, sep = 32;/);
    assert.match(src, /const segundosTotales = Math\.max\(0, Math\.floor\(tiempo\)\);/);
    assert.match(src, /const reloj = `\$\{String\(Math\.floor\(segundosTotales \/ 60\)\)\.padStart\(2, '0'\)\}:\$\{String\(segundosTotales % 60\)\.padStart\(2, '0'\)\}`;/);
    assert.match(src, /ctx\.strokeText\(reloj, W \/ 2, 27\);/);
    assert.match(src, /ctx\.fillText\(reloj, W \/ 2, 27\);/);
    assert.match(src, /const texto = `Intentos \$\{intentos\}`;/);
    assert.match(src, /ctx\.strokeText\(texto, W - 20, 27\);/);
    assert.match(src, /ctx\.fillText\(texto, W - 20, 27\);/);
    assert.match(src, /dibujarHUDNivel\(\);/);
});

test('corazones: dibujo vectorial, llenos/vacíos y animación de latido y golpe', () => {
    assert.match(src, /function dibujarCorazonHUD\(cx, cy, tam, lleno\)/);
    assert.match(src, /ctx\.bezierCurveTo\(-tam \* 1\.28/);
    assert.match(src, /const latido = 1 \+ 0\.055 \* Math\.sin\(tiempo \* 4\.5\);/);
    assert.match(src, /const sacudida = corazonesGolpe > 0 \? Math\.sin\(tiempo \* 58\) \* 3\.2 \* corazonesGolpe : 0;/);
    assert.match(src, /if \(lives < vidasHudPrev\) corazonesGolpe = 1;/);
    assert.match(src, /const lleno = i < lives;/);
    // el resumen de victoria ya no depende del glifo ♥
    assert.equal(src.includes("'♥'.repeat(Math.max(0, lives))"), false);
});
