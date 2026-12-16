'use strict';
// Pruebas de la pantalla de final del juego con la ilustración de la celebración y el Capitán enjaulado.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const finalHtml = fs.readFileSync(path.join(__dirname, 'final.html'), 'utf8');
const escena = fs.readFileSync(path.join(__dirname, 'escena.js'), 'utf8');

test('final.html: ilustración de cierre, título, subtítulo y botones', () => {
    assert.match(finalHtml, /url\("final_juego\.webp"\)/);
    assert.match(finalHtml, /<h1>¡Juego completado!<\/h1>/);
    assert.match(finalHtml, /El Capitán Cerbatana ha sido derrotado/);
    assert.ok(finalHtml.includes('href="inicio.html"'), 'botón Volver al inicio');
    assert.ok(finalHtml.includes('href="index.html?nivel=1"'), 'botón Jugar de nuevo');
    assert.ok(finalHtml.includes('href="escenaJefe.html?piso=1"'), 'botón Piso de los jefes');
    assert.match(finalHtml, /location\.href = 'inicio\.html'/);
    assert.match(finalHtml, /prefers-reduced-motion/);
});

test('final_juego.webp existe y es un WebP válido', () => {
    const img = fs.readFileSync(path.join(__dirname, 'final_juego.webp'));
    assert.ok(img.length > 100000, 'imagen presente (' + img.length + ' bytes)');
    assert.equal(img.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(img.subarray(8, 12).toString('ascii'), 'WEBP');
});

test('flujo: al terminar el nivel 11 se abre final.html (botón «Ver final ▶» y Enter)', () => {
    assert.match(escena, /if \(esNivelFinal\(\)\) \{ saliendo = true; location\.href = 'final\.html'; return; \}/);
    assert.match(escena, /dibujarBotonResultado\(rSig, esUltimo \? 'Ver final ▶' : 'Siguiente ▶', true, botonHover === 'siguiente'\);/);
    assert.match(escena, /if \(!e\.repeat && ganado && !saliendo\) accionSiguienteResultado\(\);/);
});
