// Sonidos de Slime Game: síntesis procedural con Web Audio API (sin archivos).
// Cada personaje tiene su propia voz; el nivel mezcla viento exterior y cueva.
(() => {
    'use strict';
    let motor = null;
    let silenciado = false;
    try { silenciado = localStorage.getItem('slime-sonido-mudo') === '1'; } catch (e) { /* sin localStorage */ }
    const AC = window.AudioContext || window.webkitAudioContext;

    function crearMotor(ctx) {
        const master = ctx.createGain();
        master.gain.value = silenciado ? 0 : 0.85;
        // compresor para que varios golpes simultáneos no saturen
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -6; comp.knee.value = 8; comp.ratio.value = 8;
        comp.attack.value = 0.003; comp.release.value = 0.18;
        master.connect(comp); comp.connect(ctx.destination);
        const sfx = ctx.createGain(); sfx.gain.value = 3.4; sfx.connect(master);
        const amb = ctx.createGain(); amb.gain.value = 1.6; amb.connect(master);

        const noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const datos = noiseBuf.getChannelData(0);
        for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;

        // --- primitivas de síntesis ---
        const ahora = () => ctx.currentTime;

        function osc({ f0, f1 = f0, dur = 0.15, tipo = 'sine', vol = 0.15, cuando = 0, ataque = 0.005, curva = 'exp', dest = sfx }) {
            const t = ahora() + Math.max(0, cuando);
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = tipo;
            o.frequency.setValueAtTime(Math.max(1, f0), t);
            if (f1 !== f0) {
                if (curva === 'lin') o.frequency.linearRampToValueAtTime(Math.max(1, f1), t + dur);
                else o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
            }
            g.gain.setValueAtTime(0.0001, t);
            g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(ataque, dur * 0.8));
            g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            o.connect(g); g.connect(dest);
            o.start(t); o.stop(t + dur + 0.04);
        }

        function ruido({ dur = 0.1, vol = 0.12, tipo = 'lowpass', f0 = 1000, f1 = f0, q = 1, cuando = 0, ataque = 0.004, curva = 'exp', dest = sfx }) {
            const t = ahora() + Math.max(0, cuando);
            const src = ctx.createBufferSource();
            src.buffer = noiseBuf; src.loop = true;
            const fl = ctx.createBiquadFilter();
            fl.type = tipo; fl.Q.value = q;
            fl.frequency.setValueAtTime(Math.max(10, f0), t);
            if (f1 !== f0) {
                if (curva === 'lin') fl.frequency.linearRampToValueAtTime(Math.max(10, f1), t + dur);
                else fl.frequency.exponentialRampToValueAtTime(Math.max(10, f1), t + dur);
            }
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, t);
            g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(ataque, dur * 0.8));
            g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            src.connect(fl); fl.connect(g); g.connect(dest);
            src.start(t, Math.random() * 0.9); src.stop(t + dur + 0.05);
        }

        // --- Slime protagonista: pasos suaves y elásticos ---
        function slimePaso(corriendo, alt) {
            const p = alt ? 1.09 : 1;
            if (corriendo) {
                ruido({ dur: 0.055, vol: 0.09, tipo: 'bandpass', f0: 560 * p, f1: 280 * p, q: 1.2 });
                osc({ f0: 220 * p, f1: 155 * p, dur: 0.07, tipo: 'sine', vol: 0.10, ataque: 0.004 });
            } else {
                ruido({ dur: 0.075, vol: 0.06, tipo: 'bandpass', f0: 400 * p, f1: 210 * p, q: 1.1 });
                osc({ f0: 165 * p, f1: 118 * p, dur: 0.085, tipo: 'sine', vol: 0.075, ataque: 0.005 });
            }
        }

        function slimeSalto() {
            osc({ f0: 260, f1: 540, dur: 0.13, tipo: 'sine', vol: 0.20, ataque: 0.006 });
            osc({ f0: 390, f1: 780, dur: 0.10, tipo: 'triangle', vol: 0.055, cuando: 0.01, ataque: 0.006 });
            ruido({ dur: 0.06, vol: 0.045, tipo: 'highpass', f0: 1500, f1: 900 });
        }

        function slimeSaltoPared() {
            ruido({ dur: 0.07, vol: 0.07, tipo: 'bandpass', f0: 900, f1: 1600, q: 1.4 });
            osc({ f0: 200, f1: 470, dur: 0.14, tipo: 'triangle', vol: 0.18, ataque: 0.005 });
            osc({ f0: 320, f1: 690, dur: 0.10, tipo: 'sine', vol: 0.06, cuando: 0.015 });
        }

        function slimeAterriza(fuerza) {
            const f = Math.max(0, Math.min(1, fuerza));
            osc({ f0: 130 + 30 * (1 - f), f1: 52, dur: 0.12 + 0.06 * f, tipo: 'sine', vol: 0.15 + 0.18 * f, ataque: 0.004 });
            osc({ f0: 240, f1: 165, dur: 0.07, tipo: 'triangle', vol: 0.05 + 0.06 * f, ataque: 0.003 });
            ruido({ dur: 0.07 + 0.05 * f, vol: 0.06 + 0.09 * f, tipo: 'lowpass', f0: 420 + 320 * f, f1: 140, q: 0.8 });
        }

        function slimeDash() {
            ruido({ dur: 0.22, vol: 0.18, tipo: 'bandpass', f0: 520, f1: 2500, q: 1.6, ataque: 0.012 });
            ruido({ dur: 0.15, vol: 0.07, tipo: 'highpass', f0: 1300, f1: 3200, cuando: 0.02 });
            osc({ f0: 500, f1: 1100, dur: 0.14, tipo: 'triangle', vol: 0.09, ataque: 0.008 });
        }

        function slimeDano() {
            osc({ f0: 310, f1: 88, dur: 0.28, tipo: 'sawtooth', vol: 0.16, ataque: 0.004 });
            osc({ f0: 430, f1: 140, dur: 0.20, tipo: 'square', vol: 0.06, ataque: 0.004 });
            ruido({ dur: 0.16, vol: 0.14, tipo: 'lowpass', f0: 1800, f1: 300, q: 0.7 });
            ruido({ dur: 0.05, vol: 0.09, tipo: 'highpass', f0: 2400, cuando: 0.005 });
        }

        function slimeMuerte() {
            for (let i = 0; i < 3; i++) {
                osc({ f0: 420 - i * 90, f1: 180 - i * 35, dur: 0.18, tipo: 'sine', vol: 0.17 - i * 0.03, cuando: i * 0.11, ataque: 0.01 });
            }
            osc({ f0: 280, f1: 58, dur: 0.5, tipo: 'triangle', vol: 0.09, cuando: 0.25, ataque: 0.02 });
            ruido({ dur: 0.3, vol: 0.08, tipo: 'lowpass', f0: 900, f1: 200, cuando: 0.2 });
        }

        function slimeReaparece() {
            ruido({ dur: 0.22, vol: 0.07, tipo: 'bandpass', f0: 300, f1: 1500, q: 1.2, cuando: 0.42 });
            osc({ f0: 220, f1: 650, dur: 0.24, tipo: 'sine', vol: 0.13, cuando: 0.44, ataque: 0.02 });
            osc({ f0: 440, f1: 880, dur: 0.12, tipo: 'triangle', vol: 0.05, cuando: 0.50, ataque: 0.01 });
        }

        function reiniciar() {
            osc({ f0: 540, f1: 270, dur: 0.15, tipo: 'triangle', vol: 0.12, ataque: 0.006 });
            osc({ f0: 270, f1: 540, dur: 0.16, tipo: 'triangle', vol: 0.09, cuando: 0.10, ataque: 0.006 });
        }

        function nivelNuevo() {
            osc({ f0: 440, f1: 440, dur: 0.16, tipo: 'triangle', vol: 0.09, ataque: 0.01 });
            osc({ f0: 660, f1: 660, dur: 0.20, tipo: 'triangle', vol: 0.09, cuando: 0.12, ataque: 0.01 });
            ruido({ dur: 0.32, vol: 0.03, tipo: 'bandpass', f0: 400, f1: 1500, q: 1.2, ataque: 0.1 });
        }

        // --- Lancero: armadura, aviso metálico, embestida y cansancio ---
        function lanceroPaso(alt) {
            const p = alt ? 1.12 : 1;
            osc({ f0: 760 * p, f1: 520 * p, dur: 0.045, tipo: 'square', vol: 0.028, ataque: 0.002 });
            ruido({ dur: 0.03, vol: 0.03, tipo: 'highpass', f0: 2600, q: 1 });
        }

        function lanceroAviso() {
            osc({ f0: 1320, f1: 1760, dur: 0.22, tipo: 'triangle', vol: 0.14, ataque: 0.005 });
            osc({ f0: 1980, f1: 1980, dur: 0.18, tipo: 'sine', vol: 0.06, cuando: 0.03, ataque: 0.006 });
            ruido({ dur: 0.2, vol: 0.09, tipo: 'bandpass', f0: 2400, f1: 4200, q: 3, ataque: 0.01 });
        }

        function lanceroCarga() {
            osc({ f0: 165, f1: 90, dur: 0.3, tipo: 'sawtooth', vol: 0.14, ataque: 0.006 });
            osc({ f0: 330, f1: 180, dur: 0.22, tipo: 'square', vol: 0.045, ataque: 0.005 });
            ruido({ dur: 0.28, vol: 0.17, tipo: 'bandpass', f0: 950, f1: 350, q: 1.2, ataque: 0.005 });
            ruido({ dur: 0.09, vol: 0.08, tipo: 'highpass', f0: 2500 });
        }

        function lanceroChoque(pared) {
            if (pared) {
                osc({ f0: 520, f1: 500, dur: 0.22, tipo: 'square', vol: 0.09, ataque: 0.002 });
                osc({ f0: 780, f1: 760, dur: 0.2, tipo: 'triangle', vol: 0.075, cuando: 0.005, ataque: 0.002 });
                ruido({ dur: 0.16, vol: 0.12, tipo: 'bandpass', f0: 1800, f1: 900, q: 2 });
            } else {
                ruido({ dur: 0.14, vol: 0.09, tipo: 'lowpass', f0: 900, f1: 300, q: 0.8 });
                osc({ f0: 180, f1: 100, dur: 0.1, tipo: 'sine', vol: 0.08 });
            }
        }

        function lanceroCansado() {
            ruido({ dur: 0.38, vol: 0.085, tipo: 'bandpass', f0: 700, f1: 300, q: 1, ataque: 0.05 });
            osc({ f0: 220, f1: 148, dur: 0.32, tipo: 'triangle', vol: 0.045, cuando: 0.02, ataque: 0.05 });
        }

        function lanceroDerrota() {
            osc({ f0: 900, f1: 600, dur: 0.12, tipo: 'triangle', vol: 0.11, ataque: 0.002 });
            osc({ f0: 500, f1: 180, dur: 0.16, tipo: 'square', vol: 0.07, cuando: 0.02, ataque: 0.004 });
            ruido({ dur: 0.12, vol: 0.11, tipo: 'bandpass', f0: 1800, f1: 600, q: 1.5 });
        }

        // --- Jefe 1: Rey Lancero (T1-08) — convención rey* con la misma mezcla maestra ---
        // reyAviso: corneta grave corta + tintineo de corona
        function reyAviso() {
            osc({ f0: 146.8, f1: 164.8, dur: 0.34, tipo: 'sawtooth', vol: 0.10, ataque: 0.03, curva: 'lin' });
            osc({ f0: 220, f1: 247, dur: 0.30, tipo: 'square', vol: 0.032, ataque: 0.03, curva: 'lin' });
            osc({ f0: 73.4, f1: 61.7, dur: 0.36, tipo: 'triangle', vol: 0.10, ataque: 0.025 });
            ruido({ dur: 0.28, vol: 0.04, tipo: 'bandpass', f0: 480, f1: 720, q: 1.4, ataque: 0.04 });
            const tint = [[2093, 0.05, 0.032], [2637, 0.12, 0.028], [3136, 0.19, 0.022]];
            for (const [f, c, v] of tint) {
                osc({ f0: f, f1: f * 0.995, dur: 0.09, tipo: 'triangle', vol: v, cuando: c, ataque: 0.003 });
                osc({ f0: f * 1.5, f1: f * 1.5, dur: 0.05, tipo: 'sine', vol: v * 0.5, cuando: c + 0.005, ataque: 0.003 });
            }
        }

        // reyCarga: pisada fuerte + ráfaga grave al arrancar la embestida
        function reyCarga() {
            osc({ f0: 125, f1: 44, dur: 0.24, tipo: 'sine', vol: 0.28, ataque: 0.002 });
            osc({ f0: 210, f1: 86, dur: 0.09, tipo: 'triangle', vol: 0.09, ataque: 0.002 });
            ruido({ dur: 0.14, vol: 0.14, tipo: 'lowpass', f0: 700, f1: 150, q: 0.8 });
            osc({ f0: 84, f1: 150, dur: 0.42, tipo: 'sawtooth', vol: 0.07, cuando: 0.03, ataque: 0.05, curva: 'lin' });
            ruido({ dur: 0.46, vol: 0.16, tipo: 'bandpass', f0: 260, f1: 1050, q: 0.9, cuando: 0.03, ataque: 0.05 });
            ruido({ dur: 0.35, vol: 0.055, tipo: 'highpass', f0: 900, f1: 2200, cuando: 0.08, ataque: 0.04 });
        }

        // reyPaso: pisada pesada de la carga; alt alterna el tono
        function reyPaso(alt) {
            const p = alt ? 1.09 : 1;
            osc({ f0: 112 * p, f1: 48 * p, dur: 0.16, tipo: 'sine', vol: 0.20, ataque: 0.002 });
            osc({ f0: 190 * p, f1: 80 * p, dur: 0.06, tipo: 'triangle', vol: 0.07, ataque: 0.002 });
            ruido({ dur: 0.10, vol: 0.11, tipo: 'lowpass', f0: 560 * p, f1: 140, q: 0.8 });
            osc({ f0: 640 * p, f1: 500 * p, dur: 0.035, tipo: 'triangle', vol: 0.022, cuando: 0.01, ataque: 0.002 });
        }

        // reyFinta: resoplido burlón ascendente ("je")
        function reyFinta() {
            ruido({ dur: 0.30, vol: 0.12, tipo: 'bandpass', f0: 380, f1: 1280, q: 2.0, ataque: 0.03 });
            osc({ f0: 240, f1: 520, dur: 0.32, tipo: 'triangle', vol: 0.085, ataque: 0.03, curva: 'lin' });
            osc({ f0: 480, f1: 760, dur: 0.13, tipo: 'square', vol: 0.028, cuando: 0.24, ataque: 0.012, curva: 'lin' });
            osc({ f0: 160, f1: 110, dur: 0.16, tipo: 'sine', vol: 0.065, cuando: 0.02, ataque: 0.02 });
        }

        // reyEstrella: choque metálico contra los pinchos + cascabeleo de estrellas
        function reyEstrella() {
            osc({ f0: 392, f1: 372, dur: 0.36, tipo: 'square', vol: 0.085, ataque: 0.002 });
            osc({ f0: 587, f1: 548, dur: 0.30, tipo: 'triangle', vol: 0.075, cuando: 0.004, ataque: 0.002 });
            osc({ f0: 831, f1: 760, dur: 0.24, tipo: 'square', vol: 0.045, cuando: 0.008, ataque: 0.002 });
            osc({ f0: 142, f1: 54, dur: 0.20, tipo: 'sine', vol: 0.20, ataque: 0.002 });
            ruido({ dur: 0.20, vol: 0.17, tipo: 'bandpass', f0: 2500, f1: 900, q: 2.2, ataque: 0.002 });
            ruido({ dur: 0.07, vol: 0.08, tipo: 'highpass', f0: 3200 });
            // cascabeleo de estrellas
            const casc = [2093, 2637, 3136, 2349, 3520, 2794];
            for (let i = 0; i < casc.length; i++) {
                const f = casc[i], c = 0.10 + i * 0.055;
                osc({ f0: f, f1: f * 0.97, dur: 0.11, tipo: 'triangle', vol: 0.032 - i * 0.002, cuando: c, ataque: 0.004 });
                osc({ f0: f * 2, f1: f * 2, dur: 0.05, tipo: 'sine', vol: 0.012, cuando: c + 0.01, ataque: 0.003 });
            }
        }

        // reyAturdido: pío descendente de mareo (empieza tras el golpe seco)
        function reyAturdido() {
            const pios = [1320, 1100, 930, 760, 620];
            for (let i = 0; i < pios.length; i++) {
                const f = pios[i], c = 0.30 + i * 0.15;
                osc({ f0: f, f1: f * 0.80, dur: 0.13, tipo: 'sine', vol: 0.055 - i * 0.004, cuando: c, ataque: 0.012, curva: 'lin' });
                osc({ f0: f * 0.5, f1: f * 0.42, dur: 0.12, tipo: 'triangle', vol: 0.03, cuando: c + 0.01, ataque: 0.012, curva: 'lin' });
            }
            ruido({ dur: 0.32, vol: 0.045, tipo: 'bandpass', f0: 700, f1: 340, q: 1.2, cuando: 0.30, ataque: 0.05 });
        }

        // reyEnojo: gruñido grave con vapor (transición a la fase 2)
        function reyEnojo() {
            osc({ f0: 70, f1: 132, dur: 0.56, tipo: 'sawtooth', vol: 0.13, ataque: 0.06, curva: 'lin' });
            osc({ f0: 105, f1: 176, dur: 0.50, tipo: 'square', vol: 0.045, ataque: 0.05, curva: 'lin' });
            osc({ f0: 52, f1: 64, dur: 0.58, tipo: 'triangle', vol: 0.11, ataque: 0.05 });
            ruido({ dur: 0.56, vol: 0.12, tipo: 'bandpass', f0: 320, f1: 950, q: 1.3, ataque: 0.08 });
            ruido({ dur: 0.42, vol: 0.04, tipo: 'highpass', f0: 2800, f1: 3800, cuando: 0.14, ataque: 0.06 });
        }

        // reyDerrota: golpe al caer + redoble de corona + jingle de victoria
        function reyDerrota() {
            // golpe al caer (y pequeño rebote)
            osc({ f0: 150, f1: 46, dur: 0.30, tipo: 'sine', vol: 0.28, ataque: 0.002 });
            ruido({ dur: 0.18, vol: 0.16, tipo: 'lowpass', f0: 800, f1: 180, q: 0.8 });
            osc({ f0: 96, f1: 52, dur: 0.16, tipo: 'sine', vol: 0.12, cuando: 0.19, ataque: 0.002 });
            // redoble de la corona rodando
            const red = [[1880, 0.14], [2350, 0.21], [2090, 0.28], [2637, 0.345], [1975, 0.41], [2489, 0.47], [2217, 0.525]];
            for (let i = 0; i < red.length; i++) {
                osc({ f0: red[i][0], f1: red[i][0] * 0.98, dur: 0.075, tipo: 'triangle', vol: 0.038 - i * 0.003, cuando: red[i][1], ataque: 0.003 });
                osc({ f0: red[i][0] * 1.5, f1: red[i][0] * 1.5, dur: 0.04, tipo: 'sine', vol: 0.013, cuando: red[i][1] + 0.006, ataque: 0.003 });
            }
            // jingle de victoria
            const notas = [[523.25, 0.60], [659.25, 0.72], [783.99, 0.84], [1046.5, 0.96], [1310.0, 1.10]];
            for (const [f, c] of notas) {
                osc({ f0: f, f1: f, dur: 0.16, tipo: 'triangle', vol: 0.075, cuando: c, ataque: 0.008 });
                osc({ f0: f * 2, f1: f * 2, dur: 0.10, tipo: 'sine', vol: 0.028, cuando: c + 0.01, ataque: 0.006 });
            }
            // acorde final
            for (const [f, v] of [[1046.5, 0.065], [1318.5, 0.052], [1568.0, 0.05]]) {
                osc({ f0: f, f1: f, dur: 0.52, tipo: 'triangle', vol: v, cuando: 1.24, ataque: 0.012 });
            }
            ruido({ dur: 0.5, vol: 0.035, tipo: 'highpass', f0: 4200, cuando: 1.26, ataque: 0.05 });
        }

        // --- Jefe 2: La Madre Lanzarrocas + tablas del puente frágil ---
        function madreApunta() {
            osc({ f0: 92, f1: 68, dur: 0.5, tipo: 'triangle', vol: 0.10, ataque: 0.04 });
            osc({ f0: 138, f1: 104, dur: 0.4, tipo: 'sawtooth', vol: 0.05, cuando: 0.05, ataque: 0.04 });
            ruido({ dur: 0.55, vol: 0.08, tipo: 'bandpass', f0: 300, f1: 540, q: 1.6, ataque: 0.06 });
        }
        function madreLanza() {
            osc({ f0: 185, f1: 130, dur: 0.12, tipo: 'square', vol: 0.07, ataque: 0.006 });
            osc({ f0: 140, f1: 88, dur: 0.2, tipo: 'triangle', vol: 0.10, ataque: 0.01 });
            osc({ f0: 700, f1: 220, dur: 0.42, tipo: 'sine', vol: 0.045, cuando: 0.08, ataque: 0.03 });
            ruido({ dur: 0.42, vol: 0.09, tipo: 'bandpass', f0: 950, f1: 360, q: 1.3, cuando: 0.1, ataque: 0.03 });
        }
        function rocaCae() {
            osc({ f0: 112, f1: 38, dur: 0.28, tipo: 'sine', vol: 0.26, ataque: 0.003 });
            ruido({ dur: 0.22, vol: 0.15, tipo: 'lowpass', f0: 620, f1: 120, q: 0.8 });
            ruido({ dur: 0.1, vol: 0.06, tipo: 'bandpass', f0: 1400, f1: 420, q: 1.4, cuando: 0.01 });
        }
        function rocaRueda() {
            osc({ f0: 82, f1: 64, dur: 0.085, tipo: 'triangle', vol: 0.065, ataque: 0.004 });
            ruido({ dur: 0.06, vol: 0.05, tipo: 'lowpass', f0: 380, f1: 160, q: 1 });
            osc({ f0: 74, f1: 58, dur: 0.07, tipo: 'triangle', vol: 0.045, cuando: 0.085, ataque: 0.004 });
        }
        function pilarGolpe() {
            osc({ f0: 190, f1: 78, dur: 0.16, tipo: 'square', vol: 0.10, ataque: 0.002 });
            ruido({ dur: 0.2, vol: 0.16, tipo: 'bandpass', f0: 920, f1: 380, q: 2.2, ataque: 0.002 });
            ruido({ dur: 0.05, vol: 0.06, tipo: 'highpass', f0: 2400 });
        }
        function pilarCae() {
            osc({ f0: 130, f1: 34, dur: 0.5, tipo: 'sawtooth', vol: 0.18, ataque: 0.004 });
            ruido({ dur: 0.55, vol: 0.20, tipo: 'lowpass', f0: 900, f1: 120, q: 0.7 });
            for (let i = 0; i < 4; i++) {
                ruido({ dur: 0.09, vol: 0.085 - i * 0.015, tipo: 'lowpass', f0: 520, f1: 190, q: 1.1, cuando: 0.14 + i * 0.085 });
            }
        }
        function madreEnojo() {
            osc({ f0: 78, f1: 150, dur: 0.5, tipo: 'sawtooth', vol: 0.12, ataque: 0.05, curva: 'lin' });
            osc({ f0: 118, f1: 190, dur: 0.42, tipo: 'square', vol: 0.045, ataque: 0.04, curva: 'lin' });
            osc({ f0: 55, f1: 62, dur: 0.52, tipo: 'triangle', vol: 0.10, ataque: 0.05 });
            ruido({ dur: 0.5, vol: 0.11, tipo: 'bandpass', f0: 300, f1: 720, q: 1.2, ataque: 0.07 });
            ruido({ dur: 0.35, vol: 0.035, tipo: 'highpass', f0: 2400, f1: 3200, cuando: 0.18, ataque: 0.06 });
        }
        function puenteCae() {
            // estruendo grande + caída de escombros + jingle de victoria
            osc({ f0: 150, f1: 32, dur: 0.6, tipo: 'sine', vol: 0.26, ataque: 0.003 });
            ruido({ dur: 0.65, vol: 0.22, tipo: 'lowpass', f0: 700, f1: 90, q: 0.7 });
            osc({ f0: 110, f1: 36, dur: 0.4, tipo: 'sawtooth', vol: 0.11, cuando: 0.26, ataque: 0.004 });
            ruido({ dur: 0.4, vol: 0.14, tipo: 'lowpass', f0: 600, f1: 110, q: 0.9, cuando: 0.26 });
            const notas = [[523.25, 0.72], [659.25, 0.84], [783.99, 0.96], [1046.5, 1.08], [1318.5, 1.22]];
            for (const [f, c] of notas) {
                osc({ f0: f, f1: f, dur: 0.16, tipo: 'triangle', vol: 0.075, cuando: c, ataque: 0.008 });
                osc({ f0: f * 2, f1: f * 2, dur: 0.1, tipo: 'sine', vol: 0.026, cuando: c + 0.01, ataque: 0.006 });
            }
            for (const [f, v] of [[1046.5, 0.065], [1318.5, 0.052], [1568.0, 0.05]]) {
                osc({ f0: f, f1: f, dur: 0.5, tipo: 'triangle', vol: v, cuando: 1.36, ataque: 0.012 });
            }
            ruido({ dur: 0.45, vol: 0.033, tipo: 'highpass', f0: 4200, cuando: 1.38, ataque: 0.05 });
        }
        function tablaCruje() {
            ruido({ dur: 0.09, vol: 0.07, tipo: 'bandpass', f0: 520, f1: 940, q: 3, ataque: 0.004 });
            osc({ f0: 180, f1: 138, dur: 0.07, tipo: 'square', vol: 0.035, ataque: 0.004 });
        }
        function tablaCae() {
            ruido({ dur: 0.16, vol: 0.10, tipo: 'lowpass', f0: 1200, f1: 300, q: 1 });
            osc({ f0: 220, f1: 90, dur: 0.14, tipo: 'triangle', vol: 0.06, ataque: 0.004 });
            ruido({ dur: 0.05, vol: 0.055, tipo: 'highpass', f0: 2200 });
        }

        // --- Slime con casco de punta: pasos gomosos con tintineo de casco ---
        function picosPaso(alt) {
            const p = alt ? 1.07 : 1;
            osc({ f0: 150 * p, f1: 105 * p, dur: 0.08, tipo: 'sine', vol: 0.06, ataque: 0.004 });
            ruido({ dur: 0.05, vol: 0.045, tipo: 'bandpass', f0: 450 * p, f1: 260 * p, q: 1.2 });
            osc({ f0: 1500 * p, f1: 1200 * p, dur: 0.03, tipo: 'sine', vol: 0.018, cuando: 0.01, ataque: 0.002 });
        }

        function picosPincho() {
            osc({ f0: 2400, f1: 1900, dur: 0.12, tipo: 'triangle', vol: 0.09, ataque: 0.002 });
            ruido({ dur: 0.08, vol: 0.085, tipo: 'highpass', f0: 3500, q: 1 });
        }

        function picosDerrota() {
            osc({ f0: 1100, f1: 700, dur: 0.10, tipo: 'triangle', vol: 0.09, ataque: 0.002 });
            osc({ f0: 1300, f1: 900, dur: 0.09, tipo: 'triangle', vol: 0.065, cuando: 0.07, ataque: 0.002 });
            osc({ f0: 200, f1: 90, dur: 0.18, tipo: 'sine', vol: 0.13, cuando: 0.02, ataque: 0.004 });
            ruido({ dur: 0.14, vol: 0.09, tipo: 'bandpass', f0: 2200, f1: 1100, q: 2 });
        }

        // --- Lanzarrocas: tensión al apuntar, lanzamiento, silbo y golpe de roca ---
        function rocaApuntar() {
            osc({ f0: 220, f1: 330, dur: 0.14, tipo: 'triangle', vol: 0.09, ataque: 0.01 });
            osc({ f0: 300, f1: 520, dur: 0.46, tipo: 'sine', vol: 0.045, cuando: 0.02, ataque: 0.2, curva: 'lin' });
            ruido({ dur: 0.42, vol: 0.04, tipo: 'bandpass', f0: 500, f1: 1100, q: 2, cuando: 0.02, ataque: 0.2 });
        }

        function rocaLanzar() {
            ruido({ dur: 0.24, vol: 0.16, tipo: 'bandpass', f0: 600, f1: 2200, q: 1.4, ataque: 0.01 });
            osc({ f0: 260, f1: 150, dur: 0.18, tipo: 'square', vol: 0.065, ataque: 0.005 });
            osc({ f0: 180, f1: 110, dur: 0.2, tipo: 'triangle', vol: 0.08, ataque: 0.01 });
        }

        function rocaVuelo(dur) {
            const d = Math.max(0.3, Math.min(1.5, dur));
            osc({ f0: 820, f1: 380, dur: d, tipo: 'sine', vol: 0.03, cuando: 0.03, ataque: 0.07 });
        }

        function rocaImpacto() {
            osc({ f0: 120, f1: 55, dur: 0.16, tipo: 'sine', vol: 0.2, ataque: 0.003 });
            ruido({ dur: 0.14, vol: 0.15, tipo: 'lowpass', f0: 900, f1: 200, q: 0.8 });
            ruido({ dur: 0.05, vol: 0.07, tipo: 'bandpass', f0: 1800, f1: 900, q: 1.5 });
        }

        function rocaGolpe() {
            osc({ f0: 150, f1: 65, dur: 0.14, tipo: 'sine', vol: 0.17, ataque: 0.003 });
            ruido({ dur: 0.09, vol: 0.12, tipo: 'bandpass', f0: 1900, f1: 800, q: 1.6 });
        }

        function lanzarrocasDerrota() {
            osc({ f0: 320, f1: 120, dur: 0.16, tipo: 'sine', vol: 0.15, ataque: 0.004 });
            osc({ f0: 180, f1: 90, dur: 0.2, tipo: 'triangle', vol: 0.09, cuando: 0.02, ataque: 0.01 });
            ruido({ dur: 0.12, vol: 0.11, tipo: 'bandpass', f0: 700, f1: 300, q: 1 });
        }

        // --- Saltarín: resorte al saltar, boop al caer ---
        function saltarinSalto() {
            osc({ f0: 180, f1: 560, dur: 0.16, tipo: 'sine', vol: 0.17, ataque: 0.004 });
            osc({ f0: 560, f1: 430, dur: 0.10, tipo: 'sine', vol: 0.10, cuando: 0.15, ataque: 0.004 });
            osc({ f0: 360, f1: 1040, dur: 0.14, tipo: 'triangle', vol: 0.05, cuando: 0.01, ataque: 0.004 });
            ruido({ dur: 0.05, vol: 0.035, tipo: 'bandpass', f0: 900, f1: 1400, q: 2 });
        }

        function saltarinAterriza() {
            osc({ f0: 330, f1: 140, dur: 0.13, tipo: 'sine', vol: 0.14, ataque: 0.004 });
            osc({ f0: 160, f1: 110, dur: 0.12, tipo: 'triangle', vol: 0.06, cuando: 0.01, ataque: 0.005 });
            ruido({ dur: 0.06, vol: 0.045, tipo: 'lowpass', f0: 600, f1: 200 });
        }

        function saltarinDerrota() {
            osc({ f0: 620, f1: 900, dur: 0.08, tipo: 'triangle', vol: 0.11, ataque: 0.004 });
            osc({ f0: 900, f1: 320, dur: 0.16, tipo: 'sine', vol: 0.11, cuando: 0.06, ataque: 0.004 });
            ruido({ dur: 0.08, vol: 0.07, tipo: 'bandpass', f0: 1200, f1: 500, q: 1.5 });
        }

        // --- Jefe 3: Saltarín Mayor (T3-08): boing que sube con n, silbido, bonk, pinchazo y derrota ---
        function mayorSalta(n) {
            const k = Math.max(1, Math.min(5, Number(n) || 1));
            const p = 1 + 0.14 * (k - 1);
            osc({ f0: 140 * p, f1: 470 * p, dur: 0.18, tipo: 'sine', vol: 0.17, ataque: 0.004 });
            osc({ f0: 280 * p, f1: 940 * p, dur: 0.14, tipo: 'triangle', vol: 0.06, cuando: 0.01, ataque: 0.004 });
            osc({ f0: 470 * p, f1: 330 * p, dur: 0.10, tipo: 'sine', vol: 0.08, cuando: 0.17, ataque: 0.004 });
            ruido({ dur: 0.05, vol: 0.035, tipo: 'bandpass', f0: 900 * p, f1: 1400 * p, q: 2 });
        }

        function mayorCae() {
            osc({ f0: 900, f1: 320, dur: 0.24, tipo: 'sine', vol: 0.07, ataque: 0.02, curva: 'lin' });
            osc({ f0: 450, f1: 170, dur: 0.22, tipo: 'triangle', vol: 0.035, cuando: 0.02, ataque: 0.02 });
            ruido({ dur: 0.16, vol: 0.028, tipo: 'bandpass', f0: 1100, f1: 500, q: 1.6, ataque: 0.03 });
        }

        function mayorAterriza() {
            osc({ f0: 170, f1: 62, dur: 0.16, tipo: 'sine', vol: 0.19, ataque: 0.003 });
            osc({ f0: 95, f1: 55, dur: 0.14, tipo: 'triangle', vol: 0.08, cuando: 0.01, ataque: 0.005 });
            ruido({ dur: 0.1, vol: 0.09, tipo: 'lowpass', f0: 640, f1: 190, q: 0.9 });
            // traqueteo de resortes
            for (let i = 0; i < 3; i++) {
                osc({ f0: 420 - i * 30, f1: 620 + i * 40, dur: 0.05, tipo: 'triangle', vol: 0.045 - i * 0.008, cuando: 0.07 + i * 0.045, ataque: 0.003 });
            }
        }

        function mayorBonk() {
            osc({ f0: 230, f1: 105, dur: 0.11, tipo: 'triangle', vol: 0.15, ataque: 0.002 });
            ruido({ dur: 0.09, vol: 0.1, tipo: 'lowpass', f0: 560, f1: 170, q: 1.2 });
            // estrellitas del bonk
            osc({ f0: 1600, f1: 2100, dur: 0.11, tipo: 'triangle', vol: 0.055, cuando: 0.04, ataque: 0.004 });
            osc({ f0: 2100, f1: 2500, dur: 0.1, tipo: 'sine', vol: 0.04, cuando: 0.09, ataque: 0.004 });
        }

        function mayorPinchado() {
            // sproing metálico + desinflado cómico + cascabeleo
            osc({ f0: 880, f1: 220, dur: 0.28, tipo: 'sawtooth', vol: 0.07, ataque: 0.004 });
            osc({ f0: 520, f1: 130, dur: 0.34, tipo: 'sine', vol: 0.14, cuando: 0.04, ataque: 0.004 });
            ruido({ dur: 0.12, vol: 0.11, tipo: 'bandpass', f0: 2200, f1: 900, q: 1.8 });
            osc({ f0: 1300, f1: 1700, dur: 0.08, tipo: 'triangle', vol: 0.055, cuando: 0.12, ataque: 0.003 });
            osc({ f0: 1700, f1: 1300, dur: 0.08, tipo: 'triangle', vol: 0.05, cuando: 0.21, ataque: 0.003 });
            osc({ f0: 1450, f1: 1900, dur: 0.09, tipo: 'sine', vol: 0.04, cuando: 0.3, ataque: 0.003 });
            ruido({ dur: 0.22, vol: 0.04, tipo: 'highpass', f0: 3600, f1: 4200, cuando: 0.12, ataque: 0.02 });
        }

        function mayorAturdido() {
            // pío de mareo: dos notas que oscilan
            osc({ f0: 330, f1: 250, dur: 0.16, tipo: 'sine', vol: 0.1, ataque: 0.01 });
            osc({ f0: 250, f1: 340, dur: 0.18, tipo: 'sine', vol: 0.085, cuando: 0.17, ataque: 0.01 });
            osc({ f0: 170, f1: 130, dur: 0.24, tipo: 'triangle', vol: 0.05, cuando: 0.04, ataque: 0.02 });
            ruido({ dur: 0.14, vol: 0.03, tipo: 'bandpass', f0: 700, f1: 460, q: 1.5, cuando: 0.1 });
        }

        function mayorDerrota() {
            // resorte gigante soltándose + jingle de victoria
            osc({ f0: 700, f1: 110, dur: 0.38, tipo: 'sine', vol: 0.2, ataque: 0.004 });
            osc({ f0: 360, f1: 80, dur: 0.36, tipo: 'triangle', vol: 0.09, cuando: 0.02, ataque: 0.004 });
            ruido({ dur: 0.3, vol: 0.14, tipo: 'bandpass', f0: 1400, f1: 400, q: 1.4 });
            for (let i = 0; i < 4; i++) {
                osc({ f0: 520 - i * 60, f1: 880 + i * 80, dur: 0.09, tipo: 'triangle', vol: 0.055 - i * 0.008, cuando: 0.12 + i * 0.07, ataque: 0.003 });
            }
            const notas = [[523.25, 0.46], [659.25, 0.58], [783.99, 0.70], [1046.5, 0.82], [1318.5, 0.96]];
            for (const [f, c] of notas) {
                osc({ f0: f, f1: f, dur: 0.16, tipo: 'triangle', vol: 0.075, cuando: c, ataque: 0.008 });
                osc({ f0: f * 2, f1: f * 2, dur: 0.1, tipo: 'sine', vol: 0.026, cuando: c + 0.01, ataque: 0.006 });
            }
            for (const [f, v] of [[1046.5, 0.065], [1318.5, 0.052], [1568.0, 0.05]]) {
                osc({ f0: f, f1: f, dur: 0.46, tipo: 'triangle', vol: v, cuando: 1.12, ataque: 0.012 });
            }
            ruido({ dur: 0.4, vol: 0.03, tipo: 'highpass', f0: 4200, cuando: 1.14, ataque: 0.05 });
        }

        // --- Mundo 2 · El Bosque Sombrío: honguito de esporas, sueño, lianas y jaula de Brisa ---
        function hongoAviso() {
            osc({ f0: 190, f1: 280, dur: 0.34, tipo: 'sine', vol: 0.08, ataque: 0.08, curva: 'lin' });
            osc({ f0: 380, f1: 560, dur: 0.3, tipo: 'triangle', vol: 0.032, cuando: 0.03, ataque: 0.08, curva: 'lin' });
            ruido({ dur: 0.3, vol: 0.03, tipo: 'bandpass', f0: 420, f1: 820, q: 2.2, ataque: 0.12 });
        }

        function hongoEsporas() {
            ruido({ dur: 0.34, vol: 0.11, tipo: 'bandpass', f0: 1300, f1: 520, q: 1.4, ataque: 0.01 });
            ruido({ dur: 0.22, vol: 0.05, tipo: 'highpass', f0: 2600, cuando: 0.03, ataque: 0.02 });
            osc({ f0: 240, f1: 120, dur: 0.28, tipo: 'sine', vol: 0.09, ataque: 0.006 });
            osc({ f0: 520, f1: 380, dur: 0.16, tipo: 'triangle', vol: 0.03, cuando: 0.06, ataque: 0.02 });
        }

        function slimeDuerme() {
            // bostezo gomoso que cae de tono + ronquidito
            osc({ f0: 520, f1: 210, dur: 0.4, tipo: 'sine', vol: 0.11, ataque: 0.02, curva: 'lin' });
            osc({ f0: 260, f1: 140, dur: 0.36, tipo: 'triangle', vol: 0.055, cuando: 0.04, ataque: 0.03 });
            ruido({ dur: 0.3, vol: 0.03, tipo: 'lowpass', f0: 700, f1: 260, q: 1, cuando: 0.12, ataque: 0.08 });
            osc({ f0: 120, f1: 92, dur: 0.22, tipo: 'sine', vol: 0.07, cuando: 0.42, ataque: 0.05 });
        }

        function slimeDespierta() {
            osc({ f0: 300, f1: 620, dur: 0.16, tipo: 'sine', vol: 0.09, ataque: 0.006 });
            osc({ f0: 600, f1: 880, dur: 0.12, tipo: 'triangle', vol: 0.05, cuando: 0.08, ataque: 0.008 });
            ruido({ dur: 0.08, vol: 0.03, tipo: 'highpass', f0: 2800 });
        }

        function lianaAgarra() {
            // boing de enredadera al agarrarse
            osc({ f0: 260, f1: 430, dur: 0.12, tipo: 'sine', vol: 0.13, ataque: 0.004 });
            osc({ f0: 430, f1: 300, dur: 0.1, tipo: 'triangle', vol: 0.05, cuando: 0.1, ataque: 0.006 });
            ruido({ dur: 0.08, vol: 0.05, tipo: 'bandpass', f0: 700, f1: 1300, q: 2 });
        }

        function lianaSuelta() {
            // silbido de impulso al soltar el columpio
            ruido({ dur: 0.22, vol: 0.1, tipo: 'bandpass', f0: 900, f1: 2100, q: 1.3, ataque: 0.01 });
            osc({ f0: 340, f1: 620, dur: 0.18, tipo: 'sine', vol: 0.055, ataque: 0.01 });
            osc({ f0: 680, f1: 980, dur: 0.12, tipo: 'triangle', vol: 0.03, cuando: 0.04, ataque: 0.01 });
        }

        function cuerdaRompe() {
            // chasquido seco de cuerda + crujido de ramas
            ruido({ dur: 0.09, vol: 0.16, tipo: 'bandpass', f0: 1900, f1: 700, q: 1.8, ataque: 0.002 });
            osc({ f0: 420, f1: 120, dur: 0.14, tipo: 'square', vol: 0.08, ataque: 0.002 });
            ruido({ dur: 0.3, vol: 0.1, tipo: 'lowpass', f0: 900, f1: 240, q: 1, cuando: 0.05 });
            for (let i = 0; i < 3; i++) {
                ruido({ dur: 0.06, vol: 0.06 - i * 0.012, tipo: 'bandpass', f0: 520, f1: 880, q: 3, cuando: 0.16 + i * 0.07 });
            }
        }

        function brisaRescate() {
            // aleteo y chirridos de alegría + jingle de victoria
            for (let i = 0; i < 4; i++) {
                ruido({ dur: 0.07, vol: 0.07, tipo: 'bandpass', f0: 900, f1: 1500, q: 1.2, cuando: i * 0.11, ataque: 0.006 });
            }
            const chirr = [1320, 1568, 1760, 1568, 2093];
            chirr.forEach((f, i) => {
                osc({ f0: f, f1: f * 1.12, dur: 0.09, tipo: 'sine', vol: 0.075, cuando: 0.12 + i * 0.1, ataque: 0.006 });
                osc({ f0: f * 1.5, f1: f * 1.6, dur: 0.07, tipo: 'triangle', vol: 0.03, cuando: 0.14 + i * 0.1, ataque: 0.006 });
            });
            const notas = [[523.25, 0.66], [659.25, 0.78], [783.99, 0.9], [1046.5, 1.02], [1318.5, 1.16]];
            for (const [f, c] of notas) {
                osc({ f0: f, f1: f, dur: 0.16, tipo: 'triangle', vol: 0.07, cuando: c, ataque: 0.008 });
                osc({ f0: f * 2, f1: f * 2, dur: 0.1, tipo: 'sine', vol: 0.024, cuando: c + 0.01, ataque: 0.006 });
            }
            for (const [f, v] of [[1046.5, 0.06], [1318.5, 0.05], [1568.0, 0.046]]) {
                osc({ f0: f, f1: f, dur: 0.46, tipo: 'triangle', vol: v, cuando: 1.34, ataque: 0.012 });
            }
            ruido({ dur: 0.4, vol: 0.028, tipo: 'highpass', f0: 4200, cuando: 1.36, ataque: 0.05 });
        }

        // --- Mundo 2 · La Cueva de la Marea Ácida: marea, plataformas que se hunden y planeo de Brisa ---
        function mareaSube() {
            // gorgoteo que sube de tono mientras el ácido crece
            osc({ f0: 110, f1: 190, dur: 1.1, tipo: 'sine', vol: 0.09, ataque: 0.25, curva: 'lin' });
            osc({ f0: 220, f1: 360, dur: 1.0, tipo: 'triangle', vol: 0.04, cuando: 0.1, ataque: 0.25, curva: 'lin' });
            ruido({ dur: 1.1, vol: 0.055, tipo: 'bandpass', f0: 380, f1: 900, q: 1.6, ataque: 0.3 });
            for (let i = 0; i < 3; i++) {
                osc({ f0: 420 + i * 110, f1: 620 + i * 90, dur: 0.12, tipo: 'sine', vol: 0.035, cuando: 0.35 + i * 0.25, ataque: 0.02 });
            }
        }

        function mareaBaja() {
            // el ácido se retira: gorgoteo descendente + chapoteo
            osc({ f0: 180, f1: 95, dur: 1.1, tipo: 'sine', vol: 0.085, ataque: 0.1, curva: 'lin' });
            osc({ f0: 340, f1: 180, dur: 0.9, tipo: 'triangle', vol: 0.036, cuando: 0.08, ataque: 0.15, curva: 'lin' });
            ruido({ dur: 1.0, vol: 0.055, tipo: 'bandpass', f0: 820, f1: 340, q: 1.5, ataque: 0.08 });
            for (let i = 0; i < 3; i++) {
                ruido({ dur: 0.09, vol: 0.035, tipo: 'highpass', f0: 2200, cuando: 0.2 + i * 0.22, ataque: 0.01 });
            }
        }

        function plataformaAviso() {
            // crujido de la roca flotante al notar el peso
            ruido({ dur: 0.12, vol: 0.07, tipo: 'bandpass', f0: 480, f1: 900, q: 2.6, ataque: 0.004 });
            osc({ f0: 150, f1: 110, dur: 0.1, tipo: 'triangle', vol: 0.06, ataque: 0.004 });
            osc({ f0: 300, f1: 240, dur: 0.08, tipo: 'sine', vol: 0.03, cuando: 0.05, ataque: 0.004 });
        }

        function plataformaHunde() {
            // glugluteo y caída al ácido
            osc({ f0: 260, f1: 70, dur: 0.34, tipo: 'sine', vol: 0.14, ataque: 0.004 });
            osc({ f0: 130, f1: 60, dur: 0.3, tipo: 'triangle', vol: 0.07, cuando: 0.03, ataque: 0.008 });
            ruido({ dur: 0.32, vol: 0.11, tipo: 'lowpass', f0: 900, f1: 220, q: 1 });
            for (let i = 0; i < 3; i++) {
                ruido({ dur: 0.08, vol: 0.05 - i * 0.01, tipo: 'bandpass', f0: 500 + i * 180, f1: 1100, q: 2.2, cuando: 0.16 + i * 0.07 });
            }
        }

        function plataformaReaparece() {
            // burbujeo que emerge
            osc({ f0: 140, f1: 260, dur: 0.2, tipo: 'sine', vol: 0.08, ataque: 0.02 });
            osc({ f0: 380, f1: 560, dur: 0.14, tipo: 'triangle', vol: 0.04, cuando: 0.06, ataque: 0.01 });
            ruido({ dur: 0.14, vol: 0.045, tipo: 'bandpass', f0: 600, f1: 1300, q: 1.8, cuando: 0.03, ataque: 0.02 });
        }

        function brisaPlaneo() {
            // aleteo suave y corriente de aire al planear
            ruido({ dur: 0.28, vol: 0.045, tipo: 'bandpass', f0: 700, f1: 1200, q: 1.2, ataque: 0.06 });
            osc({ f0: 420, f1: 520, dur: 0.2, tipo: 'sine', vol: 0.035, ataque: 0.04, curva: 'lin' });
            ruido({ dur: 0.1, vol: 0.035, tipo: 'highpass', f0: 1800, cuando: 0.16, ataque: 0.02 });
        }

        // --- Mundo 2 · El Lago de Ácido: válvulas, bajada del lago, Ruperto y el Guardián del Ácido (Jefe 4) ---
        function valvulaAviso() {
            // tintineo/vapor suave cuando el slime está encima de la válvula
            osc({ f0: 900, f1: 1150, dur: 0.1, tipo: 'triangle', vol: 0.05, ataque: 0.006 });
            ruido({ dur: 0.16, vol: 0.04, tipo: 'highpass', f0: 3000, f1: 3600, ataque: 0.02 });
        }

        function valvulaPrensa() {
            // golpe metálico + fuga de vapor a presión + drenaje de líquido
            osc({ f0: 180, f1: 55, dur: 0.22, tipo: 'square', vol: 0.15, ataque: 0.002 });
            ruido({ dur: 0.2, vol: 0.15, tipo: 'bandpass', f0: 1800, f1: 600, q: 1.6, ataque: 0.002 });
            osc({ f0: 2400, f1: 900, dur: 0.7, tipo: 'sawtooth', vol: 0.035, cuando: 0.05, ataque: 0.02, curva: 'lin' });
            ruido({ dur: 0.75, vol: 0.075, tipo: 'highpass', f0: 2400, f1: 1200, cuando: 0.04, ataque: 0.03 });
            osc({ f0: 260, f1: 90, dur: 0.85, tipo: 'sine', vol: 0.09, cuando: 0.1, ataque: 0.05, curva: 'lin' });
            ruido({ dur: 0.8, vol: 0.07, tipo: 'lowpass', f0: 500, f1: 200, q: 1, cuando: 0.15, ataque: 0.08 });
        }

        function lagoBaja() {
            // gorgoteo que se retira mientras el lago se vacía
            osc({ f0: 210, f1: 90, dur: 0.8, tipo: 'sine', vol: 0.09, ataque: 0.08, curva: 'lin' });
            osc({ f0: 420, f1: 190, dur: 0.7, tipo: 'triangle', vol: 0.04, cuando: 0.05, ataque: 0.1, curva: 'lin' });
            ruido({ dur: 0.8, vol: 0.06, tipo: 'bandpass', f0: 900, f1: 320, q: 1.4, ataque: 0.06 });
            for (let i = 0; i < 3; i++) {
                ruido({ dur: 0.09, vol: 0.035, tipo: 'highpass', f0: 2200, cuando: 0.2 + i * 0.16, ataque: 0.01 });
            }
        }

        function rupertoRescate() {
            // croac de rana feliz + chapoteo + notas de victoria
            osc({ f0: 190, f1: 260, dur: 0.1, tipo: 'sawtooth', vol: 0.07, ataque: 0.006 });
            osc({ f0: 170, f1: 240, dur: 0.1, tipo: 'sawtooth', vol: 0.06, cuando: 0.12, ataque: 0.006 });
            osc({ f0: 520, f1: 720, dur: 0.12, tipo: 'triangle', vol: 0.05, cuando: 0.24, ataque: 0.006 });
            ruido({ dur: 0.2, vol: 0.07, tipo: 'bandpass', f0: 900, f1: 1500, q: 1.4, cuando: 0.26, ataque: 0.02 });
            const notas = [[523.25, 0.42], [659.25, 0.54], [783.99, 0.66], [1046.5, 0.78]];
            for (const [f, c] of notas) {
                osc({ f0: f, f1: f, dur: 0.15, tipo: 'triangle', vol: 0.065, cuando: c, ataque: 0.008 });
                osc({ f0: f * 2, f1: f * 2, dur: 0.1, tipo: 'sine', vol: 0.024, cuando: c + 0.01, ataque: 0.006 });
            }
        }

        function guardianAmbiente() {
            // gorgoteo grave de fondo del Guardián
            osc({ f0: 58, f1: 74, dur: 1.5, tipo: 'sine', vol: 0.07, ataque: 0.5, curva: 'lin' });
            osc({ f0: 116, f1: 132, dur: 1.3, tipo: 'triangle', vol: 0.03, cuando: 0.15, ataque: 0.4 });
            ruido({ dur: 1.4, vol: 0.05, tipo: 'lowpass', f0: 380, f1: 180, q: 1.4, ataque: 0.45 });
            for (let i = 0; i < 3; i++) {
                osc({ f0: 150 + i * 26, f1: 250 + i * 30, dur: 0.1, tipo: 'sine', vol: 0.03, cuando: 0.35 + i * 0.3, ataque: 0.02 });
            }
        }

        function acidoSube() {
            // burbujeo ascendente del ácido del jefe
            osc({ f0: 95, f1: 150, dur: 0.6, tipo: 'sine', vol: 0.06, ataque: 0.15, curva: 'lin' });
            ruido({ dur: 0.55, vol: 0.045, tipo: 'bandpass', f0: 360, f1: 760, q: 1.8, ataque: 0.15 });
            osc({ f0: 300, f1: 460, dur: 0.1, tipo: 'sine', vol: 0.03, cuando: 0.22, ataque: 0.01 });
        }

        function guardianDebil() {
            // quejido grave que baja de tono según la válvula (parámetro paso 1..3)
            const p = Math.max(1, Math.min(3, Number(arguments[0]) || 1));
            const base = 220 - p * 35;
            osc({ f0: base, f1: base * 0.45, dur: 0.6, tipo: 'sawtooth', vol: 0.1, ataque: 0.04, curva: 'lin' });
            osc({ f0: base * 0.5, f1: base * 0.25, dur: 0.65, tipo: 'triangle', vol: 0.08, cuando: 0.03, ataque: 0.05, curva: 'lin' });
            ruido({ dur: 0.6, vol: 0.07, tipo: 'lowpass', f0: 520, f1: 160, q: 1.2, cuando: 0.05, ataque: 0.08 });
            for (let i = 0; i < 2; i++) {
                osc({ f0: 120, f1: 80, dur: 0.16, tipo: 'sine', vol: 0.05, cuando: 0.25 + i * 0.2, ataque: 0.03 });
            }
        }

        function guardianDerrota() {
            // desinflada/gorgoteo final + jingle de victoria
            osc({ f0: 260, f1: 50, dur: 0.7, tipo: 'sine', vol: 0.18, ataque: 0.01, curva: 'lin' });
            osc({ f0: 130, f1: 40, dur: 0.6, tipo: 'triangle', vol: 0.08, cuando: 0.05, ataque: 0.02, curva: 'lin' });
            ruido({ dur: 0.7, vol: 0.14, tipo: 'lowpass', f0: 700, f1: 140, q: 0.9, ataque: 0.02 });
            for (let i = 0; i < 5; i++) {
                ruido({ dur: 0.08, vol: 0.06 - i * 0.008, tipo: 'bandpass', f0: 420 + i * 90, f1: 900 + i * 80, q: 2.4, cuando: 0.3 + i * 0.09 });
            }
            const notas = [[523.25, 0.86], [659.25, 0.98], [783.99, 1.10], [1046.5, 1.22], [1318.5, 1.36]];
            for (const [f, c] of notas) {
                osc({ f0: f, f1: f, dur: 0.16, tipo: 'triangle', vol: 0.07, cuando: c, ataque: 0.008 });
                osc({ f0: f * 2, f1: f * 2, dur: 0.1, tipo: 'sine', vol: 0.025, cuando: c + 0.01, ataque: 0.006 });
            }
            for (const [f, v] of [[1046.5, 0.06], [1318.5, 0.05], [1568.0, 0.046]]) {
                osc({ f0: f, f1: f, dur: 0.5, tipo: 'triangle', vol: v, cuando: 1.56, ataque: 0.012 });
            }
            ruido({ dur: 0.42, vol: 0.028, tipo: 'highpass', f0: 4200, cuando: 1.58, ataque: 0.05 });
        }

        // --- Mundo 3 · El Camino a la Fortaleza: redes trampa y rescate de Tula ---
        function redAtrapa() {
            // swoosh de hojas + crujido de cuerda al caer la red
            ruido({ dur: 0.2, vol: 0.1, tipo: 'bandpass', f0: 700, f1: 1800, q: 1.3, ataque: 0.01 });
            osc({ f0: 300, f1: 460, dur: 0.14, tipo: 'sine', vol: 0.09, ataque: 0.006 });
            ruido({ dur: 0.08, vol: 0.07, tipo: 'bandpass', f0: 1200, f1: 600, q: 2.6, cuando: 0.14 });
            osc({ f0: 160, f1: 110, dur: 0.12, tipo: 'triangle', vol: 0.06, cuando: 0.15, ataque: 0.004 });
        }

        function redSuelta() {
            // la red se destensa y el slime cae
            osc({ f0: 260, f1: 130, dur: 0.18, tipo: 'sine', vol: 0.1, ataque: 0.004 });
            ruido({ dur: 0.16, vol: 0.07, tipo: 'bandpass', f0: 900, f1: 420, q: 1.8 });
            osc({ f0: 520, f1: 300, dur: 0.12, tipo: 'triangle', vol: 0.035, cuando: 0.05, ataque: 0.004 });
        }

        function tulaRebote() {
            // "clonc" metálico del caparazón + silbido del rebote + cuerda que se corta
            osc({ f0: 520, f1: 780, dur: 0.1, tipo: 'square', vol: 0.07, ataque: 0.002 });
            osc({ f0: 260, f1: 180, dur: 0.14, tipo: 'triangle', vol: 0.11, ataque: 0.003 });
            ruido({ dur: 0.07, vol: 0.09, tipo: 'bandpass', f0: 1900, f1: 900, q: 2 });
            ruido({ dur: 0.09, vol: 0.06, tipo: 'bandpass', f0: 600, f1: 1200, q: 3, cuando: 0.08 });
        }

        function tulaRescate() {
            // red que se abre + croac tranquilo + notas de victoria
            ruido({ dur: 0.24, vol: 0.1, tipo: 'bandpass', f0: 800, f1: 1900, q: 1.4, ataque: 0.01 });
            osc({ f0: 200, f1: 150, dur: 0.14, tipo: 'triangle', vol: 0.08, ataque: 0.01 });
            osc({ f0: 210, f1: 280, dur: 0.16, tipo: 'sawtooth', vol: 0.055, cuando: 0.2, ataque: 0.01 });
            ruido({ dur: 0.12, vol: 0.05, tipo: 'highpass', f0: 2600, cuando: 0.34, ataque: 0.02 });
            const notas = [[523.25, 0.46], [659.25, 0.58], [783.99, 0.70], [1046.5, 0.82], [1318.5, 0.96]];
            for (const [f, c] of notas) {
                osc({ f0: f, f1: f, dur: 0.16, tipo: 'triangle', vol: 0.068, cuando: c, ataque: 0.008 });
                osc({ f0: f * 2, f1: f * 2, dur: 0.1, tipo: 'sine', vol: 0.024, cuando: c + 0.01, ataque: 0.006 });
            }
            for (const [f, v] of [[1046.5, 0.06], [1318.5, 0.05], [1568.0, 0.046]]) {
                osc({ f0: f, f1: f, dur: 0.46, tipo: 'triangle', vol: v, cuando: 1.12, ataque: 0.012 });
            }
            ruido({ dur: 0.4, vol: 0.028, tipo: 'highpass', f0: 4200, cuando: 1.14, ataque: 0.05 });
        }

        // --- Mundo 3 · Nivel 2 (El Interior de la Fortaleza): vigías con catapulta y barriles ---
        function barrilAviso() {
            // chirrido de polea de madera + aviso
            osc({ f0: 280, f1: 420, dur: 0.12, tipo: 'square', vol: 0.045, ataque: 0.005 });
            ruido({ dur: 0.07, vol: 0.05, tipo: 'bandpass', f0: 1300, f1: 700, q: 2.4, cuando: 0.02 });
            osc({ f0: 620, f1: 760, dur: 0.16, tipo: 'triangle', vol: 0.055, cuando: 0.08, ataque: 0.01 });
        }

        function barrilLanza() {
            // golpe de catapulta + silbido del barril al salir
            osc({ f0: 150, f1: 70, dur: 0.13, tipo: 'sine', vol: 0.14, ataque: 0.003 });
            ruido({ dur: 0.14, vol: 0.1, tipo: 'bandpass', f0: 900, f1: 500, q: 1.5 });
            osc({ f0: 320, f1: 180, dur: 0.12, tipo: 'triangle', vol: 0.08, cuando: 0.03, ataque: 0.004 });
            ruido({ dur: 0.18, vol: 0.045, tipo: 'highpass', f0: 2200, f1: 1400, cuando: 0.08, ataque: 0.02 });
        }

        function barrilRompe() {
            // madera que cruje y se rompe en astillas
            ruido({ dur: 0.12, vol: 0.12, tipo: 'bandpass', f0: 700, f1: 1600, q: 1.2, ataque: 0.004 });
            osc({ f0: 230, f1: 90, dur: 0.14, tipo: 'triangle', vol: 0.1, ataque: 0.003 });
            ruido({ dur: 0.16, vol: 0.07, tipo: 'highpass', f0: 1800, f1: 900, cuando: 0.06 });
        }

        // --- Mundo 3 · Nivel 3 (Las Torres y el Tejado): ráfagas de viento ---
        function vientoAviso() {
            // silbido suave que sube como aviso de que va a soplar
            osc({ f0: 520, f1: 780, dur: 0.34, tipo: 'sine', vol: 0.045, ataque: 0.09 });
            ruido({ dur: 0.3, vol: 0.035, tipo: 'bandpass', f0: 800, f1: 1500, q: 1.8, ataque: 0.08 });
        }

        function vientoRacha() {
            // ráfaga que barre: ruido filtrado + silbido descendente
            ruido({ dur: 0.55, vol: 0.09, tipo: 'bandpass', f0: 1400, f1: 500, q: 1.1, ataque: 0.05 });
            osc({ f0: 640, f1: 380, dur: 0.45, tipo: 'sine', vol: 0.04, ataque: 0.04 });
            ruido({ dur: 0.35, vol: 0.04, tipo: 'highpass', f0: 2400, f1: 1400, cuando: 0.1 });
        }

        // --- Jefe 5 · El Capitán Cerbatana: ráfagas, dardos escalón, sin aire y derrota ---
        function capitanRafaga() {
            // 5 «thwip» rápidos con tono ligeramente distinto por dardo
            for (let k = 0; k < 5; k++) {
                const t = k * 0.16, f = 900 - k * 45;
                ruido({ dur: 0.08, vol: 0.07, tipo: 'bandpass', f0: 2800, f1: 1100, q: 1.8, cuando: t, ataque: 0.004 });
                osc({ f0: f, f1: f * 0.42, dur: 0.07, tipo: 'triangle', vol: 0.065, cuando: t, ataque: 0.004 });
            }
        }

        function capitanDoble() {
            // ráfaga grave y alternada (altos/bajos): 5 pares
            for (let k = 0; k < 5; k++) {
                const t = k * 0.2;
                for (const [dt, f, v] of [[0, 760, 0.07], [0.09, 430, 0.08]]) {
                    osc({ f0: f, f1: f * 0.45, dur: 0.08, tipo: 'sawtooth', vol: v * 0.55, cuando: t + dt, ataque: 0.004 });
                    ruido({ dur: 0.07, vol: 0.055, tipo: 'bandpass', f0: 2200, f1: 800, q: 1.6, cuando: t + dt, ataque: 0.004 });
                }
            }
        }

        function capitanEscalon() {
            // disparo más grueso hacia la pared
            osc({ f0: 190, f1: 80, dur: 0.14, tipo: 'sine', vol: 0.14, ataque: 0.003 });
            ruido({ dur: 0.16, vol: 0.11, tipo: 'bandpass', f0: 1400, f1: 600, q: 1.4, ataque: 0.003 });
            osc({ f0: 380, f1: 210, dur: 0.12, tipo: 'square', vol: 0.045, cuando: 0.02, ataque: 0.004 });
        }

        function dardoEscalonAviso() {
            // tic metálico cuando el escalón va a desaparecer
            osc({ f0: 1500, f1: 1200, dur: 0.05, tipo: 'square', vol: 0.04, ataque: 0.002 });
            osc({ f0: 900, f1: 760, dur: 0.08, tipo: 'triangle', vol: 0.05, cuando: 0.06, ataque: 0.004 });
        }

        function dardoEscalonRoto() {
            // astilla/madera al desaparecer el escalón
            ruido({ dur: 0.13, vol: 0.11, tipo: 'bandpass', f0: 700, f1: 1700, q: 1.2, ataque: 0.004 });
            osc({ f0: 240, f1: 95, dur: 0.14, tipo: 'triangle', vol: 0.09, ataque: 0.003 });
            ruido({ dur: 0.12, vol: 0.06, tipo: 'highpass', f0: 1900, f1: 1000, cuando: 0.06 });
        }

        function capitanSinAire() {
            // resoplido/jadeo que baja de tono al empezar los 3 s sin aire
            ruido({ dur: 0.55, vol: 0.085, tipo: 'bandpass', f0: 1200, f1: 360, q: 1.2, ataque: 0.05 });
            osc({ f0: 420, f1: 150, dur: 0.5, tipo: 'sine', vol: 0.075, ataque: 0.03 });
        }

        function capitanRecupera() {
            // inhalación profunda
            ruido({ dur: 0.32, vol: 0.06, tipo: 'bandpass', f0: 500, f1: 1500, q: 1.8, ataque: 0.12 });
            osc({ f0: 240, f1: 520, dur: 0.3, tipo: 'sine', vol: 0.055, ataque: 0.1 });
        }

        function capitanPalanca() {
            // chirrido de polea y cuerda que se tensa
            osc({ f0: 260, f1: 520, dur: 0.18, tipo: 'square', vol: 0.04, ataque: 0.004 });
            ruido({ dur: 0.16, vol: 0.05, tipo: 'bandpass', f0: 1400, f1: 800, q: 2.0, ataque: 0.01 });
            osc({ f0: 90, f1: 70, dur: 0.12, tipo: 'sine', vol: 0.07, cuando: 0.03, ataque: 0.004 });
        }

        function capitanJaula() {
            // impacto metálico grave de la jaula con eco de cadena
            osc({ f0: 120, f1: 48, dur: 0.35, tipo: 'sine', vol: 0.16, ataque: 0.002 });
            osc({ f0: 310, f1: 180, dur: 0.22, tipo: 'triangle', vol: 0.08, ataque: 0.002 });
            ruido({ dur: 0.25, vol: 0.09, tipo: 'bandpass', f0: 1900, f1: 500, q: 1.6, cuando: 0.01 });
            osc({ f0: 640, f1: 480, dur: 0.08, tipo: 'triangle', vol: 0.035, cuando: 0.06 });
        }

        function capitanDerrota() {
            // caída cómica + jingle de victoria
            osc({ f0: 520, f1: 110, dur: 0.3, tipo: 'sawtooth', vol: 0.07, ataque: 0.01 });
            osc({ f0: 170, f1: 70, dur: 0.18, tipo: 'sine', vol: 0.14, cuando: 0.28, ataque: 0.004 });
            ruido({ dur: 0.16, vol: 0.09, tipo: 'lowpass', f0: 700, f1: 260, cuando: 0.28 });
            const notas = [[523.25, 0.5], [659.25, 0.62], [783.99, 0.74], [1046.5, 0.86], [1318.5, 1.0]];
            for (const [f, c] of notas) {
                osc({ f0: f, f1: f, dur: 0.16, tipo: 'triangle', vol: 0.07, cuando: c, ataque: 0.008 });
                osc({ f0: f * 2, f1: f * 2, dur: 0.1, tipo: 'sine', vol: 0.026, cuando: c + 0.01, ataque: 0.006 });
            }
            for (const [f, v] of [[1046.5, 0.06], [1318.5, 0.052], [1568.0, 0.046]]) {
                osc({ f0: f, f1: f, dur: 0.5, tipo: 'triangle', vol: v, cuando: 1.16, ataque: 0.012 });
            }
            ruido({ dur: 0.42, vol: 0.028, tipo: 'highpass', f0: 4200, cuando: 1.18, ataque: 0.05 });
        }

        function derrotaEnemigo(tipo) {
            if (tipo === 'spear') lanceroDerrota();
            else if (tipo === 'spikes') picosDerrota();
            else if (tipo === 'thrower') lanzarrocasDerrota();
            else if (tipo === 'jumper') saltarinDerrota();
            else if (tipo === 'dart') lanzadardosDerrota();
        }

        // --- Golpes del slime: corte con dash y rebote al pisar ---
        function impactoDash() {
            ruido({ dur: 0.09, vol: 0.11, tipo: 'bandpass', f0: 2600, f1: 900, q: 1.8, ataque: 0.002 });
            osc({ f0: 880, f1: 330, dur: 0.10, tipo: 'triangle', vol: 0.10, ataque: 0.002 });
            osc({ f0: 140, f1: 70, dur: 0.08, tipo: 'sine', vol: 0.12, ataque: 0.002 });
        }

        function impactoPisa() {
            osc({ f0: 190, f1: 420, dur: 0.10, tipo: 'sine', vol: 0.12, ataque: 0.004 });
            ruido({ dur: 0.06, vol: 0.07, tipo: 'lowpass', f0: 800, f1: 300 });
        }

        // --- Lanzadardos: aviso, disparo, impacto del dardo, golpe y derrota ---
        function dardoAviso() {
            ruido({ dur: 0.06, vol: 0.06, tipo: 'bandpass', f0: 2600, f1: 1500, q: 2.5, ataque: 0.004 });
            osc({ f0: 520, f1: 700, dur: 0.09, tipo: 'square', vol: 0.045, ataque: 0.004 });
            osc({ f0: 360, f1: 760, dur: 0.44, tipo: 'sine', vol: 0.04, cuando: 0.03, ataque: 0.18, curva: 'lin' });
            ruido({ dur: 0.04, vol: 0.04, tipo: 'bandpass', f0: 1700, f1: 2200, q: 2.2, cuando: 0.14 });
        }

        function dardoDisparo() {
            ruido({ dur: 0.16, vol: 0.14, tipo: 'bandpass', f0: 3200, f1: 900, q: 1.5, ataque: 0.005 });
            osc({ f0: 950, f1: 320, dur: 0.10, tipo: 'triangle', vol: 0.10, ataque: 0.003 });
            osc({ f0: 170, f1: 80, dur: 0.09, tipo: 'square', vol: 0.06, ataque: 0.003 });
            ruido({ dur: 0.12, vol: 0.035, tipo: 'highpass', f0: 2400, f1: 1600, cuando: 0.02 });
        }

        function dardoImpacto() {
            osc({ f0: 1400, f1: 650, dur: 0.06, tipo: 'triangle', vol: 0.06, ataque: 0.002 });
            ruido({ dur: 0.05, vol: 0.05, tipo: 'bandpass', f0: 2400, f1: 1200, q: 2 });
        }

        function dardoGolpe() {
            osc({ f0: 210, f1: 85, dur: 0.10, tipo: 'sine', vol: 0.13, ataque: 0.003 });
            ruido({ dur: 0.06, vol: 0.08, tipo: 'bandpass', f0: 2100, f1: 900, q: 1.6 });
        }

        function lanzadardosDerrota() {
            osc({ f0: 640, f1: 220, dur: 0.16, tipo: 'triangle', vol: 0.12, ataque: 0.003 });
            ruido({ dur: 0.11, vol: 0.10, tipo: 'bandpass', f0: 1700, f1: 700, q: 1.8 });
            osc({ f0: 210, f1: 95, dur: 0.15, tipo: 'sine', vol: 0.10, cuando: 0.02, ataque: 0.004 });
        }

        // --- Trampas de suelo y piedra caedora ---
        function pinchosAviso() {
            ruido({ dur: 0.08, vol: 0.05, tipo: 'bandpass', f0: 1200, f1: 700, q: 2 });
            osc({ f0: 260, f1: 180, dur: 0.09, tipo: 'square', vol: 0.04 });
        }

        function pinchosSalen() {
            ruido({ dur: 0.10, vol: 0.09, tipo: 'highpass', f0: 2500, f1: 4200 });
            osc({ f0: 520, f1: 1500, dur: 0.10, tipo: 'triangle', vol: 0.09, ataque: 0.003 });
            osc({ f0: 180, f1: 110, dur: 0.08, tipo: 'square', vol: 0.045 });
        }

        function pinchosGolpe() {
            osc({ f0: 260, f1: 90, dur: 0.12, tipo: 'sawtooth', vol: 0.11, ataque: 0.002 });
            ruido({ dur: 0.09, vol: 0.11, tipo: 'bandpass', f0: 2400, f1: 800, q: 1.5 });
        }

        function rodilloRodar() {
            osc({ f0: 90, f1: 70, dur: 0.10, tipo: 'triangle', vol: 0.045, ataque: 0.02 });
            ruido({ dur: 0.09, vol: 0.03, tipo: 'lowpass', f0: 500, f1: 280, q: 1 });
        }

        function rodilloGolpe() {
            osc({ f0: 160, f1: 55, dur: 0.18, tipo: 'square', vol: 0.09, ataque: 0.002 });
            osc({ f0: 120, f1: 50, dur: 0.16, tipo: 'sine', vol: 0.15 });
            ruido({ dur: 0.12, vol: 0.11, tipo: 'bandpass', f0: 1100, f1: 400, q: 1.4 });
        }

        function acidoBurbuja() {
            const f = 280 + Math.random() * 120;
            osc({ f0: f, f1: f * 1.8, dur: 0.07, tipo: 'sine', vol: 0.04 });
            osc({ f0: f * 1.3, f1: f * 2.1, dur: 0.05, tipo: 'sine', vol: 0.022, cuando: 0.06 });
        }

        function acidoGolpe() {
            ruido({ dur: 0.24, vol: 0.10, tipo: 'highpass', f0: 2800, f1: 1500, q: 1.2, ataque: 0.005 });
            osc({ f0: 340, f1: 140, dur: 0.18, tipo: 'triangle', vol: 0.08, ataque: 0.004 });
            osc({ f0: 190, f1: 90, dur: 0.16, tipo: 'sine', vol: 0.08, ataque: 0.004 });
        }

        function piedraAviso() {
            for (let i = 0; i < 3; i++) {
                osc({ f0: 1500 - i * 180, f1: 1100 - i * 150, dur: 0.05, tipo: 'triangle', vol: 0.05 - i * 0.01, cuando: i * 0.11, ataque: 0.002 });
            }
            ruido({ dur: 0.3, vol: 0.03, tipo: 'bandpass', f0: 1900, f1: 1300, q: 2.5, ataque: 0.08 });
        }

        function piedraCae() {
            ruido({ dur: 0.5, vol: 0.065, tipo: 'bandpass', f0: 1400, f1: 500, q: 1.2, ataque: 0.03 });
            osc({ f0: 640, f1: 190, dur: 0.5, tipo: 'sawtooth', vol: 0.04, ataque: 0.04 });
        }

        function piedraImpacto() {
            osc({ f0: 95, f1: 40, dur: 0.26, tipo: 'sine', vol: 0.24, ataque: 0.003 });
            osc({ f0: 520, f1: 360, dur: 0.2, tipo: 'square', vol: 0.05, ataque: 0.002 });
            ruido({ dur: 0.24, vol: 0.17, tipo: 'lowpass', f0: 1000, f1: 160, q: 0.8 });
            ruido({ dur: 0.08, vol: 0.08, tipo: 'bandpass', f0: 2300, f1: 900, q: 2 });
        }

        function piedraGolpe() {
            osc({ f0: 140, f1: 55, dur: 0.13, tipo: 'sine', vol: 0.15, ataque: 0.002 });
            osc({ f0: 700, f1: 420, dur: 0.08, tipo: 'square', vol: 0.045, ataque: 0.002 });
            ruido({ dur: 0.08, vol: 0.09, tipo: 'bandpass', f0: 1900, f1: 800, q: 1.5 });
        }

        // --- Trampas del techo: crujido de aviso, caída, impacto y golpe ---
        function trampaAviso() {
            ruido({ dur: 0.16, vol: 0.055, tipo: 'bandpass', f0: 1500, f1: 850, q: 2.2, ataque: 0.01 });
            osc({ f0: 190, f1: 140, dur: 0.14, tipo: 'square', vol: 0.045, ataque: 0.005 });
            ruido({ dur: 0.10, vol: 0.04, tipo: 'bandpass', f0: 1100, f1: 1600, q: 2.5, cuando: 0.2 });
            osc({ f0: 150, f1: 195, dur: 0.10, tipo: 'triangle', vol: 0.05, cuando: 0.2 });
        }

        function trampaCae() {
            ruido({ dur: 0.55, vol: 0.07, tipo: 'bandpass', f0: 1800, f1: 520, q: 1.3, ataque: 0.03 });
            osc({ f0: 720, f1: 230, dur: 0.55, tipo: 'sine', vol: 0.045, ataque: 0.05 });
        }

        function trampaImpacto() {
            osc({ f0: 115, f1: 45, dur: 0.22, tipo: 'sine', vol: 0.24, ataque: 0.003 });
            ruido({ dur: 0.22, vol: 0.18, tipo: 'lowpass', f0: 1200, f1: 180, q: 0.8 });
            ruido({ dur: 0.09, vol: 0.10, tipo: 'bandpass', f0: 1900, f1: 800, q: 1.6 });
            for (let i = 0; i < 3; i++) {
                ruido({ dur: 0.05, vol: 0.05 - i * 0.01, tipo: 'bandpass', f0: 1500 - i * 250, f1: 700, q: 1.8, cuando: 0.08 + i * 0.07 });
            }
        }

        function trampaGolpe() {
            osc({ f0: 150, f1: 60, dur: 0.13, tipo: 'sine', vol: 0.16, ataque: 0.003 });
            ruido({ dur: 0.08, vol: 0.11, tipo: 'bandpass', f0: 2200, f1: 850, q: 1.5 });
        }

        // --- Nivel: checkpoint, meta ---
        function checkpoint() {
            osc({ f0: 880, f1: 1175, dur: 0.10, tipo: 'sine', vol: 0.055, ataque: 0.006 });
            osc({ f0: 1318, f1: 1318, dur: 0.14, tipo: 'sine', vol: 0.045, cuando: 0.06, ataque: 0.006 });
        }

        function metaGanada() {
            const notas = [523.25, 659.25, 783.99, 1046.5];
            notas.forEach((f, i) => {
                osc({ f0: f, f1: f, dur: 0.28, tipo: 'triangle', vol: 0.16, cuando: i * 0.09, ataque: 0.008 });
                osc({ f0: f * 2, f1: f * 2, dur: 0.18, tipo: 'sine', vol: 0.045, cuando: i * 0.09, ataque: 0.008 });
            });
            osc({ f0: 1568, f1: 1568, dur: 0.45, tipo: 'sine', vol: 0.06, cuando: 0.40, ataque: 0.01 });
            ruido({ dur: 0.45, vol: 0.03, tipo: 'highpass', f0: 5000, cuando: 0.36 });
        }

        // --- Estrellas, banderas y caídas al agua/hueco ---
        const ESCALA_ESTRELLA = [0, 2, 4, 5, 7, 9, 11, 12];
        function estrellaRecoger(n = 0) {
            const semitonos = ESCALA_ESTRELLA[Math.abs(Math.floor(n)) % ESCALA_ESTRELLA.length];
            const f = 880 * Math.pow(2, semitonos / 12);
            osc({ f0: f, f1: f * 1.5, dur: 0.10, tipo: 'triangle', vol: 0.10, ataque: 0.004 });
            osc({ f0: f * 2, f1: f * 2, dur: 0.16, tipo: 'sine', vol: 0.045, cuando: 0.04, ataque: 0.005 });
            ruido({ dur: 0.07, vol: 0.022, tipo: 'highpass', f0: 5000 });
        }

        function estrellaGrande() {
            const notas = [659.25, 783.99, 987.77, 1318.5];
            notas.forEach((f, i) => {
                osc({ f0: f, f1: f, dur: 0.26, tipo: 'triangle', vol: 0.12, cuando: 0.08 + i * 0.085, ataque: 0.008 });
                osc({ f0: f * 2, f1: f * 2, dur: 0.16, tipo: 'sine', vol: 0.04, cuando: 0.08 + i * 0.085, ataque: 0.006 });
            });
            osc({ f0: 1568, f1: 1568, dur: 0.4, tipo: 'sine', vol: 0.05, cuando: 0.48, ataque: 0.01 });
            ruido({ dur: 0.5, vol: 0.028, tipo: 'highpass', f0: 5200, cuando: 0.35 });
        }

        function caidaAgua() {
            ruido({ dur: 0.35, vol: 0.13, tipo: 'bandpass', f0: 1600, f1: 350, q: 1.0, ataque: 0.01 });
            osc({ f0: 240, f1: 70, dur: 0.3, tipo: 'sine', vol: 0.12, ataque: 0.005 });
            ruido({ dur: 0.28, vol: 0.055, tipo: 'highpass', f0: 2200, f1: 900, cuando: 0.05 });
        }

        // --- Ambiente: viento exterior que se cruza con la cueva (cascada + zumbido + gotas) ---
        const t0 = ctx.currentTime;
        const vientoSrc = ctx.createBufferSource(); vientoSrc.buffer = noiseBuf; vientoSrc.loop = true;
        const vientoFiltro = ctx.createBiquadFilter(); vientoFiltro.type = 'lowpass'; vientoFiltro.frequency.value = 380; vientoFiltro.Q.value = 0.5;
        const vientoGain = ctx.createGain(); vientoGain.gain.value = 0;
        vientoSrc.connect(vientoFiltro); vientoFiltro.connect(vientoGain); vientoGain.connect(amb);
        const lfoV = ctx.createOscillator(); lfoV.frequency.value = 0.13;
        const lfoVG = ctx.createGain(); lfoVG.gain.value = 130;
        lfoV.connect(lfoVG); lfoVG.connect(vientoFiltro.frequency);
        vientoSrc.start(t0); lfoV.start(t0);

        const aguaSrc = ctx.createBufferSource(); aguaSrc.buffer = noiseBuf; aguaSrc.loop = true;
        const aguaFiltro = ctx.createBiquadFilter(); aguaFiltro.type = 'bandpass'; aguaFiltro.frequency.value = 720; aguaFiltro.Q.value = 0.45;
        const cascadaGain = ctx.createGain(); cascadaGain.gain.value = 0;
        aguaSrc.connect(aguaFiltro); aguaFiltro.connect(cascadaGain); cascadaGain.connect(amb);
        const lfoA = ctx.createOscillator(); lfoA.frequency.value = 0.31;
        const lfoAG = ctx.createGain(); lfoAG.gain.value = 170;
        lfoA.connect(lfoAG); lfoAG.connect(aguaFiltro.frequency);
        aguaSrc.start(t0); lfoA.start(t0);

        const droneGain = ctx.createGain(); droneGain.gain.value = 0; droneGain.connect(amb);
        const dr1 = ctx.createOscillator(); dr1.type = 'sine'; dr1.frequency.value = 55;
        const dr2 = ctx.createOscillator(); dr2.type = 'triangle'; dr2.frequency.value = 82.5;
        const drG1 = ctx.createGain(); drG1.gain.value = 0.6;
        const drG2 = ctx.createGain(); drG2.gain.value = 0.32;
        dr1.connect(drG1); drG1.connect(droneGain); dr2.connect(drG2); drG2.connect(droneGain);
        dr1.start(t0); dr2.start(t0);

        let mezcla = -1;
        function fijarAmbiente(m) {
            m = Math.max(0, Math.min(1, m));
            if (Math.abs(m - mezcla) < 0.012) return;
            mezcla = m;
            const t = ctx.currentTime;
            vientoGain.gain.setTargetAtTime(0.10 * (1 - m), t, 0.5);
            cascadaGain.gain.setTargetAtTime(0.10 * m, t, 0.5);
            droneGain.gain.setTargetAtTime(0.022 * m, t, 0.5);
        }

        const timerDrip = setInterval(() => {
            if (silenciado || mezcla < 0.25) return;
            if (Math.random() < 0.6) {
                const base = 900 + Math.random() * 700;
                osc({ f0: base, f1: base * 0.45, dur: 0.07, tipo: 'sine', vol: 0.032 * mezcla, dest: amb });
            }
        }, 850);

        return {
            ctx, master, fijarAmbiente, timerDrip,
            slimePaso, slimeSalto, slimeSaltoPared, slimeAterriza, slimeDash, slimeDano, slimeMuerte, slimeReaparece,
            reiniciar, nivelNuevo, lanceroPaso, lanceroAviso, lanceroCarga, lanceroChoque, lanceroCansado, lanceroDerrota,
            reyAviso, reyCarga, reyPaso, reyFinta, reyEstrella, reyAturdido, reyEnojo, reyDerrota,
            madreApunta, madreLanza, rocaCae, rocaRueda, pilarGolpe, pilarCae, madreEnojo, puenteCae, tablaCruje, tablaCae,
            picosPaso, picosPincho, picosDerrota, rocaApuntar, rocaLanzar, rocaVuelo, rocaImpacto, rocaGolpe,
            lanzarrocasDerrota, saltarinSalto, saltarinAterriza, saltarinDerrota, dardoAviso, dardoDisparo, dardoImpacto, dardoGolpe,
            mayorSalta, mayorCae, mayorAterriza, mayorBonk, mayorPinchado, mayorAturdido, mayorDerrota,
            hongoAviso, hongoEsporas, slimeDuerme, slimeDespierta, lianaAgarra, lianaSuelta, cuerdaRompe, brisaRescate,
            mareaSube, mareaBaja, plataformaAviso, plataformaHunde, plataformaReaparece, brisaPlaneo,
            valvulaAviso, valvulaPrensa, lagoBaja, rupertoRescate, guardianAmbiente, acidoSube, guardianDebil, guardianDerrota,
            redAtrapa, redSuelta, tulaRebote, tulaRescate, barrilAviso, barrilLanza, barrilRompe, vientoAviso, vientoRacha,
            capitanRafaga, capitanDoble, capitanEscalon, dardoEscalonAviso, dardoEscalonRoto, capitanSinAire, capitanRecupera, capitanPalanca, capitanJaula, capitanDerrota,
            lanzadardosDerrota, derrotaEnemigo, impactoDash, impactoPisa,
            trampaAviso, trampaCae, trampaImpacto, trampaGolpe,
            pinchosAviso, pinchosSalen, pinchosGolpe, rodilloRodar, rodilloGolpe, acidoBurbuja, acidoGolpe,
            piedraAviso, piedraCae, piedraImpacto, piedraGolpe, checkpoint, metaGanada,
            estrellaRecoger, estrellaGrande, caidaAgua
        };
    }

    function iniciar(contextoExterno) {
        if (motor && !contextoExterno) {
            if (motor.ctx.state === 'suspended' && motor.ctx.resume) motor.ctx.resume();
            return;
        }
        const ctx = contextoExterno || (AC ? new AC() : null);
        if (!ctx) return;
        if (motor) clearInterval(motor.timerDrip);
        motor = crearMotor(ctx);
        if (!contextoExterno && ctx.state === 'suspended' && ctx.resume) ctx.resume();
    }

    function alternarSilencio() {
        silenciado = !silenciado;
        try { localStorage.setItem('slime-sonido-mudo', silenciado ? '1' : '0'); } catch (e) { /* sin localStorage */ }
        if (motor) motor.master.gain.setTargetAtTime(silenciado ? 0 : 0.85, motor.ctx.currentTime, 0.03);
        return silenciado;
    }

    function ambiente(m) {
        if (motor) motor.fijarAmbiente(m);
    }

    const api = {
        iniciar, alternarSilencio, ambiente,
        silenciado: () => silenciado,
        activo: () => Boolean(motor)
    };
    // exponer los sonidos como métodos del API (no hacen nada si el audio aún no arrancó)
    const nombres = ['slimePaso', 'slimeSalto', 'slimeSaltoPared', 'slimeAterriza', 'slimeDash', 'slimeDano', 'slimeMuerte', 'slimeReaparece',
        'reiniciar', 'nivelNuevo', 'lanceroPaso', 'lanceroAviso', 'lanceroCarga', 'lanceroChoque', 'lanceroCansado', 'lanceroDerrota',
        'reyAviso', 'reyCarga', 'reyPaso', 'reyFinta', 'reyEstrella', 'reyAturdido', 'reyEnojo', 'reyDerrota',
        'madreApunta', 'madreLanza', 'rocaCae', 'rocaRueda', 'pilarGolpe', 'pilarCae', 'madreEnojo', 'puenteCae', 'tablaCruje', 'tablaCae',
        'picosPaso', 'picosPincho', 'picosDerrota', 'rocaApuntar', 'rocaLanzar', 'rocaVuelo', 'rocaImpacto', 'rocaGolpe',
        'lanzarrocasDerrota', 'saltarinSalto', 'saltarinAterriza', 'saltarinDerrota', 'dardoAviso', 'dardoDisparo', 'dardoImpacto', 'dardoGolpe',
        'mayorSalta', 'mayorCae', 'mayorAterriza', 'mayorBonk', 'mayorPinchado', 'mayorAturdido', 'mayorDerrota',
        'hongoAviso', 'hongoEsporas', 'slimeDuerme', 'slimeDespierta', 'lianaAgarra', 'lianaSuelta', 'cuerdaRompe', 'brisaRescate',
        'mareaSube', 'mareaBaja', 'plataformaAviso', 'plataformaHunde', 'plataformaReaparece', 'brisaPlaneo',
        'valvulaAviso', 'valvulaPrensa', 'lagoBaja', 'rupertoRescate', 'guardianAmbiente', 'acidoSube', 'guardianDebil', 'guardianDerrota',
        'redAtrapa', 'redSuelta', 'tulaRebote', 'tulaRescate', 'barrilAviso', 'barrilLanza', 'barrilRompe', 'vientoAviso', 'vientoRacha',
        'capitanRafaga', 'capitanDoble', 'capitanEscalon', 'dardoEscalonAviso', 'dardoEscalonRoto', 'capitanSinAire', 'capitanRecupera', 'capitanPalanca', 'capitanJaula', 'capitanDerrota',
        'lanzadardosDerrota', 'derrotaEnemigo', 'impactoDash', 'impactoPisa',
        'trampaAviso', 'trampaCae', 'trampaImpacto', 'trampaGolpe',
        'pinchosAviso', 'pinchosSalen', 'pinchosGolpe', 'rodilloRodar', 'rodilloGolpe', 'acidoBurbuja', 'acidoGolpe',
        'piedraAviso', 'piedraCae', 'piedraImpacto', 'piedraGolpe', 'checkpoint', 'metaGanada',
        'estrellaRecoger', 'estrellaGrande', 'caidaAgua'];
    for (const n of nombres) api[n] = (...args) => { if (motor) motor[n](...args); };

    window.Sonido = api;
    // el audio solo puede arrancar tras un gesto del usuario
    addEventListener('keydown', () => iniciar(), { passive: true });
    addEventListener('pointerdown', () => iniciar(), { passive: true });
    document.addEventListener('visibilitychange', () => {
        if (!motor) return;
        if (document.hidden) motor.ctx.suspend();
        else motor.ctx.resume();
    });
})();
