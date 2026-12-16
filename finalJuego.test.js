'use strict';
// Pruebas de la pantalla de final del juego con la ilustración de la celebración y el Capitán enjaulado.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const finalHtml = fs.readFileSync(path.join(__dirname, 'final.html'), 'utf8');
const escena = fs.readFileSync(path.join(__dirname, 'escena.js'), 'utf8');
const jefe = fs.readFileSync(path.join(__dirname, 'escenaJefe.js'), 'utf8');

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

test('flujo: el Capitán Cerbatana es el jefe final tras Ruinas del atardecer y al vencerlo se abre final.html', () => {
    // el nivel 11 es el que abre la arena del Capitán
    assert.match(escena, /bocaCapitan: true,\s*\n\s*jefe: 'capitan', jefeAviso: 'En las ruinas del atardecer te espera el Capitán Cerbatana\.',/);
    // urlJefeNivel manda volver=0 en el jefe final (no vuelve a ningún nivel)
    assert.match(escena, /const volver = i === NIVELES\.length - 1 \? 0 : \(\(i \+ 2 <= NIVELES\.length\) \? i \+ 2 : 1\);/);
    // al ganar el nivel 11 se guarda el jefe final pendiente y se entra en su sala
    assert.match(escena, /if \(esNivelFinal\(\) && window\.Progreso\) window\.Progreso\.marcarFinalJefePendiente\(\);/);
    assert.match(jefe, /const esCapitanFinal = \(\) => Boolean\(jefe && jefe\.tipo === 'capitan' && modoHistoria && !enPiso\);/);
    assert.match(jefe, /if \(esCapitanFinal\(\)\) \{\s*\n\s*if \(window\.Progreso\) window\.Progreso\.marcarCompletado\(\);\s*\n\s*saliendo = true; location\.href = 'final\.html'; return;\s*\n\s*\}/);
    assert.match(jefe, /const etiquetaSig = esCapitanFinal\(\) \? 'Ver final ▶' : \(haySiguienteJefe\(\) \? 'Siguiente ▶' : 'Inicio ▶'\);/);
});
