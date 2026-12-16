'use strict';
// T1-08: comprueba que los sonidos rey* del Rey Lancero existen, están expuestos en el API
// y programan nodos en el motor de audio (con un AudioContext falso, sin Web Audio real).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const REYES = ['reyAviso', 'reyCarga', 'reyPaso', 'reyFinta', 'reyEstrella', 'reyAturdido', 'reyEnojo', 'reyDerrota'];
const MADRE = ['madreApunta', 'madreLanza', 'rocaCae', 'rocaRueda', 'pilarGolpe', 'pilarCae', 'madreEnojo', 'puenteCae'];
const PUENTE = ['tablaCruje', 'tablaCae'];
const MAYOR = ['mayorSalta', 'mayorCae', 'mayorAterriza', 'mayorBonk', 'mayorPinchado', 'mayorAturdido', 'mayorDerrota'];
const BOSQUE = ['hongoAviso', 'hongoEsporas', 'slimeDuerme', 'slimeDespierta', 'lianaAgarra', 'lianaSuelta', 'cuerdaRompe', 'brisaRescate'];
const MAREA = ['mareaSube', 'mareaBaja', 'plataformaAviso', 'plataformaHunde', 'plataformaReaparece', 'brisaPlaneo'];
const LAGO_GUARDIAN = ['valvulaAviso', 'valvulaPrensa', 'lagoBaja', 'rupertoRescate', 'guardianAmbiente', 'acidoSube', 'guardianDebil', 'guardianDerrota'];
const FORTALEZA = ['redAtrapa', 'redSuelta', 'tulaRebote', 'tulaRescate'];
const BARRILES = ['barrilAviso', 'barrilLanza', 'barrilRompe'];
const VIENTO = ['vientoAviso', 'vientoRacha'];
const CAPITAN = ['capitanRafaga', 'capitanDoble', 'capitanEscalon', 'dardoEscalonAviso', 'dardoEscalonRoto', 'capitanSinAire', 'capitanRecupera', 'capitanPalanca', 'capitanJaula', 'capitanDerrota'];

function crearCtxFalso() {
    const stats = { osc: 0, ruido: 0, gains: 0 };
    const param = () => {
        const p = { value: 0, llamadas: 0 };
        for (const m of ['setValueAtTime', 'exponentialRampToValueAtTime', 'linearRampToValueAtTime', 'setTargetAtTime']) p[m] = () => { p.llamadas++; };
        return p;
    };
    const nodo = () => ({ connect() {}, disconnect() {} });
    const ctx = {
        sampleRate: 4000, currentTime: 1.0, state: 'running', destination: {}, stats,
        resume() { return Promise.resolve(); },
        createGain() { stats.gains++; const n = nodo(); n.gain = param(); return n; },
        createOscillator() { stats.osc++; const n = nodo(); n.frequency = param(); n.type = 'sine'; n.start = () => {}; n.stop = () => {}; return n; },
        createBiquadFilter() { const n = nodo(); n.frequency = param(); n.Q = { value: 1 }; n.type = 'lowpass'; return n; },
        createBufferSource() { stats.ruido++; const n = nodo(); n.buffer = null; n.loop = false; n.start = () => {}; n.stop = () => {}; return n; },
        createBuffer(canales, largo) { return { getChannelData() { return new Float32Array(Math.min(largo, 1024)); } }; },
        createDynamicsCompressor() {
            const n = nodo();
            for (const k of ['threshold', 'knee', 'ratio', 'attack', 'release']) n[k] = param();
            return n;
        }
    };
    return ctx;
}

function cargarSonido() {
    const ctx = crearCtxFalso();
    const win = { AudioContext: function () { return ctx; } };
    const sandbox = {
        window: win,
        localStorage: { getItem: () => null, setItem: () => {} },
        addEventListener: () => {},
        document: { addEventListener: () => {}, hidden: false },
        setInterval: () => 0, clearInterval: () => {},
        Math, Boolean, Promise, Float32Array
    };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'sonido.js'), 'utf8'), sandbox, { filename: 'sonido.js' });
    return { Sonido: win.Sonido, ctx };
}

test('T1-08: el API expone los 8 sonidos rey* y no falla si el audio aún no arrancó', () => {
    const { Sonido } = cargarSonido();
    assert.ok(Sonido, 'window.Sonido definido');
    assert.equal(Sonido.activo(), false);
    for (const n of REYES) {
        assert.equal(typeof Sonido[n], 'function', 'falta ' + n);
        assert.doesNotThrow(() => Sonido[n]());
        assert.doesNotThrow(() => Sonido[n](true));
    }
});

test('T1-08: con el motor activo cada rey* programa osciladores/ruido en la mezcla maestra', () => {
    const { Sonido, ctx } = cargarSonido();
    Sonido.iniciar(ctx);
    assert.equal(Sonido.activo(), true);
    for (const n of REYES) {
        const o0 = ctx.stats.osc, r0 = ctx.stats.ruido;
        Sonido[n](n === 'reyPaso' ? true : undefined);
        const osc = ctx.stats.osc - o0, ruido = ctx.stats.ruido - r0;
        assert.ok(osc + ruido >= 3, n + ' debe programar varios nodos (osc=' + osc + ', ruido=' + ruido + ')');
        assert.ok(ruido >= 1, n + ' incluye al menos una capa de ruido');
    }
    // reyPaso alterna el tono: dos llamadas seguidas son válidas y crean nodos
    const antes = ctx.stats.osc;
    Sonido.reyPaso(false);
    Sonido.reyPaso(true);
    assert.ok(ctx.stats.osc - antes >= 6);
});

test('T1-08: reyDerrota es un jingle largo (golpe + redoble + notas de victoria)', () => {
    const { Sonido, ctx } = cargarSonido();
    Sonido.iniciar(ctx);
    const o0 = ctx.stats.osc;
    Sonido.reyDerrota();
    assert.ok(ctx.stats.osc - o0 >= 20, 'redoble y acorde final programan muchas notas: ' + (ctx.stats.osc - o0));
});

test('Jefe 2: el API expone los sonidos de la Madre Lanzarrocas y del puente frágil', () => {
    const { Sonido, ctx } = cargarSonido();
    for (const n of [...MADRE, ...PUENTE]) {
        assert.equal(typeof Sonido[n], 'function', 'falta ' + n);
        assert.doesNotThrow(() => Sonido[n]());
    }
    Sonido.iniciar(ctx);
    for (const n of [...MADRE, ...PUENTE]) {
        const o0 = ctx.stats.osc, r0 = ctx.stats.ruido;
        Sonido[n]();
        assert.ok((ctx.stats.osc - o0) + (ctx.stats.ruido - r0) >= 2, n + ' debe programar nodos');
    }
    // puenteCae es un estruendo + jingle largo
    const o0 = ctx.stats.osc;
    Sonido.puenteCae();
    assert.ok(ctx.stats.osc - o0 >= 10, 'puenteCae incluye notas de victoria');
});

test('Jefe 3: el API expone los sonidos del Saltarín Mayor y mayorSalta sube de tono con n', () => {
    const { Sonido, ctx } = cargarSonido();
    for (const n of MAYOR) {
        assert.equal(typeof Sonido[n], 'function', 'falta ' + n);
        assert.doesNotThrow(() => Sonido[n]());
    }
    for (let k = 1; k <= 5; k++) assert.doesNotThrow(() => Sonido.mayorSalta(k));
    Sonido.iniciar(ctx);
    for (const n of MAYOR) {
        const o0 = ctx.stats.osc, r0 = ctx.stats.ruido;
        Sonido[n](n === 'mayorSalta' ? 3 : undefined);
        assert.ok((ctx.stats.osc - o0) + (ctx.stats.ruido - r0) >= 2, n + ' debe programar nodos');
    }
    const frec = (k) => {
        let f = null;
        const orig = ctx.createOscillator;
        ctx.createOscillator = function () {
            const n = orig.call(this);
            const origSet = n.frequency.setValueAtTime;
            if (!f) n.frequency.setValueAtTime = (v) => { if (f === null) f = v; return origSet.call(n.frequency, v); };
            return n;
        };
        Sonido.mayorSalta(k);
        ctx.createOscillator = orig;
        return f;
    };
    const f1 = frec(1), f5 = frec(5);
    assert.ok(f5 > f1, 'n=5 suena más agudo que n=1 (' + f1 + ' -> ' + f5 + ')');
    // mayorDerrota es un jingle largo
    const o0 = ctx.stats.osc;
    Sonido.mayorDerrota();
    assert.ok(ctx.stats.osc - o0 >= 14, 'mayorDerrota incluye notas de victoria: ' + (ctx.stats.osc - o0));
});

test('Mundo 2: el API expone los sonidos del Bosque Sombrío (hongos, lianas y Brisa)', () => {
    const { Sonido, ctx } = cargarSonido();
    for (const n of BOSQUE) {
        assert.equal(typeof Sonido[n], 'function', 'falta ' + n);
        assert.doesNotThrow(() => Sonido[n]());
    }
    Sonido.iniciar(ctx);
    for (const n of BOSQUE) {
        const o0 = ctx.stats.osc, r0 = ctx.stats.ruido;
        Sonido[n]();
        assert.ok((ctx.stats.osc - o0) + (ctx.stats.ruido - r0) >= 2, n + ' debe programar nodos');
    }
    const o0 = ctx.stats.osc;
    Sonido.brisaRescate();
    assert.ok(ctx.stats.osc - o0 >= 14, 'brisaRescate incluye chirridos y notas de victoria: ' + (ctx.stats.osc - o0));
});

test('Mundo 2: el API expone los sonidos de La Cueva de la Marea Ácida (marea, plataformas y planeo)', () => {
    const { Sonido, ctx } = cargarSonido();
    for (const n of MAREA) {
        assert.equal(typeof Sonido[n], 'function', 'falta ' + n);
        assert.doesNotThrow(() => Sonido[n]());
    }
    Sonido.iniciar(ctx);
    for (const n of MAREA) {
        const o0 = ctx.stats.osc, r0 = ctx.stats.ruido;
        Sonido[n]();
        assert.ok((ctx.stats.osc - o0) + (ctx.stats.ruido - r0) >= 2, n + ' debe programar nodos');
    }
});

test('Mundo 2: el API expone los sonidos del Lago de Ácido y del Guardián del Ácido (Jefe 4)', () => {
    const { Sonido, ctx } = cargarSonido();
    for (const n of LAGO_GUARDIAN) {
        assert.equal(typeof Sonido[n], 'function', 'falta ' + n);
        assert.doesNotThrow(() => Sonido[n]());
        assert.doesNotThrow(() => Sonido[n](2));
    }
    Sonido.iniciar(ctx);
    for (const n of LAGO_GUARDIAN) {
        const o0 = ctx.stats.osc, r0 = ctx.stats.ruido;
        Sonido[n](2);
        assert.ok((ctx.stats.osc - o0) + (ctx.stats.ruido - r0) >= 2, n + ' debe programar nodos');
    }
    const o0 = ctx.stats.osc;
    Sonido.guardianDerrota();
    assert.ok(ctx.stats.osc - o0 >= 14, 'guardianDerrota incluye notas de victoria: ' + (ctx.stats.osc - o0));
});

test('Mundo 3: el API expone los sonidos de El Camino a la Fortaleza (redes y rescate de Tula)', () => {
    const { Sonido, ctx } = cargarSonido();
    for (const n of FORTALEZA) {
        assert.equal(typeof Sonido[n], 'function', 'falta ' + n);
        assert.doesNotThrow(() => Sonido[n]());
    }
    Sonido.iniciar(ctx);
    for (const n of FORTALEZA) {
        const o0 = ctx.stats.osc, r0 = ctx.stats.ruido;
        Sonido[n]();
        assert.ok((ctx.stats.osc - o0) + (ctx.stats.ruido - r0) >= 2, n + ' debe programar nodos');
    }
    const o0 = ctx.stats.osc;
    Sonido.tulaRescate();
    assert.ok(ctx.stats.osc - o0 >= 14, 'tulaRescate incluye notas de victoria: ' + (ctx.stats.osc - o0));
});

test('Mundo 3 · Nivel 2: el API expone los sonidos de los vigías y los barriles', () => {
    const { Sonido, ctx } = cargarSonido();
    for (const n of BARRILES) {
        assert.equal(typeof Sonido[n], 'function', 'falta ' + n);
        assert.doesNotThrow(() => Sonido[n]());
    }
    Sonido.iniciar(ctx);
    for (const n of BARRILES) {
        const o0 = ctx.stats.osc, r0 = ctx.stats.ruido;
        Sonido[n]();
        assert.ok((ctx.stats.osc - o0) + (ctx.stats.ruido - r0) >= 2, n + ' debe programar nodos');
    }
});

test('Mundo 3 · Nivel 3: el API expone los sonidos del viento de Las Torres y el Tejado', () => {
    const { Sonido, ctx } = cargarSonido();
    for (const n of VIENTO) {
        assert.equal(typeof Sonido[n], 'function', 'falta ' + n);
        assert.doesNotThrow(() => Sonido[n]());
    }
    Sonido.iniciar(ctx);
    for (const n of VIENTO) {
        const o0 = ctx.stats.osc, r0 = ctx.stats.ruido;
        Sonido[n]();
        assert.ok((ctx.stats.osc - o0) + (ctx.stats.ruido - r0) >= 2, n + ' debe programar nodos');
    }
});

test('Jefe 5: el API expone los sonidos del Capitán Cerbatana y de los dardos escalón', () => {
    const { Sonido, ctx } = cargarSonido();
    for (const n of CAPITAN) {
        assert.equal(typeof Sonido[n], 'function', 'falta ' + n);
        assert.doesNotThrow(() => Sonido[n]());
    }
    Sonido.iniciar(ctx);
    for (const n of CAPITAN) {
        const o0 = ctx.stats.osc, r0 = ctx.stats.ruido;
        Sonido[n]();
        assert.ok((ctx.stats.osc - o0) + (ctx.stats.ruido - r0) >= 2, n + ' debe programar nodos');
    }
    const o0 = ctx.stats.osc;
    Sonido.capitanDerrota();
    assert.ok(ctx.stats.osc - o0 >= 12, 'capitanDerrota incluye jingle de victoria: ' + (ctx.stats.osc - o0));
});

test('T1-08: alternarSilencio sigue funcionando con el motor nuevo', () => {
    const { Sonido, ctx } = cargarSonido();
    Sonido.iniciar(ctx);
    const mudo = Sonido.alternarSilencio();
    assert.equal(typeof mudo, 'boolean');
    assert.equal(Sonido.silenciado(), mudo);
    Sonido.alternarSilencio();
});
