'use strict';
// Pruebas de preparación para publicar: guardado/Continuar, controles táctiles y flujo del jefe final.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function memoriaLocalStorage() {
    const datos = {};
    return {
        getItem: (k) => (Object.prototype.hasOwnProperty.call(datos, k) ? datos[k] : null),
        setItem: (k, v) => { datos[k] = String(v); },
        removeItem: (k) => { delete datos[k]; }
    };
}
global.localStorage = memoriaLocalStorage();
const Progreso = require('./progreso.js');

const inicio = fs.readFileSync(path.join(__dirname, 'inicio.html'), 'utf8');
const index = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const jefeHtml = fs.readFileSync(path.join(__dirname, 'escenaJefe.html'), 'utf8');
const touch = fs.readFileSync(path.join(__dirname, 'controles_touch.js'), 'utf8');

test('progreso: guarda el nivel más alto, el jefe final pendiente y el juego completado; no retrocede', () => {
    Progreso.borrar();
    assert.deepEqual(Progreso.leer(), { nivel: 1, completado: false });
    assert.deepEqual(Progreso.registrarNivel(4), { nivel: 4, completado: false });
    assert.deepEqual(Progreso.registrarNivel(2), { nivel: 4, completado: false }, 'repetir un nivel anterior no pierde el avance');
    assert.deepEqual(Progreso.registrarNivel(11), { nivel: 11, completado: false });
    assert.deepEqual(Progreso.marcarFinalJefePendiente(), { nivel: 12, completado: false });
    assert.deepEqual(Progreso.marcarCompletado(), { nivel: 12, completado: true });
    assert.deepEqual(Progreso.registrarNivel(5), { nivel: 12, completado: true }, 'tras completar no se pierde el estado');
    assert.deepEqual(Progreso.registrarNivel(1), { nivel: 1, completado: false }, 'empezar de nuevo reinicia la aventura');
    Progreso.guardar(3, false);
    Progreso.borrar();
    assert.deepEqual(Progreso.leer(), { nivel: 1, completado: false });
});

test('portada: Continuar con el nivel guardado, Nueva partida y nivel 12 como jefe final', () => {
    assert.ok(inicio.includes('src="progreso.js"'));
    assert.match(inicio, /Progreso\.leer\(\)/);
    assert.match(inicio, /btnPrincipal\.href = destino;/);
    assert.ok(inicio.includes('Continuar · Nivel ${prog.nivel}'));
    assert.ok(inicio.includes('Continuar · Jefe final'));
    assert.ok(inicio.includes("escenaJefe.html?jefe=capitan&historia=1&volver=0"));
    assert.ok(inicio.includes('id="btn-nueva"') && inicio.includes('Nueva partida'));
    assert.match(inicio, /Progreso\.borrar\(\);/);
    assert.match(inicio, /location\.href = btnPrincipal \? btnPrincipal\.getAttribute\('href'\) : 'index\.html\?nivel=1';/);
});

test('los niveles y jefes cargan progreso y controles táctiles', () => {
    assert.ok(index.indexOf('src="progreso.js"') >= 0 && index.indexOf('src="progreso.js"') < index.indexOf('src="escena.js"'));
    assert.ok(index.indexOf('src="controles_touch.js"') > index.indexOf('src="escena.js"'));
    assert.ok(jefeHtml.indexOf('src="progreso.js"') >= 0 && jefeHtml.indexOf('src="progreso.js"') < jefeHtml.indexOf('src="escenaJefe.js"'));
    assert.ok(jefeHtml.indexOf('src="controles_touch.js"') > jefeHtml.indexOf('src="escenaJefe.js"'));
    const escena = fs.readFileSync(path.join(__dirname, 'escena.js'), 'utf8');
    assert.match(escena, /if \(window\.Progreso\) window\.Progreso\.registrarNivel\(i \+ 1\);/);
    assert.match(escena, /if \(esNivelFinal\(\) && window\.Progreso\) window\.Progreso\.marcarFinalJefePendiente\(\);/);
});

test('controles táctiles: botones para mover, saltar, dash, abajo, arriba y lengua; pointer events y ?touch=1', () => {
    assert.match(touch, /new URLSearchParams\(location\.search\)/);
    assert.match(touch, /params\.get\('touch'\)/);
    assert.match(touch, /matchMedia\('\(pointer: coarse\)'\)/);
    assert.match(touch, /const appMovil = \/SlimeRunApp\/\.test\(navigator\.userAgent \|\| ''\);/);
    // joystick para las 4 direcciones y botones para E, Dash y Saltar
    assert.ok(touch.includes('id="touch-joystick"') && touch.includes('id="touch-knob"'));
    for (const code of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
        assert.ok(touch.includes(`emitirStick('${code}'`), 'joystick emite ' + code);
    }
    for (const code of ['Space', 'KeyX', 'KeyE']) {
        assert.ok(touch.includes(`data-key="${code}"`), 'botón táctil para ' + code);
    }
    assert.match(touch, /addEventListener\('pointermove'/);
    assert.match(touch, /padding: 6px max\(30px,/);
    assert.match(touch, /addEventListener\('pointerdown', bajar\)/);
    assert.match(touch, /addEventListener\('pointerup', subir\)/);
    assert.match(touch, /addEventListener\('pointercancel', subir\)/);
    assert.match(touch, /new KeyboardEvent\(tipo, \{ code, key: code, bubbles: true, cancelable: true \}\)/);
    assert.match(touch, /touch-action: none;/);
    assert.match(touch, /body\.touch-activo canvas \{ width: min\(100vw, calc\(100dvh \* 16 \/ 9\)\) !important;/);
    assert.match(touch, /addEventListener\('blur', \(\) => \{/);
    assert.ok(touch.includes('▶') && touch.includes('◀') && touch.includes('Saltar') && touch.includes('Dash'));
});

test('paquete de publicación: licencias, créditos, privacidad, ficha de itch.io y capturas', () => {
    const leer = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
    const titulo = 'SlimeRun: La aventura de Slime, Brisa, Ruperto y Tula';
    const licencia = leer('LICENSE');
    assert.match(licencia, /MIT License/);
    assert.match(licencia, /Todos los derechos reservados/);
    assert.match(licencia, /inteligencia artificial generativa/);
    assert.ok(licencia.includes(titulo));
    const creditos = leer('CREDITOS.md');
    assert.match(creditos, /Daniel Bernal/);
    assert.match(creditos, /inteligencia artificial generativa/i);
    assert.match(leer('PRIVACIDAD.md'), /no recoge, transmite ni comparte datos personales/i);
    assert.match(leer('PRIVACIDAD.md'), /slime-progreso/);
    const ficha = leer('FICHA_ITCH.md');
    assert.ok(ficha.includes(titulo) && ficha.includes('Capitán Cerbatana') && ficha.includes('SlimeRun-itch.zip'));
    assert.match(ficha, /inteligencia artificial generativa/i);
    assert.ok(fs.existsSync(path.join(__dirname, 'publicacion', 'portada_itch_630x500.png')));
    assert.ok(fs.existsSync(path.join(__dirname, 'publicacion', 'icono_512.png')));
    const capturas = fs.readdirSync(path.join(__dirname, 'publicacion', 'capturas')).filter((f) => /^\d\d_.*\.png$/.test(f));
    assert.ok(capturas.length >= 6, 'al menos 6 capturas: ' + capturas.length);
    for (const nombre of ['01_portada.png', '08_controles_tactiles.png', '09_final.png']) {
        assert.ok(capturas.includes(nombre), 'captura ' + nombre);
    }
});
