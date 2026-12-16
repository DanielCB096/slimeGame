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

// T2-01: arena de La Madre Lanzarrocas. Plataforma alta inalcanzable y dos pilares de 4 golpes.
const ARENA_LANZARROCAS = Object.freeze({
    id: 'lanzarrocas',
    ancho: 800,
    alto: 450,
    suelo: { x: 0, y: 390, w: 800, h: 60 },
    plataformaMadre: { x: 300, y: 120, w: 440, h: 18 },
    pilares: [
        { id: 'izq', x: 430, y: 138, w: 24, h: 252, vida: 4 },
        { id: 'der', x: 610, y: 138, w: 24, h: 252, vida: 4 }
    ],
    plataformas: [],
    paredes: [],
    spawn: { x: 100, y: 390 },
    salida: { x: 400, y: 40 }
});

// Ajustes de La Madre Lanzarrocas (Jefe 2). Ciclo reposo -> apunta -> lanza -> recupera.
const CFG_LANZARROCAS = Object.freeze({
    X_MADRE: 520, Y_MADRE: 120,
    REPOSO: 0.6, REPOSO_2: 0.3,
    APUNTA: 0.8, APUNTA_2: 0.55,
    LANZA: 0.3,
    RECUPERA: 0.5, RECUPERA_2: 0.35,
    ENOJO: 0.7,
    DERROTA: 2.0,
    VUELO: 0.85, ROCA_GRAV: 720,
    ROCA_RODAJE: 195, ROCA_RADIO: 22,
    ATERRIZA: 0.15,
    PILAR_VIDA: 4,
    SOMBRA_MARGEN: 40,
    HIT_ALTO: 34,        // alto de la roca rodando: saltarla por encima libra el golpe
    CHOQUE_X: 22,        // semiancho de choque contra el jugador
    CAIDA_X: 16          // semiancho de la roca en vuelo
});

// T3-01: arena de El Saltarín Mayor. Techo con tramos de pinchos y huecos lisos seguros.
const ARENA_SALTARIN = Object.freeze({
    id: 'saltarin',
    ancho: 800,
    alto: 450,
    suelo: { x: 0, y: 390, w: 800, h: 60 },
    techoY: 34,
    techoPinchos: [
        { x0: 100, x1: 290 },
        { x0: 370, x1: 520 },
        { x0: 600, x1: 760 }
    ],
    plataformas: [], paredes: [],
    spawn: { x: 100, y: 390 },
    salida: { x: 400, y: 40 }
});

// Ajustes de El Saltarín Mayor (Jefe 3): copia tus saltos; la altura crece con n (máx. 5).
const CFG_SALTARIN = Object.freeze({
    VEL: 55, PARADA: 40,            // sigue al jugador a 55 px/s y se para a 40 px (fuera del contacto)
    ALTURAS: [90, 140, 190, 240, 300],
    GRAVEDAD: 900,
    ALTO_CABEZA: 62,                 // desde los pies a la coronilla (para tocar el techo en y=34)
    ATERRIZA: 0.25,
    PINCHADO: 1.2, COLGADO: 0.6,
    DERROTA: 1.8,
    VIDAS: 3,                        // 3 pinchazos y cae
    CONTACTO_X: 30, CONTACTO_ALTO: 62
});

// T4-01: arena vertical de El Guardián del Ácido (sin suelo continuo; 12 repisas y 3 válvulas).
// Plataformas validadas con la física del slime: desde el inicio se alcanzan P1..P11 y las 3 válvulas.
const ARENA_GUARDIAN = Object.freeze({
    id: 'guardian',
    ancho: 800, alto: 450,
    suelo: null,
    plataformas: [
        { x: 40, y: 390, w: 130, h: 16, nombre: 'inicio' },
        { x: 220, y: 345, w: 110, h: 16, nombre: 'P1' },
        { x: 380, y: 300, w: 110, h: 16, nombre: 'P2' },
        { x: 220, y: 255, w: 110, h: 16, nombre: 'P3' },
        { x: 40, y: 210, w: 120, h: 16, nombre: 'P4' },
        { x: 380, y: 245, w: 120, h: 16, nombre: 'P5' },
        { x: 560, y: 300, w: 120, h: 16, nombre: 'P6' },
        { x: 690, y: 240, w: 100, h: 16, nombre: 'P7' },
        { x: 560, y: 185, w: 120, h: 16, nombre: 'P8' },
        { x: 420, y: 150, w: 140, h: 16, nombre: 'P9' },
        { x: 220, y: 108, w: 140, h: 16, nombre: 'P10' },
        { x: 580, y: 100, w: 140, h: 16, nombre: 'P11' }
    ],
    valvulas: [{ x: 100, y: 210 }, { x: 740, y: 240 }, { x: 290, y: 108 }],
    paredes: [],
    spawn: { x: 90, y: 390 }
});

// Ajustes de El Guardián del Ácido (Jefe 4): el ácido sube 9 px/s hasta 20; cada válvula lo baja 75 px en 0.8 s.
const CFG_GUARDIAN = Object.freeze({
    VIDAS: 3,
    ACIDO_INI: 420,
    ACIDO_TOPE: 20,
    ACIDO_VEL: 9,
    VALVULA_BAJA: 75,
    VALVULA_TIEMPO: 0.8,
    DRENAJE_Y: 470,
    DRENAJE_TIEMPO: 1.8,
    ACIDO_MARGEN: 4,         // toca el ácido si los pies bajan de acidY - 4
    VALVULA_ANCHO: 24,       // solapamiento horizontal para activar una válvula
    VALVULA_VENTANA: 8,      // se acepta desde 8 px por encima del borde de la válvula...
    VALVULA_ALTO: 16         // ...hasta 16 px por debajo (cayendo: vy > 0)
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

// T5-01: arena de El Capitán Cerbatana. Sala de escalada: suelo, dos plataformas de avance,
// pared de madera a la derecha (donde se clavan los dardos escalón) y la plataforma alta del Capitán.
const ARENA_CAPITAN = Object.freeze({
    id: 'capitan',
    ancho: 800, alto: 450,
    suelo: { x: 0, y: 390, w: 800, h: 60 },
    plataformas: [
        { x: 390, y: 282, w: 150, h: 14, nombre: 'nivel1' },
        { x: 320, y: 228, w: 160, h: 14, nombre: 'nivel2' }
    ],
    paredMadera: { x: 620, y: 110, w: 80, h: 280 },
    plataformaCapitan: { x: 700, y: 110, w: 100, h: 14 },
    paredes: [],
    spawn: { x: 80, y: 390 },
    // zona de salida sobre la plataforma alta (pies entre y=180 y 232, x entre 340 y 470)
    salida: { x: 340, y: 180, w: 130, h: 48 },
    xCapitan: 710, yCapitan: 110
});

// Ajustes de El Capitán Cerbatana (Jefe 5): ciclo de 10 s activo + 3 s «Sin aire» + 0,5 s recupera.
const CFG_CAPITAN = Object.freeze({
    CICLO: 10.0,
    SIN_AIRE: 3.0,
    RECUPERA: 0.5,
    DERROTA: 2.0,
    AVANCES: 3,
    AGENDA: [
        { t: 0.0, tipo: 'rafaga' },
        { t: 2.8, tipo: 'doble' },
        { t: 6.2, tipo: 'rafaga' },
        { t: 8.0, tipo: 'escalon' }
    ],
    DUR_RAFAGA: 1.4, DUR_DOBLE: 2.2, DUR_ESCALON: 1.6,
    RAFAGA_N: 5, RAFAGA_SEP: 0.16, RAFAGA_INI: 0.1,
    DOBLE_N: 5, DOBLE_SEP: 0.18, DOBLE_INI: 0.1, DOBLE_TANDA: 1.1,
    ESCALON_N: 4, ESCALON_SEP: 0.14, ESCALON_INI: 0.05,
    ESCALON_VUELO: 0.22, ESCALON_DURACION: 6.0, ESCALON_AVISO: 1.5,
    ESCALON_ANCHO: 28, ESCALON_ALTO: 8,
    // superficies (pies) de los escalones sobre la pared: el de 338 es el primer escalón de la ruta;
    // los demás quedan por encima del arco del salto desde él (no estorban)
    ESCALON_ALTURAS: [338, 258, 178, 118],
    BOCA_X: 614,
    DARDO_VEL: 250,
    DARDO_RADIO_X: 12,
    DARDO_ALTO_JUG: 38, DARDO_ALTO_AGACHADO: 16,
    DARDO_Y_NORMAL: 19,        // altura del dardo normal sobre los pies (el slime aplastado pasa por debajo)
    DARDO_Y_ALTO: 34,          // ráfaga doble: banda alta (cabeza) -> se esquiva aplastándose
    DARDO_Y_BAJO: 4,           // ráfaga doble: banda baja (suelo) -> se esquiva saltando
    DARDO_MIN_Y: 14, DARDO_MAX_Y: 386,
    CONTACTO_X: 42, CONTACTO_ALTO: 86
});

const TIPOS = ['dummy', 'lancero', 'lanzarrocas', 'saltarin', 'guardian', 'capitan'];

function crearJefe(tipo, arena) {
    if (!TIPOS.includes(tipo)) throw new Error('jefe desconocido: ' + tipo);
    let a = arena || ARENA_PRUEBA;
    if (tipo === 'lancero' && !(a.pinchos && a.pinchos.length && a.patrulla)) a = ARENA_LANCERO;
    if (tipo === 'lanzarrocas' && !(a.pilares && a.pilares.length && a.plataformaMadre)) a = ARENA_LANZARROCAS;
    if (tipo === 'saltarin' && !(a.techoPinchos && a.suelo)) a = ARENA_SALTARIN;
    if (tipo === 'guardian' && !(a.plataformas && a.plataformas.length && a.valvulas && a.valvulas.length)) a = ARENA_GUARDIAN;
    if (tipo === 'capitan' && !(a.paredMadera && a.plataformaCapitan && a.salida)) a = ARENA_CAPITAN;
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
    } else if (tipo === 'lanzarrocas') {
        j.pilares = a.pilares.map((pl) => ({ ...pl, vida: pl.vida || CFG_LANZARROCAS.PILAR_VIDA, vidaMax: pl.vida || CFG_LANZARROCAS.PILAR_VIDA }));
        j.vidaMax = j.pilares.reduce((s, pl) => s + pl.vida, 0);
        j.vida = j.vidaMax;
        j.golpes = 0;
        j.x = CFG_LANZARROCAS.X_MADRE;
        j.y = a.plataformaMadre ? a.plataformaMadre.y : CFG_LANZARROCAS.Y_MADRE;
        j.dir = 1;
        j.estado = 'reposo';
        j.estadoT = 0;
        j.sombraX = a.spawn ? a.spawn.x : 100;
        j.rocas = [];
        j.enojoAnunciado = false;
        j.fase = 1;
    } else if (tipo === 'saltarin') {
        j.vida = CFG_SALTARIN.VIDAS;
        j.vidaMax = CFG_SALTARIN.VIDAS;
        j.pinchazos = 0; j.golpes = 0;
        j.n = 0;                       // saltos copiados seguidos (define la altura)
        j.vy = 0;
        j.x = 480; j.y = a.suelo.y;
        j.estado = 'sigue'; j.estadoT = 0;
        j.dir = -1;
        j.prevSuelo = null;
    } else if (tipo === 'guardian') {
        j.vida = CFG_GUARDIAN.VIDAS;
        j.vidaMax = CFG_GUARDIAN.VIDAS;
        j.prensadas = 0; j.golpes = 0;
        j.fase = 1;
        j.estado = 'amenaza';
        j.acidY = CFG_GUARDIAN.ACIDO_INI;
        j.acidTarget = null; j.acidVel = 0;
        j.derrotaT = 0;
        j.victoria = false;
        j.x = 400; j.y = 448;
        j.dir = 1;
        j.valvulas = (a.valvulas || ARENA_GUARDIAN.valvulas).map((v) => ({ x: v.x, y: v.y, estado: 'cerrada', t: 0 }));
    } else if (tipo === 'capitan') {
        j.x = a.xCapitan != null ? a.xCapitan : 710;
        j.y = a.yCapitan != null ? a.yCapitan : 110;
        j.dir = -1;
        j.estado = 'guardia'; j.estadoT = 0;
        j.cicloT = 0; j.agendaIdx = 0;
        j.vida = CFG_CAPITAN.AVANCES; j.vidaMax = CFG_CAPITAN.AVANCES;
        j.golpes = 0; j.avances = 0;
        j.dardos = []; j.escalones = [];
        j.disparos = 0;
        j.enSalida = false;
        j.derrotaT = 0;
        j.solidoBase = solidAtArena(a);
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

// --- La Madre Lanzarrocas (lógica pura, Jefe 2) -----------------------------
// Elige la dirección de rodadura hacia el pilar vivo más cercano a la roca;
// si hay empate, hacia el más cercano al centro de la arena.
function direccionPilar(j, rocaX) {
    const A = j.arena || ARENA_LANZARROCAS;
    const centro = (A.ancho || 800) / 2;
    const vivos = (j.pilares || []).filter((pl) => pl.vida > 0);
    if (!vivos.length) return rocaX < centro ? 1 : -1;
    let mejor = null, mejorD = Infinity, mejorC = Infinity;
    for (const pl of vivos) {
        const cx = pl.x + pl.w / 2;
        const d = Math.abs(cx - rocaX);
        const dc = Math.abs(cx - centro);
        if (d < mejorD - 1e-9 || (Math.abs(d - mejorD) <= 1e-9 && dc < mejorC - 1e-9)) {
            mejor = pl; mejorD = d; mejorC = dc;
        }
    }
    const cx = mejor.x + mejor.w / 2;
    if (Math.abs(cx - rocaX) < 1e-9) return cx >= centro ? -1 : 1;
    return cx > rocaX ? 1 : -1;
}

function lanzarRocaMadre(j, sueloY) {
    const CFG = CFG_LANZARROCAS;
    const A = j.arena || ARENA_LANZARROCAS;
    const ancho = A.ancho || 800;
    const x0 = j.x, y0 = j.y - 34;
    const tx = clamp(j.sombraX, CFG.SOMBRA_MARGEN, ancho - CFG.SOMBRA_MARGEN);
    const ty = sueloY - 20;
    const T = CFG.VUELO;
    const vx = (tx - x0) / T;
    const vy = (ty - y0 - 0.5 * CFG.ROCA_GRAV * T * T) / T;
    j.rocas.push({
        x: x0, y: y0, vx, vy, targetX: tx, targetY: ty, T, t: 0,
        estado: 'vuelo', timer: 0, dir: 1, rot: 0, alive: true, paso: 0
    });
}

function actualizarLanzarrocas(j, player, dt) {
    const CFG = CFG_LANZARROCAS;
    const A = (j.arena && j.arena.pilares) ? j.arena : ARENA_LANZARROCAS;
    const sueloY = A.suelo ? A.suelo.y : 390;
    const ancho = A.ancho || 800;
    const px = player ? player.x : j.sombraX;
    const fase2 = j.fase >= 2;
    const durReposo = fase2 ? CFG.REPOSO_2 : CFG.REPOSO;
    const durApunta = fase2 ? CFG.APUNTA_2 : CFG.APUNTA;
    const durRecupera = fase2 ? CFG.RECUPERA_2 : CFG.RECUPERA;

    j.estadoT += dt;

    switch (j.estado) {
    case 'reposo':
        if (cerca(j.estadoT, durReposo)) {
            j.sombraX = clamp(px, CFG.SOMBRA_MARGEN, ancho - CFG.SOMBRA_MARGEN);
            entrar(j, 'apunta', 'madreApunta');
        }
        break;
    case 'apunta':
        // la sombra del objetivo sigue al jugador mientras apunta
        j.sombraX = clamp(px, CFG.SOMBRA_MARGEN, ancho - CFG.SOMBRA_MARGEN);
        j.dir = j.sombraX >= j.x ? 1 : -1;
        if (cerca(j.estadoT, durApunta)) {
            lanzarRocaMadre(j, sueloY);
            entrar(j, 'lanza', 'madreLanza');
        }
        break;
    case 'lanza':
        if (cerca(j.estadoT, CFG.LANZA)) entrar(j, 'recupera', null);
        break;
    case 'recupera':
        if (cerca(j.estadoT, durRecupera)) {
            if (fase2 && !j.enojoAnunciado) {
                j.enojoAnunciado = true;
                entrar(j, 'enojo', 'madreEnojo');
            } else {
                entrar(j, 'reposo', null);
            }
        }
        break;
    case 'enojo':
        if (cerca(j.estadoT, CFG.ENOJO)) entrar(j, 'reposo', null);
        break;
    case 'derrota':
        // el puente se inclina y ella cae: la victoria se marca al terminar la animación
        if (cerca(j.estadoT, CFG.DERROTA)) j.victoria = true;
        break;
    default:
        break;
    }

    // Rocas gigantes: parabola -> aterrizaje -> rodadura hacia un pilar -> choque
    for (const r of j.rocas) {
        if (!r.alive) continue;
        if (r.estado === 'vuelo') {
            r.t += dt;
            r.vy += CFG.ROCA_GRAV * dt;
            r.x += r.vx * dt;
            r.y += r.vy * dt;
            r.rot += 6 * dt;
            if (r.t >= r.T) {
                r.x = clamp(r.targetX, 20, ancho - 20);
                r.y = sueloY - 20;
                r.vx = 0; r.vy = 0;
                r.estado = 'aterriza';
                r.timer = CFG.ATERRIZA;
                r.dir = direccionPilar(j, r.x);
                j.eventos.push({ tipo: 'rocaCae', x: r.x, y: sueloY });
            }
        } else if (r.estado === 'aterriza') {
            r.timer -= dt;
            if (r.timer <= 0) {
                r.estado = 'rueda';
                r.vx = r.dir * CFG.ROCA_RODAJE;
                r.paso = 0;
            }
        } else if (r.estado === 'rueda') {
            r.x += r.dir * CFG.ROCA_RODAJE * dt;
            r.rot += r.dir * 7 * dt;
            r.paso += Math.abs(CFG.ROCA_RODAJE * dt);
            if (r.paso >= 46) { r.paso = 0; j.eventos.push({ tipo: 'rocaRueda', x: r.x }); }
            for (const pl of j.pilares) {
                if (pl.vida <= 0) continue;
                const cx = pl.x + pl.w / 2;
                if (Math.abs(r.x - cx) <= pl.w / 2 + CFG.ROCA_RADIO) {
                    pl.vida = Math.max(0, pl.vida - 1);
                    r.alive = false;
                    j.vida = j.pilares.reduce((s, p2) => s + p2.vida, 0);
                    j.golpes = j.vidaMax - j.vida;
                    j.eventos.push({ tipo: 'pilarGolpe', pilar: pl.id, vida: pl.vida, x: cx, y: sueloY - 50 });
                    if (pl.vida <= 0) {
                        j.eventos.push({ tipo: 'pilarCae', pilar: pl.id, x: cx, y: 300 });
                        if (j.vida <= 0) {
                            entrar(j, 'derrota', 'puenteCae');
                        } else if (j.fase === 1) {
                            j.fase = 2;
                            j.enojoHecho = true;
                        }
                    }
                    break;
                }
            }
            if (r.alive && (r.x < -50 || r.x > ancho + 50)) r.alive = false;
        }
    }
    j.rocas = j.rocas.filter((r) => r.alive);
    return j;
}

// Devuelve la roca que toca al jugador (o null). Sirve para saber dirección de retroceso.
function tocaRoca(j, player) {
    if (!j || j.tipo !== 'lanzarrocas' || !j.activo || j.estado === 'derrota') return null;
    const A = (j.arena && j.arena.suelo) ? j.arena : ARENA_LANZARROCAS;
    const sueloY = A.suelo ? A.suelo.y : 390;
    const CFG = CFG_LANZARROCAS;
    for (const r of (j.rocas || [])) {
        if (!r.alive) continue;
        if (r.estado === 'rueda') {
            if (Math.abs(player.x - r.x) <= CFG.CHOQUE_X && player.y > sueloY - CFG.HIT_ALTO && player.y <= sueloY + 4) return r;
        } else if (r.estado === 'vuelo') {
            if (Math.abs(player.x - r.x) <= CFG.CAIDA_X && player.y > r.y - 16 && player.y - 34 < r.y + 14) return r;
        }
    }
    return null;
}

// --- El Saltarín Mayor (lógica pura, Jefe 3) --------------------------------
// Copia cada salto del jugador (suelo -> aire con vy < 0) mientras está en `sigue`.
// La altura crece con n: 90, 140, 190, 240 y 300 px (máx. 5). Si la coronilla entra
// en un tramo de pinchos del techo se queda pinchado; si llega a un hueco liso, solo bonk.
function enTramoPinchos(A, x) {
    return (A.techoPinchos || []).some((z) => x >= z.x0 && x <= z.x1);
}

function actualizarSaltarin(j, player, dt) {
    const CFG = CFG_SALTARIN;
    const A = (j.arena && j.arena.techoPinchos) ? j.arena : ARENA_SALTARIN;
    const sueloY = A.suelo ? A.suelo.y : 390;
    const techoY = A.techoY == null ? 34 : A.techoY;
    const ancho = A.ancho || 800;
    const px = player ? player.x : j.x;

    if (j.prevSuelo === null || j.prevSuelo === undefined) j.prevSuelo = player ? Boolean(player.onGround) : true;
    const saltoJugador = Boolean(j.prevSuelo && player && !player.onGround && player.vy < 0);
    j.prevSuelo = player ? Boolean(player.onGround) : j.prevSuelo;

    j.estadoT += dt;

    const pinchar = (yContacto) => {
        j.y = yContacto; j.vy = 0;
        j.pinchazos += 1;
        j.vida = Math.max(0, CFG.VIDAS - j.pinchazos);
        j.golpes = j.pinchazos;
        entrar(j, 'pinchado', 'mayorPinchado');
        const ev = j.eventos[j.eventos.length - 1];
        ev.golpes = j.pinchazos; ev.x = j.x; ev.y = techoY;
    };
    const bonk = () => {
        j.y = techoY + CFG.ALTO_CABEZA; j.vy = 0;
        entrar(j, 'cae', 'mayorBonk');
        j.eventos[j.eventos.length - 1].x = j.x;
    };

    switch (j.estado) {
    case 'sigue': {
        j.dir = px >= j.x ? 1 : -1;
        const dist = Math.abs(px - j.x);
        if (dist > CFG.PARADA) j.x = clamp(j.x + j.dir * Math.min(CFG.VEL * dt, dist - CFG.PARADA), CFG.CONTACTO_X, ancho - CFG.CONTACTO_X);
        if (saltoJugador) {
            j.n = Math.min(CFG.ALTURAS.length, j.n + 1);
            const h = CFG.ALTURAS[j.n - 1];
            j.vy = -Math.sqrt(2 * CFG.GRAVEDAD * h);
            entrar(j, 'salta', 'mayorSalta');
            const ev = j.eventos[j.eventos.length - 1];
            ev.n = j.n; ev.altura = h; ev.x = j.x;
        }
        break;
    }
    case 'salta': {
        // integración exacta (y(t+dt) = y + vy*dt + g*dt²/2) para que la altura sea la pedida
        j.y += j.vy * dt + 0.5 * CFG.GRAVEDAD * dt * dt;
        j.vy += CFG.GRAVEDAD * dt;
        if (j.y - CFG.ALTO_CABEZA <= techoY) {
            if (enTramoPinchos(A, j.x)) pinchar(techoY + CFG.ALTO_CABEZA);
            else bonk();
            break;
        }
        if (j.vy >= 0) { entrar(j, 'cae', 'mayorCae'); j.eventos[j.eventos.length - 1].x = j.x; }
        break;
    }
    case 'cae': {
        j.y += j.vy * dt + 0.5 * CFG.GRAVEDAD * dt * dt;
        j.vy += CFG.GRAVEDAD * dt;
        if (j.y - CFG.ALTO_CABEZA <= techoY) {
            if (enTramoPinchos(A, j.x)) { pinchar(techoY + CFG.ALTO_CABEZA); break; }
            j.y = techoY + CFG.ALTO_CABEZA; j.vy = 0;
        }
        if (j.y >= sueloY) {
            j.y = sueloY; j.vy = 0;
            entrar(j, 'aterriza', 'mayorAterriza');
            j.eventos[j.eventos.length - 1].x = j.x;
        }
        break;
    }
    case 'aterriza':
        if (cerca(j.estadoT, CFG.ATERRIZA)) entrar(j, 'sigue', null);
        break;
    case 'pinchado': {
        // colgado de los pinchos un instante; después se suelta y cae al suelo
        if (j.estadoT > CFG.COLGADO) {
            j.y = Math.min(sueloY, j.y + j.vy * dt + 0.5 * CFG.GRAVEDAD * dt * dt);
            j.vy += CFG.GRAVEDAD * dt;
        } else j.vy = 0;
        if (cerca(j.estadoT, CFG.PINCHADO)) {
            j.y = sueloY; j.vy = 0; j.n = 0;
            if (j.pinchazos >= CFG.VIDAS) {
                entrar(j, 'derrota', 'mayorDerrota');
                j.eventos[j.eventos.length - 1].x = j.x;
            } else {
                entrar(j, 'sigue', 'mayorAturdido');
            }
        }
        break;
    }
    case 'derrota':
        j.y = sueloY; j.vy = 0;
        if (cerca(j.estadoT, CFG.DERROTA)) j.victoria = true;
        break;
    default:
        break;
    }
    return j;
}

// --- El Guardián del Ácido (lógica pura, Jefe 4) -----------------------------
// El ácido sube 9 px/s hasta y=20. Las 3 válvulas se activan solo cayendo encima desde arriba
// (vy > 0). Cada una de las dos primeras baja el ácido 75 px en 0.8 s y debilita al Guardián;
// la tercera lo drena todo (hasta y=470 en 1.8 s) y lo derrota.
function actualizarGuardian(j, player, dt) {
    const CFG = CFG_GUARDIAN;
    if (j.victoria) return j;
    // 1) válvulas: solo cayendo encima desde arriba
    if (player && j.valvulas) {
        for (const v of j.valvulas) {
            if (v.estado !== 'cerrada') continue;
            if (!(player.vy > 0)) continue;
            if (Math.abs(player.x - v.x) > CFG.VALVULA_ANCHO) continue;
            if (player.y < v.y - CFG.VALVULA_VENTANA || player.y > v.y + CFG.VALVULA_ALTO) continue;
            v.estado = 'prensa'; v.t = 0;
            j.prensadas += 1;
            j.vida = Math.max(0, CFG.VIDAS - j.prensadas);
            j.golpes = j.prensadas;
            j.eventos.push({ tipo: 'valvulaPrensa', paso: j.prensadas, x: v.x, y: v.y });
            if (j.prensadas >= CFG.VIDAS) {
                j.fase = 4; j.estado = 'derrota'; j.derrotaT = 0;
                j.acidTarget = CFG.DRENAJE_Y;
                j.acidVel = Math.max(1, (CFG.DRENAJE_Y - j.acidY) / CFG.DRENAJE_TIEMPO);
            } else {
                j.fase = 1 + j.prensadas;
                j.estado = j.prensadas === 1 ? 'debilitado_1' : 'debilitado_2';
                j.acidTarget = Math.min(CFG.DRENAJE_Y, j.acidY + CFG.VALVULA_BAJA);
                j.acidVel = Math.max(1, (j.acidTarget - j.acidY) / CFG.VALVULA_TIEMPO);
            }
        }
    }
    for (const v of (j.valvulas || [])) if (v.estado === 'prensa') v.t += dt;
    // 2) nivel del ácido
    if (j.estado === 'derrota') {
        j.derrotaT += dt;
        if (j.acidTarget != null) {
            j.acidY = Math.min(j.acidTarget, j.acidY + j.acidVel * dt);
            if (j.acidY >= j.acidTarget) j.acidTarget = null;
        }
        if (j.derrotaT >= CFG.DRENAJE_TIEMPO && (j.acidTarget === null || j.acidY >= CFG.DRENAJE_Y - 0.01)) {
            j.acidY = CFG.DRENAJE_Y; j.acidTarget = null;
            if (!j.victoria) { j.victoria = true; j.eventos.push({ tipo: 'guardianDerrota', x: 400, y: 440 }); }
        }
        return j;
    }
    if (j.acidTarget != null) {
        // bajada suave tras prensar una válvula (0.8 s)
        j.acidY = Math.min(j.acidTarget, j.acidY + j.acidVel * dt);
        if (j.acidY >= j.acidTarget) { j.acidTarget = null; j.acidVel = 0; }
    } else {
        j.acidY = Math.max(CFG.ACIDO_TOPE, j.acidY - CFG.ACIDO_VEL * dt);
    }
    return j;
}

// El ácido toca al jugador si sus pies bajan de acidY - 4.
function tocaAcido(j, player) {
    return Boolean(player) && j.acidY != null && player.y > j.acidY - CFG_GUARDIAN.ACIDO_MARGEN;
}

// --- El Capitán Cerbatana (lógica pura, Jefe 5) -------------------------------
// Ciclo de 10 s activo (agenda: ráfaga 0 s, doble 2.8 s, ráfaga 6.2 s, escalón 8 s)
// -> «Sin aire» 3 s sin disparar -> recupera 0.5 s -> nuevo ciclo.
// Al llegar a la zona de salida sobre la plataforma alta se suma un avance; a los 3 se derrota.
function crearDardoCapitan(j, player, tipo) {
    const CFG = CFG_CAPITAN;
    const py = player && player.y != null ? player.y : 390;
    const pyDoble = j.dobleBaseY != null ? j.dobleBaseY : py;
    let y;
    if (tipo === 'alto') y = pyDoble - CFG.DARDO_Y_ALTO;
    else if (tipo === 'bajo') y = pyDoble - CFG.DARDO_Y_BAJO;
    else y = py - CFG.DARDO_Y_NORMAL;
    y = clamp(y, CFG.DARDO_MIN_Y, CFG.DARDO_MAX_Y);
    return { x: CFG.BOCA_X, y, vx: -CFG.DARDO_VEL, tipo, alive: true };
}

function crearEscalonCapitan(j, altura) {
    const CFG = CFG_CAPITAN;
    const A = j.arena || ARENA_CAPITAN;
    const pared = A.paredMadera || ARENA_CAPITAN.paredMadera;
    return {
        x: pared.x - CFG.ESCALON_ANCHO, y: altura, w: CFG.ESCALON_ANCHO, h: CFG.ESCALON_ALTO,
        estado: 'vuelo', t: 0, vida: 0, aviso: false,
        x0: (j.x || 710) - 34, y0: (j.y || 110) - 40
    };
}

function actualizarCapitan(j, player, dt) {
    const CFG = CFG_CAPITAN;
    const A = j.arena || ARENA_CAPITAN;
    const base = j.solidoBase || solidAtArena(A);

    // 1) dardos normales en vuelo (colisionan con los sólidos de la arena)
    for (const d of j.dardos) {
        if (!d.alive) continue;
        d.x += d.vx * dt;
        if (d.x < -40) { d.alive = false; continue; }
        if (base(d.x - 8, d.y)) { d.alive = false; d.impacto = true; }
    }
    j.dardos = j.dardos.filter((d) => d.alive);

    // 2) dardos escalón: vuelo -> clavados 6 s -> aviso últimos 1.5 s -> desaparecen
    for (const e of (j.escalones || [])) {
        if (e.estado === 'vuelo') {
            e.t += dt;
            if (e.t >= CFG.ESCALON_VUELO) {
                e.estado = 'clavado'; e.t = 0; e.vida = CFG.ESCALON_DURACION;
                j.eventos.push({ tipo: 'escalonClava', x: e.x + e.w / 2, y: e.y + e.h / 2 });
            }
        } else if (e.estado === 'clavado') {
            e.vida -= dt;
            if (!e.aviso && e.vida <= CFG.ESCALON_AVISO) {
                e.aviso = true;
                j.eventos.push({ tipo: 'dardoEscalonAviso', x: e.x + e.w / 2, y: e.y + e.h / 2 });
            }
            if (e.vida <= 0) {
                e.estado = 'roto';
                j.eventos.push({ tipo: 'dardoEscalonRoto', x: e.x + e.w / 2, y: e.y + e.h / 2 });
            }
        }
    }
    j.escalones = (j.escalones || []).filter((e) => e.estado !== 'roto');

    // 3) derrota: se desploma y a los 2 s queda vencido
    if (j.estado === 'derrota') {
        j.derrotaT += dt;
        if (j.derrotaT >= CFG.DERROTA && !j.victoria) j.victoria = true;
        return j;
    }

    // 4) estados del ciclo
    if (j.estado === 'sinAire') {
        j.estadoT += dt;
        if (j.estadoT >= CFG.SIN_AIRE) {
            j.estado = 'recupera'; j.estadoT = 0;
            j.eventos.push({ tipo: 'capitanRecupera' });
        }
    } else if (j.estado === 'recupera') {
        j.estadoT += dt;
        if (j.estadoT >= CFG.RECUPERA) {
            j.estado = 'guardia'; j.estadoT = 0;
            j.cicloT = 0; j.agendaIdx = 0; j.disparos = 0;
        }
    } else {
        // ciclo activo: guardia / rafaga / doble / escalon
        j.cicloT += dt;
        if (j.cicloT >= CFG.CICLO) {
            j.estado = 'sinAire'; j.estadoT = 0;
            j.dardos = []; // deja de disparar; los escalones clavados siguen su cuenta atrás
            j.eventos.push({ tipo: 'capitanSinAire' });
        } else {
            if (j.estado === 'guardia') {
                const ag = CFG.AGENDA[j.agendaIdx];
                if (ag && j.cicloT >= ag.t) {
                    j.agendaIdx += 1;
                    j.estado = ag.tipo; j.estadoT = 0; j.disparos = 0;
                    if (ag.tipo === 'rafaga') j.eventos.push({ tipo: 'capitanRafaga' });
                    else if (ag.tipo === 'doble') {
                        // la ráfaga doble fija su banda alta/baja con la altura del slime al empezar
                        j.dobleBaseY = player && player.y != null ? player.y : 390;
                        j.eventos.push({ tipo: 'capitanDoble' });
                    } else j.eventos.push({ tipo: 'capitanEscalon' });
                }
            }
            if (j.estado === 'rafaga') {
                j.estadoT += dt;
                while (j.disparos < CFG.RAFAGA_N && j.estadoT >= CFG.RAFAGA_INI + j.disparos * CFG.RAFAGA_SEP) {
                    j.dardos.push(crearDardoCapitan(j, player, 'normal'));
                    j.disparos += 1;
                }
                if (j.estadoT >= CFG.DUR_RAFAGA) { j.estado = 'guardia'; j.estadoT = 0; }
            } else if (j.estado === 'doble') {
                j.estadoT += dt;
                while (j.disparos < CFG.DOBLE_N * 2) {
                    if (j.disparos < CFG.DOBLE_N) {
                        if (j.estadoT < CFG.DOBLE_INI + j.disparos * CFG.DOBLE_SEP) break;
                        j.dardos.push(crearDardoCapitan(j, player, 'alto'));
                    } else {
                        const k = j.disparos - CFG.DOBLE_N;
                        if (j.estadoT < CFG.DOBLE_TANDA + CFG.DOBLE_INI + k * CFG.DOBLE_SEP) break;
                        j.dardos.push(crearDardoCapitan(j, player, 'bajo'));
                    }
                    j.disparos += 1;
                }
                if (j.estadoT >= CFG.DUR_DOBLE) { j.estado = 'guardia'; j.estadoT = 0; }
            } else if (j.estado === 'escalon') {
                j.estadoT += dt;
                while (j.disparos < CFG.ESCALON_N && j.estadoT >= CFG.ESCALON_INI + j.disparos * CFG.ESCALON_SEP) {
                    const altura = CFG.ESCALON_ALTURAS[Math.min(j.disparos, CFG.ESCALON_ALTURAS.length - 1)];
                    j.escalones.push(crearEscalonCapitan(j, altura));
                    j.disparos += 1;
                }
                if (j.estadoT >= CFG.DUR_ESCALON) { j.estado = 'guardia'; j.estadoT = 0; }
            } else {
                j.estadoT += dt;
            }
        }
    }

    // 5) avances: entrar en la zona de salida sobre la plataforma alta (solo al entrar, no estando dentro)
    const z = A.salida || ARENA_CAPITAN.salida;
    const enZona = Boolean(player) && player.x >= z.x && player.x <= z.x + z.w && player.y >= z.y && player.y <= z.y + z.h;
    if (enZona && !j.enSalida && j.estado !== 'derrota') {
        j.avances += 1;
        j.golpes = j.avances;
        j.vida = Math.max(0, CFG.AVANCES - j.avances);
        j.eventos.push({ tipo: 'avance', avances: j.avances });
        if (j.avances >= CFG.AVANCES) {
            j.estado = 'derrota'; j.estadoT = 0; j.derrotaT = 0;
            j.dardos = [];
            j.escalones = [];
            j.victoria = false;
            j.eventos.push({ tipo: 'capitanDerrota' });
        }
    }
    j.enSalida = enZona;
    return j;
}

// Dardos escalón clavados como sólidos temporales (para componer con solidAtArena en escena y pruebas).
function solidAtEscalones(j, x, y) {
    return ((j && j.escalones) || []).some((e) => e.estado === 'clavado' &&
        x >= e.x && x <= e.x + e.w && y > e.y && y <= e.y + e.h);
}

// ¿Algún dardo normal del Capitán toca al jugador? Tiene en cuenta si está aplastado (altura 16).
function dardoGolpea(j, player) {
    if (!player) return null;
    const CFG = CFG_CAPITAN;
    const alt = player.squashed ? CFG.DARDO_ALTO_AGACHADO : CFG.DARDO_ALTO_JUG;
    for (const d of (j.dardos || [])) {
        if (!d.alive) continue;
        if (Math.abs(d.x - player.x) >= CFG.DARDO_RADIO_X) continue;
        if (d.y >= player.y - alt && d.y <= player.y) return d;
    }
    return null;
}

// Lógica por tipo. El dummy no ataca: sirve para validar la integración.
function actualizarJefe(j, player, dt, solidAt, opciones) {
    j.eventos = [];
    if (!j.activo) return j;
    j.t += dt;
    if (j.tipo === 'dummy') return j;
    if (j.tipo === 'lancero') return actualizarLancero(j, player, dt, opciones || {});
    if (j.tipo === 'lanzarrocas') return actualizarLanzarrocas(j, player, dt);
    if (j.tipo === 'saltarin') return actualizarSaltarin(j, player, dt);
    if (j.tipo === 'guardian') return actualizarGuardian(j, player, dt);
    if (j.tipo === 'capitan') return actualizarCapitan(j, player, dt);
    return j;
}

// Contacto con el cuerpo del jefe. Hitbox 44x42 anclada a sus pies.
// Durante estrellado, enojo, vuelve y derrota el rey no daña (T1-05).
const ESTADOS_INOFENSIVOS = ['estrellado', 'enojo', 'vuelve', 'derrota'];
function tocaJefe(j, player) {
    if (!j.activo) return false;
    if (j.tipo === 'lanzarrocas') return tocaRoca(j, player) !== null;
    if (j.tipo === 'guardian') return false; // el Guardián no ataca por contacto: daña su ácido (tocaAcido)
    if (j.tipo === 'capitan') {
        if (j.estado === 'derrota') return false;
        const CFG = CFG_CAPITAN;
        const A = j.arena || ARENA_CAPITAN;
        const pc = A.plataformaCapitan || ARENA_CAPITAN.plataformaCapitan;
        // cuerpo del Capitán
        if (Math.abs(player.x - j.x) <= CFG.CONTACTO_X && player.y >= j.y - CFG.CONTACTO_ALTO && player.y <= j.y + 6) return true;
        // su plataforma alta también daña si te subes a ella
        if (player.x >= pc.x && player.x <= pc.x + pc.w && player.y >= pc.y - 10 && player.y <= pc.y + 10) return true;
        return false;
    }
    if (j.tipo === 'saltarin') {
        if (j.estado === 'pinchado' || j.estado === 'derrota') return false;
        return Math.abs(player.x - j.x) <= CFG_SALTARIN.CONTACTO_X && player.y >= j.y - CFG_SALTARIN.CONTACTO_ALTO && player.y <= j.y + 6;
    }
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
    const rects = (a.suelo ? [a.suelo] : []).concat(a.plataformas || [], a.paredes || [],
        a.paredMadera ? [a.paredMadera] : [], a.plataformaCapitan ? [a.plataformaCapitan] : []);
    // borde superior exclusivo (como el solidAt de los niveles): los pies en y = r.y pisan la repisa sin bloquear el avance horizontal
    return (x, y) => rects.some((r) => x >= r.x && x <= r.x + r.w && y > r.y && y <= r.y + r.h);
}

const api = {
    ARENA_PRUEBA, ARENA_LANCERO, CFG_LANCERO,
    ARENA_LANZARROCAS, CFG_LANZARROCAS,
    ARENA_SALTARIN, CFG_SALTARIN,
    ARENA_GUARDIAN, CFG_GUARDIAN,
    ARENA_CAPITAN, CFG_CAPITAN,
    TIPOS, ESTADOS_INOFENSIVOS, direccionPilar,
    crearJefe, actualizarJefe, tocaJefe, tocaRoca, tocaAcido, tocaPinchos, estadoJefe, infoJefe, solidAtArena,
    solidAtEscalones, dardoGolpea
};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.Jefes = api;

})();
