'use strict';
// Pruebas del cierre de nivel: celebración primero, panel compacto, botones, récord válido y estrella grande.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, 'escena.js'), 'utf8');

test('celebración antes del panel: el título de entrada se oculta al ganar y el panel entra tras 0,85 s', () => {
    assert.match(src, /const PANEL_RESULTADO_RETARDO = 0\.85, PANEL_RESULTADO_ENTRADA = 0\.35, RECORD_MINIMO = 5\.0;/);
    assert.match(src, /if \(!ganado\) dibujarTituloNivel\(\);/);
    assert.match(src, /if \(!resultadoVisible\(\)\) \{ botonesResultado = \{ siguiente: null, repetir: null \}; return; \}/);
    assert.match(src, /const resultadoVisible = \(\) => ganado && ganadoT >= PANEL_RESULTADO_RETARDO;/);
    // la puerta del castillo se ilumina y el slime festeja mientras tanto
    assert.match(src, /const aperturaPortal = ganado \? Math\.max\(0, Math\.min\(1, ganadoT \/ 0\.75\)\) : 0;/);
    assert.match(src, /dibujarPuertaCastillo\(ctx, META\.x, META\.y \+ 13, ahora, aperturaPortal\)/);
    assert.match(src, /Portal iluminado al ganar el nivel/);
    // el resto de niveles (todos menos el castillo) usan el portal dorado genérico de meta
    assert.match(src, /function dibujarPortalMeta\(ahora\)/);
    assert.match(src, /if \(!nivel\.castillo\) dibujarPortalMeta\(ahora\);/);
    // caen estrellitas de colores al ganar
    assert.match(src, /Celebración en el mundo: caen estrellitas de colores/);
    // margen para leer y poder pulsar botones
    assert.match(src, /finTimer = usaBanderas \? 6\.5 : 6\.0;/);
});

test('panel compacto a la izquierda, semitransparente y con jerarquía: título, datos con icono y siguiente paso', () => {
    assert.match(src, /const x0 = 18, ancho = 332, pad = 16, inner = ancho - pad \* 2;/);
    assert.match(src, /bg\.addColorStop\(0, 'rgba\(20, 32, 58, 0\.88\)'\); bg\.addColorStop\(1, 'rgba\(12, 20, 38, 0\.86\)'\);/);
    assert.match(src, /const titulo = esUltimo \? '¡Juego completado!' : `¡Nivel \$\{nivelIdx \+ 1\} superado!`;/);
    // datos: estrella, corazón y reloj con iconos vectoriales
    assert.match(src, /if \(conEstrellas\) datos\.push\(\['estrella', `\$\{estrellasRecogidas\}\/\$\{total\}`\]\);/);
    assert.match(src, /datos\.push\(\['corazon', `\$\{lives\}\/3`\]\);/);
    assert.match(src, /datos\.push\(\['reloj', `\$\{tiempo\.toFixed\(1\)\} s`\]\);/);
    assert.match(src, /function dibujarIconoEstrella/);
    assert.match(src, /function dibujarIconoReloj/);
    // siguiente paso en una sola línea
    assert.match(src, /const siguiente = esUltimo \? 'Fin de la aventura' : \(nivel\.jefe \? `Te espera \$\{JEFES_NIVEL\[nivel\.jefe\]\}` : `Siguiente: \$\{NIVELES\[nivelIdx \+ 1\]\.nombre\}`\);/);
    // el texto viejo del nivel final ya no está
    assert.equal(src.includes('Próximamente: Capitán Cerbatana.'), false);
    assert.equal(src.includes('Enter: entrar a la sala de'), false);
});

test('gramática de intentos, récord de desarrollo descartado y estrella grande con momento propio', () => {
    // singular/plural correcto: «1 intento» / «N intentos»
    assert.match(src, /let meta = intentos === 1 \? '1 intento' : `\$\{intentos\} intentos`;/);
    // los récords imposibles (< 5 s) se ignoran al cargar y al guardar
    assert.match(src, /if \(Number\.isFinite\(v\) && v >= RECORD_MINIMO\) records\[k\] = v;/);
    assert.match(src, /nuevoRecord = tiempo >= RECORD_MINIMO && \(!rec \|\| tiempo < rec\);/);
    assert.match(src, /if \(Number\.isFinite\(records\[k\]\) && records\[k\] >= RECORD_MINIMO\) limpio\[k\] = records\[k\];/);
    // 20+ estrellas: gran estrella con brillo, rayos, rebote y etiqueta
    assert.match(src, /if \(!ganado \|\| !Array\.isArray\(nivel\.estrellas\) \|\| estrellasRecogidas < 20\) return;/);
    assert.match(src, /function dibujarEstrellaGrandeMomento/);
    assert.match(src, /¡ESTRELLA GRANDE!/);
    assert.match(src, /Desbloquea protagonistas/);
    assert.match(src, /dibujarEstrellaGrandeMomento\(\);/);
});

test('botones Siguiente y Repetir con ratón/táctil; Enter y R como atajos', () => {
    assert.match(src, /dibujarBotonResultado\(rSig, esUltimo \? 'Ver final ▶' : 'Siguiente ▶', true, botonHover === 'siguiente'\);/);
    assert.match(src, /dibujarBotonResultado\(rRep, 'Repetir', false, botonHover === 'repetir'\);/);
    assert.match(src, /botonesResultado = \{ siguiente: rSig, repetir: rRep \};/);
    assert.match(src, /if \(dentroDeRect\(botonesResultado\.siguiente, pt\)\) accionSiguienteResultado\(\);/);
    assert.match(src, /else if \(dentroDeRect\(botonesResultado\.repetir, pt\)\) reaparecer\(true\);/);
    assert.match(src, /canvas\.addEventListener\('mousemove'/);
    assert.match(src, /canvas\.addEventListener\('click'/);
    // Enter sigue llamando a la misma acción que el botón y R reinicia
    assert.match(src, /if \(!e\.repeat && ganado && !saliendo\) accionSiguienteResultado\(\);/);
    assert.match(src, /if \(e\.code === 'KeyR'\) reaparecer\(true\);/);
});
