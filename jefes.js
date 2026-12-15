// Fase 0 de jefes (T0-01 y T0-02): formato de arena y lógica pura base.
// Cada jefe tendrá aquí su función de actualización, sin DOM, probada con node --test.
'use strict';

// Arena de pantalla fija 800x450, sin scroll: suelo, plataformas y spawn del jugador.
const ARENA_PRUEBA = Object.freeze({
    id: 'prueba',
    ancho: 800,
    alto: 450,
    suelo: { x: 0, y: 390, w: 800, h: 60 },
    plataformas: [
        { x: 120, y: 310, w: 140, h: 16 },
        { x: 540, y: 310, w: 140, h: 16 }
    ],
    paredes: [],
    spawn: { x: 80, y: 390 },
    salida: { x: 400, y: 40 }
});

const TIPOS = ['dummy', 'lancero', 'lanzarrocas', 'saltarin', 'guardian', 'capitan'];

function crearJefe(tipo, arena) {
    if (!TIPOS.includes(tipo)) throw new Error('jefe desconocido: ' + tipo);
    const a = arena || ARENA_PRUEBA;
    return {
        tipo, arena: a, x: 400, y: 390, vx: 0, vy: 0, dir: -1,
        fase: 1, vida: 3, activo: true, victoria: false, t: 0,
        aviso: 0, cooldown: 0
    };
}

// Lógica por tipo. El dummy no ataca: sirve para validar la integración.
function actualizarJefe(j, player, dt, solidAt) {
    if (!j.activo) return j;
    j.t += dt;
    if (j.tipo === 'dummy') return j;
    return j;
}

function tocaJefe(j, player) {
    if (!j.activo) return false;
    return Math.abs(player.x - j.x) < 46 && Math.abs(player.y - j.y) < 60;
}

function estadoJefe(j) {
    return { tipo: j.tipo, fase: j.fase, vida: j.vida, activa: j.activo, victoria: j.victoria, tiempo: j.t };
}

function solidAtArena(arena) {
    const a = arena || ARENA_PRUEBA;
    const rects = [a.suelo].concat(a.plataformas, a.paredes || []);
    return (x, y) => rects.some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
}

const api = { ARENA_PRUEBA, TIPOS, crearJefe, actualizarJefe, tocaJefe, estadoJefe, solidAtArena };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.Jefes = api;
