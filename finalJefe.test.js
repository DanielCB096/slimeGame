'use strict';
// Pruebas del final de los jefes: celebración primero, panel compacto con botones y siguiente paso.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, 'escenaJefe.js'), 'utf8');

test('jefes: celebración primero (confeti + estrellas orbitando) y panel tras 0,85 s', () => {
    assert.match(src, /const PANEL_JEFE_RETARDO = 0\.85, PANEL_JEFE_ENTRADA = 0\.35, AUTO_AVANCE_JEFE = 6\.0;/);
    assert.match(src, /if \(!victoriaActiva\) \{\s*\n\s*victoriaActiva = true; victoriaT = 0; mensaje = ''; msgT = 0;/);
    assert.match(src, /Particulas\.estrellasOrbitales\(fx, Math\.max\(60, Math\.min\(W - 60, jefe\.x \|\| 400\)\)/);
    assert.match(src, /function dibujarFiestaJefe\(\)/);
    assert.match(src, /dibujarFiestaJefe\(\);/);
    assert.match(src, /const resultadoJefeVisible = \(\) => Boolean\(jefe && jefe\.victoria && victoriaT >= PANEL_JEFE_RETARDO\);/);
    // ya no se vuelve automáticamente a los 1,8 s ni se queda el cartel viejo de «Pulsa R para repetir»
    assert.equal(src.includes('Volviendo a los niveles...'), false);
    assert.equal(src.includes('Pulsa R para repetir.'), false);
    assert.equal(src.includes('PISO DE LOS JEFES COMPLETADO! Pulsa Enter'), false);
});

test('panel de jefe: título, datos con iconos, 1 intento/N intentos y una línea de siguiente paso', () => {
    assert.match(src, /function dibujarPanelResultadoJefe\(\)/);
    assert.match(src, /const titulo = `¡\$\{nombreDerrotado\(jefe\.tipo\)\}!`;/);
    assert.match(src, /const datos = \[\['corazon', `\$\{lives\}\/3`\], \['reloj', `\$\{tiempo\.toFixed\(1\)\} s`\]\];/);
    assert.match(src, /if \(tipo === 'corazon'\) dibujarCorazonHUD\(ix, yy \+ 0\.5, 7, true\);/);
    assert.match(src, /else dibujarIconoRelojJefe\(ix, yy, 8\.5\);/);
    assert.match(src, /let meta = intentos === 1 \? '1 intento' : `\$\{intentos\} intentos`;/);
    // siguiente paso según modo
    assert.match(src, /const NOMBRES_NIVEL = \{ 2: 'Colinas de la Pradera', 3: 'El Acantilado al Atardecer', 4: 'El Bosque Sombrío', 7: 'El Camino a la Fortaleza', 10: 'Cueva luminosa' \};/);
    assert.match(src, /if \(enPiso\) \{\s*\n\s*const sig = proximoDelPiso\(\);\s*\n\s*return sig \? `Siguiente: \$\{NOMBRES\[sig\] \|\| sig\}` : '¡Piso de los jefes completado!';/);
    assert.match(src, /if \(modoHistoria && nivelVolver > 0\) return `Siguiente: \$\{NOMBRES_NIVEL\[nivelVolver\] \|\| 'los niveles'\}`;/);
    assert.match(src, /return 'Jefe derrotado';/);
    assert.match(src, /dibujarPanelResultadoJefe\(\);/);
});

test('botones del panel de jefe: Siguiente/Inicio y Repetir con ratón; Enter y R como atajos', () => {
    assert.match(src, /dibujarBotonResultadoJefe\(rSig, haySiguienteJefe\(\) \? 'Siguiente ▶' : 'Inicio ▶', true, botonHoverJefe === 'siguiente'\);/);
    assert.match(src, /dibujarBotonResultadoJefe\(rRep, 'Repetir', false, botonHoverJefe === 'repetir'\);/);
    assert.match(src, /botonesResultadoJefe = \{ siguiente: rSig, repetir: rRep \};/);
    assert.match(src, /cv\.addEventListener\('click'/);
    assert.match(src, /if \(dentroDeRectJefe\(botonesResultadoJefe\.siguiente, pt\)\) accionSiguienteJefe\(\);/);
    assert.match(src, /else if \(dentroDeRectJefe\(botonesResultadoJefe\.repetir, pt\)\) repetirArena\(\);/);
    assert.match(src, /if \(jefe && jefe\.victoria\) accionSiguienteJefe\(\);/);
    assert.match(src, /if \(e\.code === 'KeyR'\) \{ repetirArena\(\); return; \}/);
});

test('acción Siguiente del jefe: historia vuelve al nivel, Piso encadena o vuelve al inicio, suelto va al inicio', () => {
    assert.match(src, /function accionSiguienteJefe\(\) \{[\s\S]{0,700}if \(enPiso\) \{[\s\S]{0,300}if \(sig\) \{ siguienteDelPiso\(\); return; \}[\s\S]{0,240}saliendo = true; location\.href = 'inicio\.html'; return;/);
    assert.match(src, /if \(modoHistoria && nivelVolver > 0\) \{ volverANiveles\(\); return; \}/);
    assert.match(src, /saliendo = true; location\.href = 'inicio\.html';\s*\n\s*\}/);
    assert.match(src, /if \(\(enPiso \|\| \(modoHistoria && nivelVolver > 0\)\) && victoriaT >= AUTO_AVANCE_JEFE\) \{\s*\n\s*accionSiguienteJefe\(\);/);
});
