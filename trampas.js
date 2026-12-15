// Trampas del techo de Slime Game: lógica pura, sin dibujo (se prueba con node --test).
// Estalactita colgada: avisa temblando, cae, golpea el suelo, se rompe y reaparece.
'use strict';
const T = Object.freeze({
    ALTO: 34,          // largo de la estalactita desde el techo hasta la punta
    RADIO: 26,         // distancia horizontal al pasar por debajo que la activa
    AVISO: 0.45,       // duración del temblor antes de soltarse
    GRAVEDAD: 1100,
    VEL_MAX: 440,
    IMPACTO: 0.3,      // tiempo que se ven los escombros
    ROTA: 3.5,         // tiempo antes de reaparecer colgada
    HIT_X: 18,         // semiancho de choque contra el slime
    SLIME_ALTO: 38     // alto del cuerpo del slime para el choque
});

// tipo: 'estalactita' (por defecto) o 'piedra' (bola con púas colgada de una cadena).
function crearTrampa(x, y, tipo = 'estalactita') {
    return { tipo, x, y, homeY: y, vy: 0, state: 'idle', timer: 0, alto: tipo === 'piedra' ? 26 : T.ALTO };
}

function actualizarTrampa(t, player, dt, solidAt) {
    if (t.state === 'idle') {
        if (Math.abs(player.x - t.x) <= T.RADIO && player.y > t.y) {
            t.state = 'shake';
            t.timer = T.AVISO;
        }
    } else if (t.state === 'shake') {
        t.timer -= dt;
        if (t.timer <= 0) { t.state = 'fall'; t.vy = 0; }
    } else if (t.state === 'fall') {
        t.vy = Math.min(T.VEL_MAX, t.vy + T.GRAVEDAD * dt);
        const ny = t.y + t.vy * dt;
        if (solidAt(t.x, ny)) { t.y = ny; t.state = 'impact'; t.timer = T.IMPACTO; }
        else t.y = ny;
    } else if (t.state === 'impact') {
        t.timer -= dt;
        if (t.timer <= 0) { t.state = 'broken'; t.timer = T.ROTA; }
    } else if (t.state === 'broken') {
        t.timer -= dt;
        if (t.timer <= 0) { t.state = 'idle'; t.y = t.homeY; t.vy = 0; }
    }
    return t;
}

// Solo daña mientras está cayendo y su cuerpo se cruza con el del slime.
function tocaTrampa(t, player) {
    if (t.state !== 'fall') return false;
    if (Math.abs(player.x - t.x) > T.HIT_X) return false;
    return t.y >= player.y - T.SLIME_ALTO && (t.y - (t.alto || T.ALTO)) <= player.y;
}

if (typeof module !== 'undefined' && module.exports) module.exports = { T, crearTrampa, actualizarTrampa, tocaTrampa };
if (typeof window !== 'undefined') window.Trampas = { T, crearTrampa, actualizarTrampa, tocaTrampa };
