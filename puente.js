// Puente de tablas frágiles (nivel Colinas de la Pradera): lógica pura, sin dibujo.
// Cada tabla aguanta firme hasta que el slime se para encima; entonces cruje 0.5 s
// (aviso) y se cae, dejando de ser sólida. Se reinician al recargar el nivel o reaparecer.
'use strict';
(() => {
const P = Object.freeze({
    AVISO: 0.5,          // tiempo que tarda en caer desde que la pisas
    GRAVEDAD: 900,
    VEL_MAX: 260,
    CAIDA_FUERA: 190,    // cae fuera de la pantalla y desaparece
    ALTO: 16
});

function crearTabla(x, y, w) {
    return { x, y, w, h: P.ALTO, estado: 'firme', timer: 0, vy: 0, caida: 0 };
}

// defs: [[x, y, w], ...]
function crearTablas(defs) {
    return (defs || []).map(([x, y, w]) => crearTabla(x, y, w));
}

function esSolida(t) {
    return t.estado === 'firme' || t.estado === 'aviso';
}

function solidAtTablas(tablas, x, y) {
    return tablas.some((t) => esSolida(t) && x >= t.x && x <= t.x + t.w && y > t.y && y <= t.y + t.h);
}

function jugadorEncima(t, player) {
    if (!player || !player.onGround) return false;
    if (player.x < t.x - 2 || player.x > t.x + t.w + 2) return false;
    return Math.abs(player.y - t.y) <= 8;
}

// Avanza las tablas dt segundos. Devuelve eventos [{ tipo: 'aviso' | 'cae', tabla }].
function actualizarTablas(tablas, player, dt) {
    const eventos = [];
    for (const t of tablas) {
        if (t.estado === 'firme') {
            if (jugadorEncima(t, player)) {
                t.estado = 'aviso';
                t.timer = P.AVISO;
                eventos.push({ tipo: 'aviso', tabla: t });
            }
        } else if (t.estado === 'aviso') {
            t.timer -= dt;
            if (t.timer <= 0) {
                t.estado = 'cae';
                t.timer = 0; t.vy = 0; t.caida = 0;
                eventos.push({ tipo: 'cae', tabla: t });
            }
        } else if (t.estado === 'cae') {
            t.vy = Math.min(P.VEL_MAX, t.vy + P.GRAVEDAD * dt);
            t.caida += t.vy * dt;
            if (t.caida >= P.CAIDA_FUERA) t.estado = 'fuera';
        }
    }
    return eventos;
}

const api = { P, crearTabla, crearTablas, esSolida, solidAtTablas, jugadorEncima, actualizarTablas };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.Puente = api;
})();
