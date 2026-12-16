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

// T5-01 (spec v1.0): arena de El Capitán Cerbatana. Pared de madera a la izquierda con 4 dardos
// escalón obligatorios, zona de cebo, palanca -> jaula sobre el Capitán y 3 fases con «Sin aire».
const ARENA_CAPITAN = Object.freeze({
    id: 'capitan',
    ancho: 800, alto: 450,
    suelo: { x: 0, y: 390, w: 800, h: 60 },
    plataformas: [],
    paredMadera: { x: 90, y: 175, w: 80, h: 215 },         // x=90..170, y=175..390
    plataformaPalanca: { x: 170, y: 175, w: 130, h: 18 },  // x=170..300, y=175..193
    palanca: { x: 258, y: 160 },
    zonaCebo: { x0: 225, x1: 305 },
    caja: { x: 365, y: 350, w: 40, h: 40 },
    plataformaCapitan: { x: 650, y: 190, w: 150, h: 18 },  // x=650..800, y=190..208
    cuerpoCapitan: { x: 665, y: 95, w: 115, h: 95 },       // x=665..780, y=95..190
    jaula: { x: 650, y: 15, w: 140, h: 70 },               // x=650..790, y=15..85
    paredes: [],
    spawn: { x: 330, y: 390 },
    xCapitan: 722, yCapitan: 190
});

// Ajustes de El Capitán Cerbatana (Jefe 5) según spec v1.0.
const CFG_CAPITAN = Object.freeze({
    INTRO: 2.0,
    AVANCES: 3,
    FASES: Object.freeze([
        Object.freeze({ fase: 1, velocidad: 330, intervalo: 0.20, sinAire: 4.2, pausaDoble: 0.50, intervaloEscalon: 0.40, nAimed: 5, reaim: false, dobleAltos: 4, dobleBajos: 4, ordenDoble: 'altosPrimero', especial: 'rafagaCorta', astillasCada: 2 }),
        Object.freeze({ fase: 2, velocidad: 360, intervalo: 0.19, sinAire: 4.0, pausaDoble: 0.55, intervaloEscalon: 0.36, nAimed: 5, reaim: false, dobleAltos: 4, dobleBajos: 4, ordenDoble: 'bajosPrimero', especial: 'barril', astillasCada: 1 }),
        Object.freeze({ fase: 3, velocidad: 390, intervalo: 0.18, sinAire: 3.6, pausaDoble: 0.45, intervaloEscalon: 0.32, nAimed: 3, reaim: true, dobleAltos: 5, dobleBajos: 5, ordenDoble: 'altosPrimero', especial: 'barrilRafaga', astillasCada: 1 })
    ]),
    TELEGRAFIA: 0.6,
    REAIM_TELEGRAFIA: 0.35,
    TELEGRAFIA_CORTA: 0.35,
    T_DOBLE_TELE: 2.3,
    T_ESPECIAL: 5.4,
    T_CEBO_TELE: 7.4,
    LANE_AIMED: 26,
    LANE_ALTO: 28,
    LANE_BAJO: 5,
    BOCA_X: 648,
    DARDO_ANCHO: 20, DARDO_ALTO: 6,
    ESCALONES: Object.freeze([
        Object.freeze({ x: 170, y: 341, w: 52, h: 10 }),
        Object.freeze({ x: 170, y: 297, w: 44, h: 10 }),
        Object.freeze({ x: 170, y: 253, w: 52, h: 10 }),
        Object.freeze({ x: 170, y: 209, w: 44, h: 10 })
    ]),
    ESCALON_VIDA: 7.0,
    ESCALON_AVISO: 1.5,
    ESCALON_VUELO: 0.22,
    ESCALON_TEMBLOR: 0.5,
    ASTILLA_AVISO: 0.45,
    ASTILLA_CAIDA: 520,
    ASTILLA_ANCHO: 10, ASTILLA_ALTO: 18,
    BARRIL_VEL: 190,
    BARRIL_RADIO: 18,
    BARRIL_AVISO: 0.6,
    BARRIL_X: 780,
    HITBOX: Object.freeze({ normalAncho: 28, normalAlto: 30, agachadoAncho: 36, agachadoAlto: 16 }),
    CAJA_VIDA: 8,
    DUR_PALA: 0.35,
    DUR_JAULA_CAE: 0.4,
    DUR_ATRAPADO: 1.6,
    DUR_REPONE: 1.0,
    DUR_RECUPERA: 0.6,
    DERROTA: 2.0,
    CEBO_FUERA_MAX: 0.35
});

const TIPOS = ['dummy', 'lancero', 'lanzarrocas', 'saltarin', 'guardian', 'capitan'];

function crearJefe(tipo, arena) {
    if (!TIPOS.includes(tipo)) throw new Error('jefe desconocido: ' + tipo);
    let a = arena || ARENA_PRUEBA;
    if (tipo === 'lancero' && !(a.pinchos && a.pinchos.length && a.patrulla)) a = ARENA_LANCERO;
    if (tipo === 'lanzarrocas' && !(a.pilares && a.pilares.length && a.plataformaMadre)) a = ARENA_LANZARROCAS;
    if (tipo === 'saltarin' && !(a.techoPinchos && a.suelo)) a = ARENA_SALTARIN;
    if (tipo === 'guardian' && !(a.plataformas && a.plataformas.length && a.valvulas && a.valvulas.length)) a = ARENA_GUARDIAN;
    if (tipo === 'capitan' && !(a.paredMadera && a.plataformaPalanca && a.caja && a.cuerpoCapitan)) a = ARENA_CAPITAN;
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
        j.x = a.xCapitan != null ? a.xCapitan : 722;
        j.y = a.yCapitan != null ? a.yCapitan : 190;
        j.dir = -1;
        j.fase = 1;
        j.estado = 'intro'; j.estadoT = 0; j.cicloT = 0;
        j.vida = CFG_CAPITAN.AVANCES; j.vidaMax = CFG_CAPITAN.AVANCES;
        j.golpes = 0; j.avances = 0;
        j.dardos = []; j.escalones = []; j.astillas = []; j.barriles = [];
        j.cajaViva = true; j.cajaVida = CFG_CAPITAN.CAJA_VIDA;
        j.jaulaEstado = 'colgando'; j.jaulaT = 0;
        j.derrotaT = 0; j.victoria = false;
        j.lane = (a.suelo ? a.suelo.y : 390) - CFG_CAPITAN.LANE_AIMED;
        j.espera = 'double'; j.disparos = 0;
        j.guiaCebo = true; j.ticsAire = false;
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

// --- El Capitán Cerbatana (lógica pura, Jefe 5, spec v1.0) --------------------
// Arena fija: pared de madera a la izquierda con 4 dardos escalón obligatorios,
// zona de cebo, palanca -> jaula sobre el Capitán y 3 fases con «Sin aire».

function rectSolido(r, x, y) {
    return Boolean(r) && x >= r.x && x <= r.x + r.w && y > r.y && y <= r.y + r.h;
}

function cajaJugadorCapitan(player) {
    const H = CFG_CAPITAN.HITBOX;
    const ag = Boolean(player && player.squashed);
    const hw = ag ? H.agachadoAncho / 2 : H.normalAncho / 2;
    const alto = ag ? H.agachadoAlto : H.normalAlto;
    const x = player ? player.x : 0, y = player ? player.y : 390;
    return { x0: x - hw, x1: x + hw, y0: y - alto, y1: y };
}

function solapanRect(a, b) {
    return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}

// Superficie sólida alcanzable más alta bajo los pies del slime (suelo, repisas,
// caja viva y dardos escalón clavados). Sirve para fijar los carriles de los dardos.
function superficieBajoCapitan(j, player) {
    const A = (j && j.arena) || ARENA_CAPITAN;
    const x = player && player.x != null ? player.x : A.spawn.x;
    const y = player && player.y != null ? player.y : (A.suelo ? A.suelo.y : 390);
    const cand = [];
    if (A.suelo) cand.push({ x: A.suelo.x, w: A.suelo.w, top: A.suelo.y });
    if (A.plataformaPalanca) cand.push({ x: A.plataformaPalanca.x, w: A.plataformaPalanca.w, top: A.plataformaPalanca.y });
    if (A.caja && (!j || j.cajaViva !== false)) cand.push({ x: A.caja.x, w: A.caja.w, top: A.caja.y });
    if (A.plataformaCapitan) cand.push({ x: A.plataformaCapitan.x, w: A.plataformaCapitan.w, top: A.plataformaCapitan.y });
    for (const e of ((j && j.escalones) || [])) {
        if (e.estado === 'clavado' || e.estado === 'temblando') cand.push({ x: e.x, w: e.w, top: e.y });
    }
    const validos = cand.filter((c) => x >= c.x && x <= c.x + c.w && c.top >= y - 2).map((c) => c.top);
    if (!validos.length) return A.suelo ? A.suelo.y : 390;
    return Math.min(...validos);
}

function dentroCeboCapitan(A, player) {
    const Z = (A && A.zonaCebo) || ARENA_CAPITAN.zonaCebo;
    return Boolean(player) && player.x >= Z.x0 && player.x <= Z.x1 && player.y > 220;
}

function tocaPalancaJugador(A, player) {
    const L = (A && A.palanca) || ARENA_CAPITAN.palanca;
    return Boolean(player) && Math.abs(player.x - L.x) <= 24 && player.y <= 196 && player.y >= 140;
}

function crearDardoCapitan(j, tipo, laneY) {
    const F = CFG_CAPITAN.FASES[(j.fase || 1) - 1] || CFG_CAPITAN.FASES[0];
    return {
        x: CFG_CAPITAN.BOCA_X, y: Math.max(8, laneY), vx: -F.velocidad, vy: 0, tipo, alive: true,
        ancho: CFG_CAPITAN.DARDO_ANCHO, alto: CFG_CAPITAN.DARDO_ALTO
    };
}

function crearEscalonCapitan(j, idx) {
    const G = CFG_CAPITAN.ESCALONES[idx];
    const cx = G.x + G.w / 2, cy = G.y + G.h / 2;
    return {
        idx, x: G.x, y: G.y, w: G.w, h: G.h, cx, cy,
        estado: 'vuelo', t: 0, vida: 0, aviso: false,
        x0: CFG_CAPITAN.BOCA_X, y0: 150
    };
}

function posEscalonCapitan(e) {
    if (e.estado === 'vuelo') {
        const k = clamp(e.t / CFG_CAPITAN.ESCALON_VUELO, 0, 1);
        return { x: e.x0 + (e.cx - e.x0) * k, y: e.y0 + (e.cy - e.y0) * k };
    }
    return { x: e.cx, y: e.cy };
}

function crearBarrilCapitan(j) {
    const A = j.arena || ARENA_CAPITAN;
    const radio = CFG_CAPITAN.BARRIL_RADIO;
    return {
        x: CFG_CAPITAN.BARRIL_X, y: (A.suelo ? A.suelo.y : 390) - radio,
        vx: -CFG_CAPITAN.BARRIL_VEL, radio, estado: 'aviso', t: 0
    };
}

function crearAstillaCapitan(j, x) {
    const A = j.arena || ARENA_CAPITAN;
    return { x, estado: 'sombra', t: 0, y: 110, sueloY: (A.suelo ? A.suelo.y : 390) };
}

function iniciarCicloCapitan(j, player) {
    const CFG = CFG_CAPITAN;
    j.cicloT = 0; j.estadoT = 0;
    j.estado = 'aimedTele';
    j.lane = Math.max(8, superficieBajoCapitan(j, player) - CFG.LANE_AIMED);
    j.disparos = 0; j.rafagaFase = 0; j.reaimT = 0; j.reaimBurstT = 0;
    j.espera = 'double';
    j.laneAlto = null; j.laneBajo = null; j.dobleTanda = 0;
    j.especialDisparos = 0; j.cortaSonado = false;
    j.escalonDisparos = 0; j.ceboFueraT = 0; j.ceboOk = false;
    j.ticsAire = false;
    j.cajaViva = true; j.cajaVida = CFG.CAJA_VIDA;
    j.dardos = []; j.escalones = []; j.astillas = []; j.barriles = [];
    j.eventos.push({ tipo: 'telegrafiaAimed', x: CFG.BOCA_X, y: j.lane });
}

// Reinicio tras morir el slime: conserva fase y avances, limpia peligros y la jaula vuelve a colgar.
function respawnCapitan(j, player) {
    if (!j) return j;
    j.jaulaEstado = 'colgando'; j.jaulaT = 0;
    j.derrotaT = 0; j.victoria = false;
    j.guiaCebo = false;
    j.vida = Math.max(0, CFG_CAPITAN.AVANCES - (j.avances || 0));
    iniciarCicloCapitan(j, player);
    return j;
}

function iniciarPalancaCapitan(j) {
    j.estado = 'palanca'; j.estadoT = 0;
    j.jaulaEstado = 'colgando'; j.jaulaT = 0;
    j.dardos = []; j.astillas = []; j.barriles = []; j.escalones = [];
    j.eventos.push({ tipo: 'palanca' });
}

function iniciarCeboCapitan(j, player) {
    const CFG = CFG_CAPITAN;
    const A = j.arena || ARENA_CAPITAN;
    const ok = dentroCeboCapitan(A, player);
    j.guiaCebo = false;
    j.ceboOk = ok;
    j.escalonDisparos = 0; j.ceboFueraT = 0;
    if (!ok) {
        // falla al empezar: no salen escalones; ráfaga corta de castigo y vuelve a la telegrafía de cebo
        j.estado = 'punishTele'; j.estadoT = 0;
        j.lane = Math.max(8, superficieBajoCapitan(j, player) - CFG.LANE_AIMED);
        j.eventos.push({ tipo: 'ceboFallo' });
        j.eventos.push({ tipo: 'telegrafiaCorta', x: CFG.BOCA_X, y: j.lane });
        return;
    }
    j.estado = 'stepBarrage'; j.estadoT = 0;
}

function fallarCeboCapitan(j, player) {
    const CFG = CFG_CAPITAN;
    j.estado = 'punishTele'; j.estadoT = 0;
    j.lane = Math.max(8, superficieBajoCapitan(j, player) - CFG.LANE_AIMED);
    j.escalonDisparos = 0; j.ceboFueraT = 0;
    j.escalones = []; j.astillas = []; j.barriles = [];
    j.eventos.push({ tipo: 'ceboFallo' });
    j.eventos.push({ tipo: 'telegrafiaCorta', x: CFG.BOCA_X, y: j.lane });
}

function actualizarCapitan(j, player, dt, opciones) {
    const CFG = CFG_CAPITAN;
    const A = j.arena || ARENA_CAPITAN;
    const F = CFG.FASES[(j.fase || 1) - 1] || CFG.FASES[0];
    if (!j.dardos) j.dardos = [];
    if (!j.escalones) j.escalones = [];
    if (!j.astillas) j.astillas = [];
    if (!j.barriles) j.barriles = [];
    if (j.cajaViva == null) { j.cajaViva = true; j.cajaVida = CFG.CAJA_VIDA; }
    if (!j.jaulaEstado) j.jaulaEstado = 'colgando';

    // 1) dardos normales en vuelo: la caja viva los bloquea y la pared izquierda los rompe
    const caja = A.caja || ARENA_CAPITAN.caja;
    for (const d of j.dardos) {
        if (!d.alive) continue;
        d.x += d.vx * dt;
        if (d.x < -30) { d.alive = false; continue; }
        const rd = { x0: d.x - CFG.DARDO_ANCHO / 2, x1: d.x + CFG.DARDO_ANCHO / 2, y0: d.y - CFG.DARDO_ALTO / 2, y1: d.y + CFG.DARDO_ALTO / 2 };
        if (j.cajaViva) {
            const rc = { x0: caja.x, x1: caja.x + caja.w, y0: caja.y, y1: caja.y + caja.h };
            if (solapanRect(rd, rc)) {
                d.alive = false;
                j.cajaVida -= 1;
                j.eventos.push({ tipo: 'dardoCaja', x: caja.x + caja.w / 2, y: d.y });
                if (j.cajaVida <= 0) {
                    j.cajaViva = false; j.cajaVida = 0;
                    j.eventos.push({ tipo: 'cajaRompe', x: caja.x + caja.w / 2, y: caja.y + caja.h / 2 });
                }
                continue;
            }
        }
        if (A.paredMadera) {
            const pw = A.paredMadera;
            const rw = { x0: pw.x, x1: pw.x + pw.w, y0: pw.y, y1: pw.y + pw.h };
            if (solapanRect(rd, rw)) { d.alive = false; j.eventos.push({ tipo: 'dardoPared', x: pw.x + pw.w, y: d.y }); }
        }
    }
    j.dardos = j.dardos.filter((d) => d.alive);

    // 2) dardos escalón: vuelo -> clavados 7 s (aviso 1,5 s) | temblando 0,5 s -> caen
    for (const e of j.escalones) {
        if (e.estado === 'vuelo') {
            e.t += dt;
            if (e.t >= CFG.ESCALON_VUELO) {
                e.estado = 'clavado'; e.t = 0; e.vida = CFG.ESCALON_VIDA; e.aviso = false;
                j.eventos.push({ tipo: 'escalonClava', idx: e.idx, x: e.cx, y: e.cy });
                if ((e.idx + 1) % F.astillasCada === 0) {
                    const Z = A.zonaCebo || ARENA_CAPITAN.zonaCebo;
                    const xa = clamp(player && player.x != null ? player.x : (Z.x0 + Z.x1) / 2, Z.x0 + 20, Z.x1 - 20);
                    j.astillas.push(crearAstillaCapitan(j, xa));
                    j.eventos.push({ tipo: 'astillaAviso', x: xa, sueloY: (A.suelo ? A.suelo.y : 390) });
                }
                if (e.idx === CFG.ESCALONES.length - 1 && j.estado === 'stepBarrage') {
                    // al clavarse el 4.º empieza «Sin aire»
                    j.estado = 'sinAire'; j.estadoT = 0; j.ticsAire = false;
                    j.dardos = []; j.barriles = [];
                    j.eventos.push({ tipo: 'capitanSinAire' });
                }
            }
        } else if (e.estado === 'clavado') {
            e.vida -= dt;
            if (!e.aviso && e.vida <= CFG.ESCALON_AVISO) {
                e.aviso = true;
                j.eventos.push({ tipo: 'dardoEscalonAviso', idx: e.idx, x: e.cx, y: e.cy });
            }
            if (e.vida <= 0) {
                e.estado = 'roto';
                j.eventos.push({ tipo: 'dardoEscalonRoto', idx: e.idx, x: e.cx, y: e.cy });
            }
        } else if (e.estado === 'temblando') {
            e.t += dt;
            if (e.t >= CFG.ESCALON_TEMBLOR) {
                e.estado = 'roto';
                j.eventos.push({ tipo: 'dardoEscalonRoto', idx: e.idx, x: e.cx, y: e.cy });
            }
        }
    }
    j.escalones = j.escalones.filter((e) => e.estado !== 'roto');

    // 3) astillas: sombra de aviso 0,45 s -> caída a 520 px/s -> suelo
    for (const s of j.astillas) {
        s.t += dt;
        if (s.estado === 'sombra') {
            if (s.t >= CFG.ASTILLA_AVISO) {
                s.estado = 'cae'; s.t = 0; s.y = 110;
                j.eventos.push({ tipo: 'astillaCae', x: s.x });
            }
        } else if (s.estado === 'cae') {
            s.y += CFG.ASTILLA_CAIDA * dt;
            if (s.y >= s.sueloY - CFG.ASTILLA_ALTO / 2) {
                s.estado = 'roto';
                j.eventos.push({ tipo: 'astillaRompe', x: s.x, y: s.sueloY });
            }
        }
    }
    j.astillas = j.astillas.filter((s) => s.estado !== 'roto');

    // 4) barriles: aviso 0,6 s -> ruedan a 190 px/s -> se rompen en la caja o la pared izquierda
    for (const b of j.barriles) {
        if (b.estado === 'aviso') {
            b.t += dt;
            if (b.t >= CFG.BARRIL_AVISO) {
                b.estado = 'rueda'; b.t = 0;
                j.eventos.push({ tipo: 'barrilSuelta', x: b.x, y: b.y });
            }
        } else if (b.estado === 'rueda') {
            b.x += b.vx * dt;
            let roto = false;
            if (j.cajaViva) {
                const rc = { x0: caja.x, x1: caja.x + caja.w, y0: caja.y, y1: caja.y + caja.h };
                const rb = { x0: b.x - b.radio, x1: b.x + b.radio, y0: b.y - b.radio, y1: b.y + b.radio };
                if (solapanRect(rb, rc)) {
                    roto = true;
                    j.cajaViva = false; j.cajaVida = 0;
                    j.eventos.push({ tipo: 'cajaRompe', x: caja.x + caja.w / 2, y: caja.y + caja.h / 2 });
                }
            }
            const paredX = A.paredMadera ? A.paredMadera.x + A.paredMadera.w : 170;
            if (b.x - b.radio <= paredX) roto = true;
            if (roto) {
                b.estado = 'roto';
                j.eventos.push({ tipo: 'barrilRompe', x: b.x, y: b.y });
            }
        }
    }
    j.barriles = j.barriles.filter((b) => b.estado !== 'roto');

    // 5) estados sin ataques: intro, derrota, palanca/jaula y fases
    if (j.estado === 'intro') {
        j.estadoT += dt;
        if (j.estadoT >= CFG.INTRO || (opciones && opciones.saltarIntro)) iniciarCicloCapitan(j, player);
        return j;
    }
    if (j.estado === 'derrota') {
        j.derrotaT = (j.derrotaT || 0) + dt;
        j.estadoT += dt;
        if (j.derrotaT >= CFG.DERROTA && !j.victoria) j.victoria = true;
        return j;
    }
    if (j.estado === 'palanca') {
        j.estadoT += dt;
        if (j.estadoT >= CFG.DUR_PALA) {
            j.estado = 'jaulaCae'; j.estadoT = 0;
            j.jaulaEstado = 'cayendo'; j.jaulaT = 0;
            j.eventos.push({ tipo: 'jaulaSuelta' });
        }
        return j;
    }
    if (j.estado === 'jaulaCae') {
        j.estadoT += dt;
        if (j.estadoT >= CFG.DUR_JAULA_CAE) {
            j.estadoT = 0;
            j.jaulaEstado = 'atrapada'; j.jaulaT = 0;
            j.avances = (j.avances || 0) + 1;
            j.vida = Math.max(0, CFG.AVANCES - j.avances);
            j.golpes = j.avances;
            j.eventos.push({ tipo: 'jaulaImpacto', avances: j.avances, fase: j.fase });
            j.eventos.push({ tipo: 'curar', cantidad: 1 });
            if (j.fase >= 3 || j.avances >= CFG.AVANCES) {
                j.estado = 'derrota'; j.derrotaT = 0; j.estadoT = 0;
                j.victoria = false;
                j.eventos.push({ tipo: 'capitanDerrota' });
            } else {
                j.estado = 'atrapado'; j.estadoT = 0;
            }
        }
        return j;
    }
    if (j.estado === 'atrapado') {
        j.estadoT += dt;
        if (j.estadoT >= CFG.DUR_ATRAPADO) {
            j.estado = 'reponiendo'; j.estadoT = 0;
            j.jaulaEstado = 'reponiendo'; j.jaulaT = 0;
            j.fase = Math.min(3, (j.fase || 1) + 1);
            j.eventos.push({ tipo: 'jaulaRompe', fase: j.fase });
        }
        return j;
    }
    if (j.estado === 'reponiendo') {
        j.estadoT += dt;
        if (j.estadoT >= CFG.DUR_REPONE) {
            j.jaulaEstado = 'colgando'; j.jaulaT = 0;
            j.eventos.push({ tipo: 'nuevaFase', fase: j.fase });
            iniciarCicloCapitan(j, player);
        }
        return j;
    }

    // 6) palanca por contacto (interrumpe el ciclo e inicia la secuencia de la jaula)
    if (tocaPalancaJugador(A, player)) {
        iniciarPalancaCapitan(j);
        return j;
    }

    // 7) estados de ataque / espera / sin aire / recuperación
    if (j.estado === 'sinAire') {
        j.estadoT += dt;
        const resta = F.sinAire - j.estadoT;
        if (resta <= 1.0 && !j.ticsAire) { j.ticsAire = true; j.eventos.push({ tipo: 'ticSinAire' }); }
        if (j.estadoT >= F.sinAire) {
            j.estado = 'recover'; j.estadoT = 0;
            for (const e of j.escalones) if (e.estado === 'vuelo' || e.estado === 'clavado') { e.estado = 'temblando'; e.t = 0; }
            j.eventos.push({ tipo: 'escalonesCaen' });
            j.eventos.push({ tipo: 'capitanRecupera' });
        }
        return j;
    }
    if (j.estado === 'recover') {
        j.estadoT += dt;
        if (j.estadoT >= CFG.DUR_RECUPERA) {
            j.eventos.push({ tipo: 'nuevoCiclo' });
            iniciarCicloCapitan(j, player);
        }
        return j;
    }

    // estados activos del ciclo: corre el reloj de ciclo
    j.cicloT += dt;

    if (j.estado === 'aimedTele') {
        j.estadoT += dt;
        if (j.estadoT >= CFG.TELEGRAFIA) {
            j.estado = 'aimedBurst'; j.estadoT = 0; j.disparos = 0; j.rafagaFase = 0; j.reaimT = 0; j.reaimBurstT = 0;
            j.eventos.push({ tipo: 'capitanRafaga', subtipo: 'aimed' });
        }
        return j;
    }
    if (j.estado === 'aimedBurst') {
        j.estadoT += dt;
        const n = F.nAimed, sep = F.intervalo;
        if (!F.reaim) {
            while (j.disparos < n && j.estadoT >= j.disparos * sep) {
                j.dardos.push(crearDardoCapitan(j, 'normal', j.lane)); j.disparos += 1;
                j.eventos.push({ tipo: 'dardoSale', subtipo: 'normal', x: CFG.BOCA_X, y: j.lane });
            }
            if (j.disparos >= n && j.estadoT >= (n - 1) * sep + 0.1) { j.estado = 'wait'; j.estadoT = 0; j.espera = 'double'; }
        } else {
            if (j.rafagaFase === 0) {
                while (j.disparos < n && j.estadoT >= j.disparos * sep) {
                    j.dardos.push(crearDardoCapitan(j, 'normal', j.lane)); j.disparos += 1;
                    j.eventos.push({ tipo: 'dardoSale', subtipo: 'normal', x: CFG.BOCA_X, y: j.lane });
                }
                if (j.disparos >= n && j.estadoT >= (n - 1) * sep + 0.05) {
                    j.rafagaFase = 1; j.reaimT = 0;
                    j.lane = Math.max(8, superficieBajoCapitan(j, player) - CFG.LANE_AIMED);
                    j.eventos.push({ tipo: 'telegrafiaReaim', x: CFG.BOCA_X, y: j.lane });
                }
            } else if (j.rafagaFase === 1) {
                j.reaimT += dt;
                if (j.reaimT >= CFG.REAIM_TELEGRAFIA) {
                    j.rafagaFase = 2; j.disparos = 0; j.reaimBurstT = 0;
                    j.eventos.push({ tipo: 'capitanRafaga', subtipo: 'reaim' });
                }
            } else {
                j.reaimBurstT += dt;
                while (j.disparos < n && j.reaimBurstT >= j.disparos * sep) {
                    j.dardos.push(crearDardoCapitan(j, 'normal', j.lane)); j.disparos += 1;
                    j.eventos.push({ tipo: 'dardoSale', subtipo: 'normal', x: CFG.BOCA_X, y: j.lane });
                }
                if (j.disparos >= n && j.reaimBurstT >= (n - 1) * sep + 0.1) { j.estado = 'wait'; j.estadoT = 0; j.espera = 'double'; }
            }
        }
        return j;
    }
    if (j.estado === 'wait') {
        j.estadoT += dt;
        if (j.espera === 'double' && j.cicloT >= CFG.T_DOBLE_TELE) {
            const surf = superficieBajoCapitan(j, player);
            j.laneAlto = Math.max(8, surf - CFG.LANE_ALTO);
            j.laneBajo = Math.max(8, surf - CFG.LANE_BAJO);
            j.estado = 'doubleTele'; j.estadoT = 0;
            j.orden = F.ordenDoble;
            j.eventos.push({ tipo: 'telegrafiaDoble', x: CFG.BOCA_X, yAlto: j.laneAlto, yBajo: j.laneBajo, orden: j.orden });
        } else if (j.espera === 'special' && j.cicloT >= CFG.T_ESPECIAL) {
            j.estado = 'special'; j.estadoT = 0; j.especialDisparos = 0; j.cortaSonado = false;
            j.especialLane = Math.max(8, superficieBajoCapitan(j, player) - CFG.LANE_AIMED);
            if (F.especial === 'rafagaCorta') {
                j.eventos.push({ tipo: 'telegrafiaCorta', x: CFG.BOCA_X, y: j.especialLane });
            } else if (F.especial === 'barril') {
                j.barriles.push(crearBarrilCapitan(j));
                j.eventos.push({ tipo: 'barrilAviso', x: CFG.BARRIL_X, y: (A.suelo ? A.suelo.y : 390) - CFG.BARRIL_RADIO });
            } else if (F.especial === 'barrilRafaga') {
                j.barriles.push(crearBarrilCapitan(j));
                j.eventos.push({ tipo: 'barrilAviso', x: CFG.BARRIL_X, y: (A.suelo ? A.suelo.y : 390) - CFG.BARRIL_RADIO });
                j.eventos.push({ tipo: 'telegrafiaCorta', x: CFG.BOCA_X, y: j.especialLane });
            }
        } else if (j.espera === 'cebo' && j.cicloT >= CFG.T_CEBO_TELE) {
            j.estado = 'baitTele'; j.estadoT = 0;
            j.eventos.push({ tipo: 'capitanCebo', guia: Boolean(j.guiaCebo) });
        }
        return j;
    }
    if (j.estado === 'doubleTele') {
        j.estadoT += dt;
        if (j.estadoT >= CFG.TELEGRAFIA) {
            j.estado = 'doubleLane1'; j.estadoT = 0; j.disparos = 0; j.dobleTanda = 1;
            j.eventos.push({ tipo: 'capitanDoble' });
        }
        return j;
    }
    if (j.estado === 'doubleLane1' || j.estado === 'doubleLane2') {
        j.estadoT += dt;
        const primera = j.estado === 'doubleLane1';
        const tipo = primera
            ? (j.orden === 'altosPrimero' ? 'alto' : 'bajo')
            : (j.orden === 'altosPrimero' ? 'bajo' : 'alto');
        const n = tipo === 'alto' ? F.dobleAltos : F.dobleBajos;
        const lane = tipo === 'alto' ? j.laneAlto : j.laneBajo;
        while (j.disparos < n && j.estadoT >= j.disparos * F.intervalo) {
            j.dardos.push(crearDardoCapitan(j, tipo, lane)); j.disparos += 1;
            j.eventos.push({ tipo: 'dardoSale', subtipo: tipo, x: CFG.BOCA_X, y: lane });
        }
        if (j.disparos >= n && j.estadoT >= (n - 1) * F.intervalo) {
            if (primera) { j.estado = 'doubleGap'; j.estadoT = 0; }
            else { j.estado = 'wait'; j.estadoT = 0; j.espera = 'special'; }
        }
        return j;
    }
    if (j.estado === 'doubleGap') {
        j.estadoT += dt;
        if (j.estadoT >= F.pausaDoble) {
            j.estado = 'doubleLane2'; j.estadoT = 0; j.disparos = 0; j.dobleTanda = 2;
            j.eventos.push({ tipo: 'capitanDoble2' });
        }
        return j;
    }
    if (j.estado === 'special') {
        j.estadoT += dt;
        const corta = F.especial === 'rafagaCorta' || F.especial === 'barrilRafaga';
        if (corta) {
            const tele = CFG.TELEGRAFIA_CORTA;
            if (!j.cortaSonado && j.estadoT >= tele) {
                j.cortaSonado = true;
                j.eventos.push({ tipo: 'capitanRafaga', subtipo: 'corta' });
            }
            while (j.especialDisparos < 3 && j.estadoT >= tele + j.especialDisparos * F.intervalo) {
                j.dardos.push(crearDardoCapitan(j, 'corta', j.especialLane)); j.especialDisparos += 1;
                j.eventos.push({ tipo: 'dardoSale', subtipo: 'corta', x: CFG.BOCA_X, y: j.especialLane });
            }
        }
        const dur = F.especial === 'barril' ? CFG.BARRIL_AVISO
            : (F.especial === 'barrilRafaga' ? Math.max(CFG.BARRIL_AVISO, CFG.TELEGRAFIA_CORTA + 2 * F.intervalo + 0.1)
                : CFG.TELEGRAFIA_CORTA + 2 * F.intervalo + 0.1);
        if (j.estadoT >= dur) { j.estado = 'wait'; j.estadoT = 0; j.espera = 'cebo'; }
        return j;
    }
    if (j.estado === 'baitTele') {
        j.estadoT += dt;
        if (j.estadoT >= CFG.TELEGRAFIA) iniciarCeboCapitan(j, player);
        return j;
    }
    if (j.estado === 'stepBarrage') {
        j.estadoT += dt;
        if (j.escalonDisparos < 4) {
            while (j.escalonDisparos < 4 && j.estadoT >= j.escalonDisparos * F.intervaloEscalon) {
                j.escalones.push(crearEscalonCapitan(j, j.escalonDisparos));
                j.eventos.push({ tipo: 'capitanEscalon', idx: j.escalonDisparos });
                j.escalonDisparos += 1;
            }
        }
        if (!dentroCeboCapitan(A, player)) j.ceboFueraT = (j.ceboFueraT || 0) + dt;
        if (j.ceboFueraT > CFG.CEBO_FUERA_MAX) {
            fallarCeboCapitan(j, player);
            return j;
        }
        if (j.escalonDisparos >= 4 && !j.escalones.some((e) => e.estado === 'vuelo')) {
            // un dardo escalón se rompió antes de clavarse: no puede completarse la escalera
            fallarCeboCapitan(j, player);
        }
        return j;
    }
    if (j.estado === 'punishTele') {
        j.estadoT += dt;
        if (j.estadoT >= CFG.TELEGRAFIA_CORTA) {
            j.estado = 'punishBurst'; j.estadoT = 0; j.disparos = 0;
            j.eventos.push({ tipo: 'capitanRafaga', subtipo: 'castigo' });
        }
        return j;
    }
    if (j.estado === 'punishBurst') {
        j.estadoT += dt;
        while (j.disparos < 3 && j.estadoT >= j.disparos * F.intervalo) {
            j.dardos.push(crearDardoCapitan(j, 'corta', j.lane)); j.disparos += 1;
            j.eventos.push({ tipo: 'dardoSale', subtipo: 'corta', x: CFG.BOCA_X, y: j.lane });
        }
        if (j.disparos >= 3 && j.estadoT >= 2 * F.intervalo + 0.08) {
            j.estado = 'baitTele'; j.estadoT = 0;
            j.eventos.push({ tipo: 'capitanCebo', guia: false });
        }
        return j;
    }
    return j;
}

// Dardos escalón clavados como sólidos temporales (clavado o temblando antes de caer).
function solidAtEscalones(j, x, y) {
    return ((j && j.escalones) || []).some((e) => (e.estado === 'clavado' || e.estado === 'temblando') &&
        x >= e.x && x <= e.x + e.w && y > e.y && y <= e.y + e.h);
}

function solidAtCaja(j, x, y) {
    if (!j || j.cajaViva === false) return false;
    const A = j.arena || ARENA_CAPITAN;
    const c = A.caja || ARENA_CAPITAN.caja;
    return rectSolido(c, x, y);
}

// Sólidos para el jugador en la arena del Capitán: suelo, pared, plataforma del Capitán y caja
// siempre; la plataforma de la palanca y los dardos escalón son one-way (se atraviesan al subir).
function solidoJugadorCapitan(j, x, y, subiendo, piesY) {
    const A = (j && j.arena) || ARENA_CAPITAN;
    const duro = [A.suelo, A.paredMadera, A.plataformaCapitan].some((r) => rectSolido(r, x, y));
    if (duro || solidAtCaja(j, x, y)) return true;
    if (subiendo) return false;
    const desdeArriba = (r) => rectSolido(r, x, y) && (piesY == null || piesY <= r.y + 0.05);
    return desdeArriba(A.plataformaPalanca) || ((j && j.escalones) || []).some((e) =>
        (e.estado === 'clavado' || e.estado === 'temblando') &&
        x >= e.x && x <= e.x + e.w && y > e.y && y <= e.y + e.h &&
        (piesY == null || piesY <= e.y + 0.05));
}

// ¿Algún dardo normal toca al jugador? (hitbox del slime 28×30 de pie / 36×16 aplastado)
function dardoGolpea(j, player) {
    if (!player) return null;
    const rp = cajaJugadorCapitan(player);
    for (const d of (j.dardos || [])) {
        if (!d.alive) continue;
        const rd = { x0: d.x - CFG_CAPITAN.DARDO_ANCHO / 2, x1: d.x + CFG_CAPITAN.DARDO_ANCHO / 2, y0: d.y - CFG_CAPITAN.DARDO_ALTO / 2, y1: d.y + CFG_CAPITAN.DARDO_ALTO / 2 };
        if (solapanRect(rp, rd)) return d;
    }
    return null;
}

function dardoGruesoGolpea(j, player) {
    if (!player) return null;
    const rp = cajaJugadorCapitan(player);
    for (const e of (j.escalones || [])) {
        if (e.estado !== 'vuelo') continue;
        const pos = posEscalonCapitan(e);
        const rd = { x0: pos.x - 11, x1: pos.x + 11, y0: pos.y - 4, y1: pos.y + 4 };
        if (solapanRect(rp, rd)) return e;
    }
    return null;
}

function astillaGolpea(j, player) {
    if (!player) return null;
    const rp = cajaJugadorCapitan(player);
    const W = CFG_CAPITAN.ASTILLA_ANCHO / 2, H = CFG_CAPITAN.ASTILLA_ALTO / 2;
    for (const s of (j.astillas || [])) {
        if (s.estado !== 'cae') continue;
        const rs = { x0: s.x - W, x1: s.x + W, y0: s.y - H, y1: s.y + H };
        if (solapanRect(rp, rs)) return s;
    }
    return null;
}

function barrilGolpea(j, player) {
    if (!player) return null;
    const rp = cajaJugadorCapitan(player);
    for (const b of (j.barriles || [])) {
        if (b.estado !== 'rueda') continue;
        const rb = { x0: b.x - b.radio, x1: b.x + b.radio, y0: b.y - b.radio, y1: b.y + b.radio };
        if (solapanRect(rp, rb)) return b;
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
    if (j.tipo === 'capitan') return actualizarCapitan(j, player, dt, opciones);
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
        if (j.estado === 'intro' || j.estado === 'derrota') return false;
        const A = j.arena || ARENA_CAPITAN;
        const cuerpo = A.cuerpoCapitan || ARENA_CAPITAN.cuerpoCapitan;
        const rp = cajaJugadorCapitan(player);
        const rc = { x0: cuerpo.x, x1: cuerpo.x + cuerpo.w, y0: cuerpo.y, y1: cuerpo.y + cuerpo.h };
        return solapanRect(rp, rc);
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
        a.paredMadera ? [a.paredMadera] : [], a.plataformaPalanca ? [a.plataformaPalanca] : [], a.plataformaCapitan ? [a.plataformaCapitan] : []);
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
    solidAtEscalones, solidAtCaja, solidoJugadorCapitan, dardoGolpea, dardoGruesoGolpea, astillaGolpea, barrilGolpea,
    tocaPalancaJugador, posEscalonCapitan, respawnCapitan, superficieBajoCapitan, dentroCeboCapitan
};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.Jefes = api;

})();
