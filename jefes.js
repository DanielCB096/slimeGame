// Fase 0 de jefes (T0-01 y T0-02) + Jefe 1: Rey Lancero (T1-01, T1-03, T1-04, T1-05).
// Lógica pura sin DOM, probada con node --test. Envuelta en IIFE para no chocar con
// declaraciones globales de controller.js / sonido.js cuando se carga como <script>.
'use strict';
(() => {

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cerca = (a, b, eps = 1e-9) => a >= b - eps;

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

// T1-01: arena del Rey Lancero. Pinchos en las dos paredes laterales (x=0..38 y x=762..800).
const ARENA_LANCERO = Object.freeze({
    id: 'lancero',
    ancho: 800,
    alto: 450,
    suelo: { x: 0, y: 390, w: 800, h: 60 },
    plataformas: [],
    paredes: [],
    pinchos: [
        { x: 0, y: 300, w: 38, h: 90, lado: 'izq' },
        { x: 762, y: 300, w: 38, h: 90, lado: 'der' }
    ],
    patrulla: { min: 320, max: 480, centro: 400 },
    spawn: { x: 600, y: 390 },
    salida: { x: 400, y: 40 }
});

// Ajustes del Rey Lancero (T1-03/T1-04/T1-05 y pulido T1-12).
// T1-12: durante el aviso se coloca a AVISO_DIST del jugador (paso atrás si está
// demasiado cerca) para que el salto justo al empezar la embestida siempre funcione;
// la carga sube a 280 px/s (308 en fase 2) y la vuelta al centro a 130 px/s.
const CFG_LANCERO = Object.freeze({
    PATRULLA_VEL: 30,
    DISPARO_DIST: 520,
    AVISO: 0.6,
    AVISO_DIST: 125,         // distancia centro-a-centro al terminar el aviso
    AVISO_VEL: 260,          // velocidad a la que se coloca durante el aviso
    AVISO_MIN: 80,           // límites de la arena para colocarse (x)
    FINTA: 0.45,
    FINTA_PROB: 0.35,
    EMBESTIDA_VEL: 280,
    EMBESTIDA_FASE2: 1.10,   // +10 % desde la fase 2
    ESTRELLADO: 1.2,         // aturdido con estrellas sobre la corona
    REBOTE: 30, REBOTE_T: 0.25,
    ENOJO: 0.8,              // rugido de transición a la fase 2
    VUELVE_VEL: 130,
    VIDA: 5,
    FASE2_GOLPES: 3,         // al perder 3 de 5 puntos pasa a la fase 2
    HIT_W: 44, HIT_H: 42,    // hitbox de contacto anclada a los pies
    CONTACTO_MARGEN: 6
});

const TIPOS = ['dummy', 'lancero', 'lanzarrocas', 'saltarin', 'guardian', 'capitan'];

function crearJefe(tipo, arena) {
    if (!TIPOS.includes(tipo)) throw new Error('jefe desconocido: ' + tipo);
    let a = arena || ARENA_PRUEBA;
    if (tipo === 'lancero' && !(a.pinchos && a.pinchos.length && a.patrulla)) a = ARENA_LANCERO;
    const j = {
        tipo, arena: a, x: 400, y: a.suelo ? a.suelo.y : 390, vx: 0, vy: 0, dir: -1,
        fase: 1, vida: 3, vidaMax: 3, golpes: 0, activo: true, victoria: false, t: 0,
        aviso: 0, cooldown: 0, estado: 'patrulla', estadoT: 0,
        fintaSeguida: false, enojoHecho: false, velEmbestida: CFG_LANCERO.EMBESTIDA_VEL,
        objetivoX: 400, paso: 0, xChoque: 400, eventos: []
    };
    if (tipo === 'lancero') {
        j.vida = CFG_LANCERO.VIDA;
        j.vidaMax = CFG_LANCERO.VIDA;
        j.x = (a.patrulla && a.patrulla.centro) || 400;
        j.y = a.suelo.y;
        j.dir = -1;
        j.objetivoX = j.x;
    }
    return j;
}

function entrar(j, estado, evento) {
    j.estado = estado;
    j.estadoT = 0;
    if (evento) j.eventos.push({ tipo: evento });
}

// --- Rey Lancero (lógica pura) ----------------------------------------------
// Estados: patrulla → aviso(0.6) → embestida | finta(0.45, solo fase 2)
//          embestida → estrellado(1.2, rebote 30 px, +1 golpe)
//          estrellado → derrota (5º golpe) | enojo(0.8, 3er golpe) | vuelve
//          vuelve → patrulla
function actualizarLancero(j, player, dt, op) {
    const A = (j.arena && j.arena.pinchos && j.arena.pinchos.length) ? j.arena : ARENA_LANCERO;
    const pat = (A.patrulla) || ARENA_LANCERO.patrulla;
    const CFG = CFG_LANCERO;
    const rng = (op && typeof op.rng === 'function') ? op.rng : Math.random;
    const px = player ? player.x : j.x;
    const py = player ? player.y : j.y;
    const enSuelo = !player || player.onGround !== false;

    j.estadoT += dt;
    j.aviso = Math.max(0, j.aviso - dt);
    j.cooldown = Math.max(0, j.cooldown - dt);

    switch (j.estado) {
    case 'patrulla': {
        j.dir = px >= j.x ? 1 : -1;
        j.vx = j.dir * CFG.PATRULLA_VEL;
        j.x = clamp(j.x + j.vx * dt, pat.min, pat.max);
        if (enSuelo && j.cooldown <= 0 && Math.abs(px - j.x) <= CFG.DISPARO_DIST) {
            j.vx = 0;
            // T1-12: se coloca a AVISO_DIST del jugador (con paso atrás si está muy cerca)
            const topeDer = ((A && A.ancho) || 800) - CFG.AVISO_MIN;
            j.objetivoX = clamp(px - j.dir * CFG.AVISO_DIST, CFG.AVISO_MIN, topeDer);
            entrar(j, 'aviso', 'aviso');
        }
        break;
    }
    case 'aviso': {
        // se acerca/retrocede rascando el suelo hasta la distancia de carga justa
        const dxo = j.objetivoX - j.x;
        const paso = CFG.AVISO_VEL * dt;
        if (Math.abs(dxo) <= paso) { j.x = j.objetivoX; j.vx = 0; }
        else { j.vx = (dxo < 0 ? -1 : 1) * CFG.AVISO_VEL; j.x += j.vx * dt; }
        if (cerca(j.estadoT, CFG.AVISO)) {
            const puedeFinta = j.fase >= 2 && !j.fintaSeguida;
            if (puedeFinta && rng() < CFG.FINTA_PROB) {
                j.fintaSeguida = true;
                entrar(j, 'finta', 'finta');
            } else {
                j.fintaSeguida = false;
                j.velEmbestida = CFG.EMBESTIDA_VEL * (j.fase >= 2 ? CFG.EMBESTIDA_FASE2 : 1);
                entrar(j, 'embestida', 'embestida');
                j.eventos[j.eventos.length - 1].dir = j.dir;
            }
        }
        break;
    }
    case 'finta': {
        j.vx = 0;
        if (cerca(j.estadoT, CFG.FINTA)) { entrar(j, 'patrulla', null); j.cooldown = 0.2; }
        break;
    }
    case 'embestida': {
        j.vx = j.dir * j.velEmbestida;
        j.x += j.vx * dt;
        j.paso -= dt;
        if (j.paso <= 0) { j.paso = 0.15; j.eventos.push({ tipo: 'paso' }); }
        const pinchos = A.pinchos || ARENA_LANCERO.pinchos;
        const lado = j.dir < 0 ? 'izq' : 'der';
        const spike = pinchos.find((s) => s.lado === lado) || (j.dir < 0 ? pinchos[0] : pinchos[pinchos.length - 1]);
        const tope = j.dir < 0
            ? spike.x + spike.w + CFG.HIT_W / 2
            : spike.x - CFG.HIT_W / 2;
        if ((j.dir < 0 && j.x <= tope) || (j.dir > 0 && j.x >= tope)) {
            j.x = tope;
            j.xChoque = tope;
            j.vx = 0;
            j.golpes += 1;
            j.vida = Math.max(0, CFG.VIDA - j.golpes);
            entrar(j, 'estrellado', 'estrellada');
            j.eventos.push({ tipo: 'golpe', golpes: j.golpes, vida: j.vida, x: j.x, dir: j.dir });
        }
        break;
    }
    case 'estrellado': {
        // Rebote de 30 px hacia el centro en los primeros 0.25 s; luego quieto con estrellas.
        const tb = Math.min(1, j.estadoT / CFG.REBOTE_T);
        const ease = 1 - (1 - tb) * (1 - tb);
        j.x = j.xChoque - j.dir * CFG.REBOTE * ease;
        j.vx = 0;
        if (cerca(j.estadoT, CFG.ESTRELLADO)) {
            j.x = j.xChoque - j.dir * CFG.REBOTE;
            if (j.golpes >= CFG.VIDA) {
                entrar(j, 'derrota', 'derrota');
                j.victoria = true;
            } else if (!j.enojoHecho && j.golpes >= CFG.FASE2_GOLPES) {
                j.enojoHecho = true;
                j.fase = 2;
                entrar(j, 'enojo', 'enojo');
            } else {
                j.dir = j.x < pat.centro ? 1 : -1;
                entrar(j, 'vuelve', 'vuelve');
            }
        }
        break;
    }
    case 'enojo': {
        j.vx = 0;
        if (cerca(j.estadoT, CFG.ENOJO)) {
            j.dir = j.x < pat.centro ? 1 : -1;
            entrar(j, 'vuelve', 'vuelve');
        }
        break;
    }
    case 'vuelve': {
        j.vx = j.dir * CFG.VUELVE_VEL;
        j.x += j.vx * dt;
        if (j.x >= pat.min && j.x <= pat.max) {
            j.x = clamp(j.x, pat.min, pat.max);
            j.vx = 0;
            entrar(j, 'patrulla', null);
            j.cooldown = 0.2;
        } else if ((j.dir > 0 && j.x > pat.max) || (j.dir < 0 && j.x < pat.min)) {
            j.x = clamp(j.x, pat.min, pat.max);
            j.vx = 0;
            entrar(j, 'patrulla', null);
            j.cooldown = 0.2;
        }
        break;
    }
    case 'derrota': {
        j.vx = 0;
        j.victoria = true;
        break;
    }
    default:
        break;
    }
    return j;
}

// Lógica por tipo. El dummy no ataca: sirve para validar la integración.
function actualizarJefe(j, player, dt, solidAt, opciones) {
    j.eventos = [];
    if (!j.activo) return j;
    j.t += dt;
    if (j.tipo === 'dummy') return j;
    if (j.tipo === 'lancero') return actualizarLancero(j, player, dt, opciones || {});
    return j;
}

// Contacto con el cuerpo del jefe. Hitbox 44x42 anclada a sus pies.
// Durante estrellado, enojo, vuelve y derrota el rey no daña (T1-05).
const ESTADOS_INOFENSIVOS = ['estrellado', 'enojo', 'vuelve', 'derrota'];
function tocaJefe(j, player) {
    if (!j.activo) return false;
    if (j.tipo === 'lancero' && ESTADOS_INOFENSIVOS.includes(j.estado)) return false;
    const CFG = CFG_LANCERO;
    return Math.abs(player.x - j.x) <= CFG.HIT_W / 2
        && player.y <= j.y + CFG.CONTACTO_MARGEN
        && player.y > j.y - CFG.HIT_H;
}

// Pinchos laterales de la arena: dañan al jugador si entra en su zona (T1-05).
function tocaPinchos(arena, x, y) {
    const a = arena || ARENA_PRUEBA;
    return (a.pinchos || []).some((s) => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h + 10);
}

function estadoJefe(j) {
    return { tipo: j.tipo, fase: j.fase, vida: j.vida, activa: j.activo, victoria: j.victoria, tiempo: j.t };
}

function infoJefe(j) {
    return {
        tipo: j.tipo, estado: j.estado || null, fase: j.fase, vida: j.vida, vidaMax: j.vidaMax || 3,
        golpes: j.golpes || 0, dir: j.dir, victoria: j.victoria, activo: j.activo, tiempo: j.t
    };
}

function solidAtArena(arena) {
    const a = arena || ARENA_PRUEBA;
    const rects = [a.suelo].concat(a.plataformas || [], a.paredes || []);
    return (x, y) => rects.some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
}

const api = {
    ARENA_PRUEBA, ARENA_LANCERO, CFG_LANCERO, TIPOS, ESTADOS_INOFENSIVOS,
    crearJefe, actualizarJefe, tocaJefe, tocaPinchos, estadoJefe, infoJefe, solidAtArena
};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.Jefes = api;

})();
