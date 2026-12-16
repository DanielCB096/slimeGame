'use strict';
// Pruebas de la introducción cinematográfica de los jefes (distinta y más importante que el título de nivel).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, 'escenaJefe.js'), 'utf8');

test('intro de jefe: datos propios para los 5 jefes (nombre, epíteto, color y mundo)', () => {
    assert.match(src, /const INTRO_JEFE_DURACION = 2\.4;/);
    for (const [clave, nombre] of [['lancero', 'REY LANCERO'], ['lanzarrocas', 'MADRE LANZARROCAS'], ['saltarin', 'SALTARÍN MAYOR'], ['guardian', 'GUARDIÁN DEL ÁCIDO'], ['capitan', 'CAPITÁN CERBATANA']]) {
        assert.ok(src.includes(`${clave}: { nombre: '${nombre}'`), `intro de ${clave}`);
    }
    assert.match(src, /epiteto: 'El Rey de la Pradera'/);
    assert.match(src, /epiteto: 'La Madre de las Rocas'/);
    assert.match(src, /epiteto: 'El Saltarín que copia tus saltos'/);
    assert.match(src, /epiteto: 'El Guardián que todo lo derrite'/);
    assert.match(src, /epiteto: 'El amo de las Torres y el Tejado'/);
});

test('intro de jefe: congela la arena en los jefes normales; el Capitán conserva su intro con control', () => {
    assert.match(src, /let introJefeActiva = false, introJefeT = 0;/);
    assert.match(src, /if \(introJefeActiva\) \{\s*\n\s*if \(jefe\.victoria\) \{\s*\n\s*introJefeActiva = false;\s*\n\s*\} else \{\s*\n\s*introJefeT \+= C\.DT;\s*\n\s*if \(introJefeT >= INTRO_JEFE_DURACION\) \{\s*\n\s*introJefeActiva = false;\s*\n\s*\} else if \(jefe\.tipo !== 'capitan'\) \{\s*\n\s*return;/);
    // se reinicia al entrar y al siguiente jefe del Piso, pero no al reintentar tras morir o pulsar R
    assert.match(src, /introJefeT = 0; introJefeActiva = Boolean\(conIntro\) && tipo !== 'dummy';/);
    assert.match(src, /reiniciar\(tipo, false\); \/\/ al reintentar no se repite la intro del jefe/);
    assert.match(src, /const tipo = jefe\.tipo;\s*\n\s*reiniciar\(tipo, false\);\s*\n\s*intentos \+= 1;\s*\n\s*ponerMensaje\('El jefe te venció\. Arena reiniciada\.', 2\.6\);/);
    assert.match(src, /reiniciar\(tipo, false\); intentos \+= 1; ponerMensaje\('El ácido te alcanzó\. Arena reiniciada\.', 2\.6\);/);
});

test('intro de jefe: cartel cinematográfico con bandas, medallón, emblema, nombre enorme y epíteto', () => {
    assert.match(src, /function dibujarIntroJefe\(\)/);
    assert.match(src, /function dibujarEmblemaJefe\(tipo, cx, cy, tam, data\)/);
    assert.match(src, /const kicker = enPiso \? `PISO DE LOS JEFES · \$\{idx \+ 1\} \/ 5` : `JEFE \$\{idx \+ 1\} DE 5 · MUNDO \$\{data\.mundo \|\| 1\}`;/);
    assert.match(src, /banda = 30 \* easeOut\(clamp01\(t \/ 0\.3\)\)/);
    assert.match(src, /dibujarEmblemaJefe\(jefe\.tipo, ecx, ecy, 22 \* \(0\.75 \+ 0\.25 \* eE\), data\);/);
    assert.match(src, /ctx\.strokeText\(data\.nombre, 0, 0\);/);
    assert.match(src, /ctx\.fillText\(data\.epiteto, cx, pillY \+ 1\);/);
    // emblemas propios para cada jefe
    for (const clave of ["tipo === 'lancero'", "tipo === 'lanzarrocas'", "tipo === 'saltarin'", "tipo === 'guardian'"]) {
        assert.ok(src.includes(clave), 'emblema ' + clave);
    }
    assert.match(src, /dibujarIntroJefe\(\);/);
    // la intro no se dibuja en el jefe de prueba
    assert.match(src, /if \(!introJefeActiva \|\| jefe\.tipo === 'dummy'\) return;/);
    // estado expuesto para pruebas
    assert.match(src, /introJefeActiva, introJefeT: Math\.round\(introJefeT \* 100\) \/ 100,/);
});
