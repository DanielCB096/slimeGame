// Trampas de suelo de Slime Game: pinchos, rodillo serrado y charco ácido.
// Lógica pura, sin dibujo (se prueba con node --test).
'use strict';
const P = Object.freeze({
    PINCHOS_AVISO: 0.35,     // asoman las puntas y saltan chispas
    PINCHOS_ACTIVO: 1.1,     // tiempo que los pinchos están fuera
    PINCHOS_OCULTO: 1.6,     // tiempo recogidos entre ciclos
    PINCHOS_GUARDA: 0.15,    // recogiéndose
    PINCHOS_ANCHO: 18,       // semiancho de choque
    PINCHOS_ALTO: 30,        // alto que dañan desde la superficie
    RODILLO_VEL: 70,
    RODILLO_ANCHO: 20,       // semiancho de choque
    RODILLO_ALTO: 30,        // alto de choque desde la superficie
    CHARCO_ANCHO: 40,
    CHARCO_ALTO: 16
});

// --- Pinchos del suelo: ciclo oculto -> aviso -> activo -> recogiendo -> oculto ---
function crearPinchos(x, y, retraso = 0.8) {
    return { tipo: 'pinchos', x, y, homeY: y, state: 'oculto', timer: retraso };
}

function actualizarPinchos(p, dt) {
    p.timer -= dt;
    if (p.timer > 0) return p;
    if (p.state === 'oculto') { p.state = 'aviso'; p.timer = P.PINCHOS_AVISO; }
    else if (p.state === 'aviso') { p.state = 'activo'; p.timer = P.PINCHOS_ACTIVO; }
    else if (p.state === 'activo') { p.state = 'guardando'; p.timer = P.PINCHOS_GUARDA; }
    else { p.state = 'oculto'; p.timer = P.PINCHOS_OCULTO; }
    return p;
}

function tocaPinchos(p, player) {
    if (p.state !== 'activo') return false;
    if (Math.abs(player.x - p.x) > P.PINCHOS_ANCHO) return false;
    return player.y >= p.y - P.PINCHOS_ALTO && player.y <= p.y + 8;
}

// --- Rodillo serrado: va y viene por su plataforma sin caerse del borde ---
function crearRodillo(x, y, opts = {}) {
    return {
        tipo: 'rodillo', x, y, homeY: y, dir: opts.dir || 1, vel: opts.vel || P.RODILLO_VEL,
        minX: opts.minX, maxX: opts.maxX, giro: 0
    };
}

function actualizarRodillo(r, dt, solidAt) {
    const paso = r.dir * r.vel * dt;
    if (r.minX !== undefined && r.dir < 0 && r.x + paso < r.minX) { r.x = r.minX; r.dir = 1; }
    else if (r.maxX !== undefined && r.dir > 0 && r.x + paso > r.maxX) { r.x = r.maxX; r.dir = -1; }
    else if (!solidAt(r.x + r.dir * 18, r.y + 4)) r.dir *= -1;
    else { r.x += paso; r.giro += Math.abs(paso); }
    return r;
}

function tocaRodillo(r, player) {
    if (Math.abs(player.x - r.x) > P.RODILLO_ANCHO) return false;
    return r.y >= player.y - 38 && (r.y - P.RODILLO_ALTO) <= player.y;
}

// --- Charco ácido: quieto en el suelo; daña al tocarlo ---
function crearCharco(x, y, opts = {}) {
    return { tipo: 'charco', x, y, homeY: y, ancho: opts.ancho || P.CHARCO_ANCHO, burbuja: 0.5 + Math.random() * 0.8 };
}

// Devuelve true cuando toca soltar una burbuja (para el sonido y las partículas).
function actualizarCharco(c, dt) {
    c.burbuja -= dt;
    if (c.burbuja <= 0) { c.burbuja = 0.7 + Math.random() * 0.9; return true; }
    return false;
}

function tocaCharco(c, player) {
    if (Math.abs(player.x - c.x) > c.ancho / 2) return false;
    return player.y >= c.y - P.CHARCO_ALTO && player.y <= c.y + 8;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { P, crearPinchos, actualizarPinchos, tocaPinchos, crearRodillo, actualizarRodillo, tocaRodillo, crearCharco, actualizarCharco, tocaCharco };
}
if (typeof window !== 'undefined') {
    window.Peligros = { P, crearPinchos, actualizarPinchos, tocaPinchos, crearRodillo, actualizarRodillo, tocaRodillo, crearCharco, actualizarCharco, tocaCharco };
}
