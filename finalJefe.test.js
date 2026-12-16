'use strict';
// Pruebas del final de los jefes: teatro de derrota (~2 s), corona del Rey, slime festejando y panel con botones.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, 'escenaJefe.js'), 'utf8');

test('jefes: secuencia de derrota de ~2 s con cámara lenta de 0,3 s y panel después', () => {
    assert.match(src, /const PANEL_JEFE_RETARDO = 2\.0, PANEL_JEFE_ENTRADA = 0\.35, AUTO_AVANCE_JEFE = 8\.0;/);
    assert.match(src, /let secuenciaActiva = false, victoriaT = 0, botonHoverJefe = null, coronaRey = null, camaraLenta = 0, remateVictoriaHecho = false;/);
    assert.match(src, /camaraLenta = 0\.3;\s*\n\s*flash = Math\.max\(flash, 0\.65\);\s*\n\s*shake = Math\.max\(shake, 7\);/);
    assert.match(src, /if \(camaraLenta > 0\) \{[\s\S]{0,260}camaraLenta = Math\.max\(0, camaraLenta - deltaReal\);\s*\n\s*delta = deltaReal \* 0\.22;/);
    assert.match(src, /const resultadoJefeVisible = \(\) => Boolean\(jefe && jefe\.victoria && secuenciaActiva && victoriaT >= PANEL_JEFE_RETARDO\);/);
    assert.match(src, /function iniciarSecuenciaVictoria\(\)/);
    assert.match(src, /dibujarPanelResultadoJefe\(\);/);
});

test('Rey Lancero: último estrellón arranca la secuencia, barra a 0/5 y sin mensaje «¡Estrellado!»', () => {
    // el golpe/derrota final arranca la secuencia antes de que la lógica marque victoria
    assert.match(src, /const finalRey = jefe\.tipo === 'lancero' && !jefe\.victoria && jefe\.golpes >= CFG_LANCERO\.VIDA && jefe\.estado === 'estrellado';/);
    assert.match(src, /const derrotaOtros = !jefe\.victoria && jefe\.estado === 'derrota' && \['lanzarrocas', 'saltarin', 'guardian', 'capitan'\]\.includes\(jefe\.tipo\);/);
    assert.match(src, /if \(!secuenciaActiva && \(finalRey \|\| derrotaOtros\)\) \{\s*\n\s*mensaje = ''; msgT = 0;\s*\n\s*iniciarSecuenciaVictoria\(\);/);
    // remate al confirmarse la victoria en todos los jefes
    assert.match(src, /function remateVictoriaJefe\(\)/);
    assert.match(src, /if \(!remateVictoriaHecho\) remateVictoriaJefe\(\);/);
    assert.match(src, /if \(jefe\.tipo === 'lanzarrocas'\) \{\s*\n\s*shake = Math\.max\(shake, 8\); flash = Math\.max\(flash, 0\.35\);/);
    // la barra se vacía entera al ganar (aunque se fuerce con menos golpes): nada de 4/5
    assert.match(src, /if \(jefe\.tipo === 'lancero'\) \{ jefe\.golpes = CFG_LANCERO\.VIDA; jefe\.vida = 0; \}/);
    assert.match(src, /function sincronizarHudJefeVictoria\(\)/);
    // el mensaje de pelea desaparece en el golpe final y durante la secuencia
    assert.match(src, /if \(e\.vida > 0\) ponerMensaje\(`¡Estrellado! Vida del rey: \$\{e\.vida\}\/5`, 1\.9\);/);
    assert.match(src, /if \(mensaje && msgT > 0 && !jefe\.victoria && !secuenciaActiva\) \{/);
    // el golpe final ya no puede dañar/resetear la escena
    assert.match(src, /if \(jefe && \(jefe\.victoria \|\| secuenciaActiva\)\) return;/);
    assert.match(src, /if \(invuln <= 0 && !secuenciaActiva && tocaAcido\(jefe, p\)\) \{/);
    assert.match(src, /if \(p\.y > H \+ 80 && !secuenciaActiva\) \{/);
});

test('Rey Lancero: se sienta sin corona, la corona cae, bota y rueda; la hoja sin corona existe', () => {
    const img = fs.readFileSync(path.join(__dirname, 'jefe_lancero_sin_corona.png'));
    assert.ok(img.length > 20000, 'hoja sin corona presente (' + img.length + ' bytes)');
    assert.equal(img.subarray(1, 4).toString('ascii'), 'PNG');
    assert.match(src, /reySinCoronaImg\.src = 'jefe_lancero_sin_corona\.png'/);
    assert.match(src, /const usarSinCorona = jefe\.estado === 'derrota' && reySinCoronaImg\.complete && reySinCoronaImg\.naturalWidth;/);
    assert.match(src, /function crearCoronaRey\(\)/);
    assert.match(src, /function actualizarCoronaRey\(dt\)/);
    assert.match(src, /if \(jefe\.tipo === 'lancero' && !coronaRey\) crearCoronaRey\(\);/);
    assert.match(src, /if \(jefe\.tipo === 'lancero'\) actualizarCoronaRey\(C\.DT\);/);
    assert.match(src, /function dibujarCoronaRey\(\)/);
    assert.match(src, /if \(jefe\.tipo !== 'lancero' \|\| !coronaRey \|\| jefe\.estado !== 'derrota'\) return;/);
    assert.match(src, /dibujarRey\(\);\s*\n\s*dibujarCoronaRey\(\);/);
    // física: desprende, cae con gravedad, rebota y rueda por el suelo
    assert.match(src, /c\.cayendo = true;\s*\n\s*c\.vx = -c\.dir \* 86; c\.vy = -42; c\.vr = -c\.dir \* 6\.5;/);
    assert.match(src, /c\.vy \+= 640 \* dt;/);
    assert.match(src, /if \(c\.enSuelo\) \{\s*\n\s*c\.x \+= c\.vx \* dt;/);
    assert.match(src, /c\.rot \+= c\.vx \* dt \/ 9;/);
});

test('el slime festeja en el centro con salto y estrellitas; confeti solo de estrellas', () => {
    assert.match(src, /function centroFestejoJefe\(\)/);
    assert.match(src, /function datosFestejoJugador\(\)/);
    assert.match(src, /const salto = Math\.abs\(Math\.sin\(fase \* 6\.2\)\) \* 24;/);
    assert.match(src, /const fest = secuenciaActiva \? datosFestejoJugador\(\) : null;/);
    assert.match(src, /if \(fest\) f = frameFestejo;/);
    assert.match(src, /function dibujarEstrellitasFestejo\(\)/);
    assert.match(src, /dibujarJugador\(\);\s*\n\s*dibujarEstrellitasFestejo\(\);/);
    // confeti: 30 estrellas de 5 puntas, sin papelitos rectangulares
    assert.match(src, /function trazarEstrellaJefe\(c, cx, cy, r, rot = 0\)/);
    assert.match(src, /const colores = \['#ffe066', '#ffd23f', '#ffb347', '#bfe6ff', '#f7a8ff', '#fff2b0', '#a8e65c'\];/);
    assert.match(src, /for \(let i = 0; i < 30; i\+\+\)/);
    assert.match(src, /trazarEstrellaJefe\(ctx, 0, 0, size \* 1\.35, 0\);/);
    assert.equal(src.includes('ctx.fillRect(-size, -size * 0.55, size * 2, size * 1.1);'), false);
    // estrellas orbitando al jefe y al slime al arrancar la secuencia
    assert.match(src, /Particulas\.estrellasOrbitales\(fx, bx, by, \{ n: 5, rx: 62, ry: 18, dur: 2\.2 \}\);/);
    assert.match(src, /Particulas\.estrellasOrbitales\(fx, cf\.x, cf\.y - 26, \{ n: 4, rx: 36, ry: 12, dur: 2\.2 \}\);/);
});

test('panel de jefe: título, datos con iconos, 1 intento/N intentos, siguiente paso y botones', () => {
    assert.match(src, /function dibujarPanelResultadoJefe\(\)/);
    assert.match(src, /const titulo = `¡\$\{nombreDerrotado\(jefe\.tipo\)\}!`;/);
    assert.match(src, /const datos = \[\['corazon', `\$\{lives\}\/3`\], \['reloj', `\$\{tiempo\.toFixed\(1\)\} s`\]\];/);
    assert.match(src, /if \(tipo === 'corazon'\) dibujarCorazonHUD\(ix, yy \+ 0\.5, 7, true\);/);
    assert.match(src, /else dibujarIconoRelojJefe\(ix, yy, 8\.5\);/);
    assert.match(src, /let meta = intentos === 1 \? '1 intento' : `\$\{intentos\} intentos`;/);
    assert.match(src, /const NOMBRES_NIVEL = \{ 2: 'Colinas de la Pradera', 3: 'El Acantilado al Atardecer', 4: 'El Bosque Sombrío', 7: 'El Camino a la Fortaleza', 10: 'Cueva luminosa' \};/);
    assert.match(src, /if \(enPiso\) \{\s*\n\s*const sig = proximoDelPiso\(\);\s*\n\s*return sig \? `Siguiente: \$\{NOMBRES\[sig\] \|\| sig\}` : '¡Piso de los jefes completado!';/);
    assert.match(src, /if \(modoHistoria && nivelVolver > 0\) return `Siguiente: \$\{NOMBRES_NIVEL\[nivelVolver\] \|\| 'los niveles'\}`;/);
    assert.match(src, /const etiquetaSig = esCapitanFinal\(\) \? 'Ver final ▶' : \(haySiguienteJefe\(\) \? 'Siguiente ▶' : 'Inicio ▶'\);/);
    assert.match(src, /dibujarBotonResultadoJefe\(rSig, etiquetaSig, true, botonHoverJefe === 'siguiente'\);/);
    assert.match(src, /dibujarBotonResultadoJefe\(rRep, 'Repetir', false, botonHoverJefe === 'repetir'\);/);
    assert.match(src, /botonesResultadoJefe = \{ siguiente: rSig, repetir: rRep \};/);
    assert.match(src, /cv\.addEventListener\('click'/);
    assert.match(src, /if \(dentroDeRectJefe\(botonesResultadoJefe\.siguiente, pt\)\) accionSiguienteJefe\(\);/);
    assert.match(src, /else if \(dentroDeRectJefe\(botonesResultadoJefe\.repetir, pt\)\) repetirArena\(\);/);
    assert.match(src, /if \(jefe && jefe\.victoria\) accionSiguienteJefe\(\);/);
    assert.match(src, /if \(e\.code === 'KeyR'\) \{ repetirArena\(\); return; \}/);
    assert.match(src, /if \(jefe\.victoria && \(enPiso \|\| esCapitanFinal\(\) \|\| \(modoHistoria && nivelVolver > 0\)\) && victoriaT >= AUTO_AVANCE_JEFE\) \{/);
});
