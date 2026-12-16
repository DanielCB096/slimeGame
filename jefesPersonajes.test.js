'use strict';
// Pruebas de los protagonistas en las salas de jefe (Slime, Brisa, Ruperto y Tula).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, 'escenaJefe.html'), 'utf8');
const src = fs.readFileSync(path.join(__dirname, 'escenaJefe.js'), 'utf8');
const escena = fs.readFileSync(path.join(__dirname, 'escena.js'), 'utf8');

test('salas de jefe: selector visible para los cuatro protagonistas y lengua de Ruperto cargada', () => {
    assert.match(html, /<div id="personajes"[^>]*role="group"/);
    assert.match(html, /#personajes button/);
    assert.ok(html.indexOf('<script src="ruperto.js"></script>') >= 0, 'carga ruperto.js');
    assert.ok(html.indexOf('<script src="ruperto.js"></script>') < html.indexOf('<script src="escenaJefe.js"></script>'),
        'ruperto.js va antes de escenaJefe.js');
    for (const nombre of ['Slime', 'Brisa', 'Ruperto', 'Tula']) {
        assert.ok(src.includes(`['${nombre.toLowerCase()}', '${nombre}']`), `botón de ${nombre}`);
    }
});

test('salas de jefe: selector, tecla P, URL ?personaje= y persistencia', () => {
    assert.match(src, /localStorage\.setItem\(CLAVE_PERSONAJE, personaje\)/);
    assert.match(src, /location\.search\.match\(\/\[\?&\]personaje=\(brisa\|ruperto\|tula\|slime\)\/\)/);
    assert.match(src, /e\.code === 'KeyP'[\s\S]{0,120}elegirPersonaje\(siguientePersonaje\(\)\)/);
    assert.match(src, /for \(const \[k, texto\] of \[\['slime', 'Slime'\], \['brisa', 'Brisa'\], \['ruperto', 'Ruperto'\], \['tula', 'Tula'\]\]\)/);
    assert.match(src, /marcarBotonesPersonaje\(\)/);
    // el personaje elegido se conserva al reiniciar, al reaparecer con el Capitán y al volver a los niveles
    assert.match(src, /p = createPlayer\(arena\.spawn\.x, arena\.spawn\.y, personaje\);/);
    assert.match(src, /p = createPlayer\(arena\.spawn\.x, arena\.spawn\.y, personaje\);\s*\n\s*lenguaRuperto = crearLengua\(\);/);
    assert.match(src, /index\.html\?nivel=\$\{nivelVolver\}&personaje=\$\{personaje\}/);
    // el nivel con jefe pasa el protagonista a la sala
    assert.match(escena, /return `escenaJefe\.html\?jefe=\$\{NIVELES\[i\]\.jefe\}&historia=1&volver=\$\{volver\}&personaje=\$\{personaje\}`;/);
});

test('salas de jefe: habilidades de Brisa, Ruperto y Tula conectadas con la física y el daño', () => {
    // Brisa: planeo, dibujo propio y sonido
    assert.match(src, /const planeando = personaje === 'brisa' && !p\.onGround && p\.vy > 1 && p\.vy <= C\.GLIDE_FALL \+ 1 && input\.jump;/);
    assert.match(src, /brisaImg/);
    assert.match(src, /Sonido\.brisaPlaneo/);
    // Ruperto: lengua-gancho sobre la solidez de la arena, columpio, dibujo y suelta con salto
    assert.match(src, /dispararLengua\(lenguaRuperto, p, solido, input\)/);
    assert.match(src, /actualizarColgadaLengua\(lenguaRuperto, C\.DT, input\)/);
    assert.match(src, /soltarLengua\(lenguaRuperto, \{ jump: salta \}\)/);
    assert.match(src, /dibujarLenguaRuperto\(\);/);
    assert.match(src, /rupertoImg/);
    // Tula: caparazón sin salto y sprite propio
    assert.match(src, /tulaImg/);
    assert.match(src, /caparazonRebote/);
    assert.match(src, /const estaEnCaparazon = \(\) => personaje === 'tula' && Boolean\(p\.squashed\) && p\.dashTime <= 0;/);
    // el caparazón repele dardos normales y gruesos, rocas, barriles y contacto; el ácido y las astillas siguen dañando
    assert.match(src, /const golpeD = dardoGolpea\(jefe, p\);[\s\S]{0,500}bloqueaConCaparazon\(\)/);
    assert.match(src, /const golpeG = dardoGruesoGolpea\(jefe, p\);[\s\S]{0,500}bloqueaConCaparazon\(\)/);
    assert.match(src, /const golpeB = barrilGolpea\(jefe, p\);[\s\S]{0,450}bloqueaConCaparazon\(\)[\s\S]{0,160}golpeB\.vx = Math\.abs\(golpeB\.vx\) \|\| 190/);
    assert.match(src, /const roca = tocaRoca\(jefe, p\);[\s\S]{0,550}bloqueaConCaparazon\(\)/);
    assert.match(src, /else if \(tocaJefe\(jefe, p\) && invuln <= 0 && p\.dashTime <= 0\) \{\s*\n\s*if \(!bloqueaConCaparazon\(\)\) danar/);
    assert.match(src, /const golpeA = astillaGolpea\(jefe, p\);[\s\S]{0,220}danar\(/);
    assert.match(src, /if \(invuln <= 0 && !secuenciaActiva && tocaAcido\(jefe, p\)\)/);
});
