'use strict';
// Pruebas de la pantalla de inicio (portada con la ilustración de los cuatro protagonistas).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const inicio = fs.readFileSync(path.join(__dirname, 'inicio.html'), 'utf8');
const index = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const jefe = fs.readFileSync(path.join(__dirname, 'escenaJefe.js'), 'utf8');

test('portada: usa la ilustración de inicio y ofrece Jugar, Piso de los jefes y Controles', () => {
    assert.match(inicio, /url\("pantalla_inicio\.webp"\)/);
    assert.match(inicio, /<h1>.*Slime.*Game.*<\/h1>/s);
    assert.ok(inicio.includes('href="index.html?nivel=1"'), 'botón Jugar abre el nivel 1');
    assert.ok(inicio.includes('href="escenaJefe.html?piso=1"'), 'botón del Piso de los jefes');
    assert.match(inicio, /id="abrir-controles"/);
    assert.match(inicio, /id="controles"/);
    assert.match(inicio, /<dialog id="controles"/);
    assert.match(inicio, /location\.href = 'index\.html\?nivel=1'/);
    assert.match(inicio, /Lengua-gancho de Ruperto/);
    assert.match(inicio, /caparazón que rebota/);
});

test('portada: la imagen de inicio existe y es un WebP válido', () => {
    const img = fs.readFileSync(path.join(__dirname, 'pantalla_inicio.webp'));
    assert.ok(img.length > 100000, 'imagen presente (' + img.length + ' bytes)');
    assert.equal(img.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(img.subarray(8, 12).toString('ascii'), 'WEBP');
});

test('flujo: index.html sin parámetros redirige a inicio.html, pero los niveles directos siguen funcionando', () => {
    assert.match(index, /if \(!\/\[\?&\]nivel=\\d\+\/\.test\(location\.search\) && !\/\[\?&\]personaje=\(slime\|brisa\|ruperto\|tula\)\/\.test\(location\.search\)\) location\.replace\('inicio\.html'\);/);
    // al completar el Piso de los jefes se vuelve a la portada
    assert.match(jefe, /saliendo = true; location\.href = 'inicio\.html';/);
    assert.match(jefe, /if \(jefe && jefe\.victoria\) accionSiguienteJefe\(\);/);
    // los niveles directos (?nivel=N) no redirigen y el juego sigue cargando sus scripts
    assert.ok(index.includes('src="escena.js"'));
    assert.ok(index.includes('id="personajes"'));
    // la barra larga de controles ya no está bajo el canvas: vive solo en la pantalla de Controles
    assert.equal(index.includes('<p><kbd>'), false);
    assert.ok(inicio.includes('Lengua-gancho de Ruperto'));
});
