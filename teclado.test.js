'use strict';
// Pruebas de regresión de teclado: perder el foco con teclas pulsadas no debe dejar salto/dash bloqueados.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const escena = fs.readFileSync(path.join(__dirname, 'escena.js'), 'utf8');
const jefe = fs.readFileSync(path.join(__dirname, 'escenaJefe.js'), 'utf8');

test('niveles: al perder foco o ocultar la pestaña se limpian las teclas pulsadas', () => {
    assert.match(escena, /addEventListener\('keyup', \(e\) => keys\.delete\(e\.code\)\);\s*\n\s*\/\/[^\n]*\n(?:\s*\/\/[^\n]*\n)*\s*addEventListener\('blur', \(\) => keys\.clear\(\)\);/);
    assert.match(escena, /document\.addEventListener\('visibilitychange', \(\) => \{ if \(document\.hidden\) keys\.clear\(\); \}\);/);
    assert.match(escena, /ArrowLeft', 'ArrowRight', 'ArrowDown'\]\.includes\(e\.code\)\) e\.preventDefault\(\)/);
});

test('jefes: mismo reset de teclado al perder foco y preventDefault de teclas de juego', () => {
    assert.match(jefe, /addEventListener\('keyup', \(e\) => keys\.delete\(e\.code\)\);\s*\n\s*addEventListener\('blur', \(\) => keys\.clear\(\)\);/);
    assert.match(jefe, /document\.addEventListener\('visibilitychange', \(\) => \{ if \(document\.hidden\) keys\.clear\(\); \}\);/);
    assert.match(jefe, /const TECLAS_JUEGO = \[[^\]]*'Space'[^\]]*'KeyX'[^\]]*'ArrowUp'[^\]]*\];/);
    assert.match(jefe, /if \(TECLAS_JUEGO\.includes\(e\.code\)\) e\.preventDefault\(\);/);
});

test('flecha arriba tambien salta (salvo con Ruperto, que la usa para apuntar la lengua)', () => {
    assert.match(escena, /jump: keys\.has\('Space'\) \|\| keys\.has\('KeyZ'\) \|\| \(personaje !== 'ruperto' && keys\.has\('ArrowUp'\)\)/);
    assert.match(jefe, /jump: keys\.has\('Space'\) \|\| keys\.has\('KeyZ'\) \|\| \(personaje !== 'ruperto' && keys\.has\('ArrowUp'\)\)/);
});

test('los botones de personaje sueltan el foco para que Espacio/Enter no los reactiven', () => {
    assert.match(escena, /b\.addEventListener\('click', \(\) => \{ b\.blur\(\); if \(elegirPersonaje\(k\)\) Sonido\.checkpoint\(\); \}\);/);
    assert.match(jefe, /b\.addEventListener\('click', \(\) => \{ b\.blur\(\); if \(elegirPersonaje\(k\) && Sonido\.checkpoint\) Sonido\.checkpoint\(\); \}\);/);
});
