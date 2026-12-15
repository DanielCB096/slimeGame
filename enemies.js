// Enemigos de Slime Game: lógica pura, sin dibujo (se prueba con node --test).
'use strict';
// Escala: 1 m = 84 px, así los 5 m del lanzarrocas equivalen a su alcance de siempre (420 px).
const E = Object.freeze({
    METRO: 84,
    GRAVITY: 900,
    SPEAR_PATROL: 40,
    SPEAR_CHARGE: 110,            // 2.75x la velocidad de patrulla
    SPEAR_VISION: 378,            // 4.5 m de frente, a la misma altura
    SPEAR_HEIGHT: 30,
    SPEAR_WARN: 0.4,
    SPEAR_RECOVER: 0.8,
    SPIKES_SPEED: 32,
    THROWER_RANGE: 420,           // 5 m de detección y de alcance
    THROWER_AIM: 0.5,
    THROWER_COOLDOWN: 1.75,       // recarga de 1.5-2 s
    ROCK_GRAVITY: 600,
    ROCK_FLIGHT_MIN: 0.55,
    ROCK_FLIGHT_MAX: 1.15,
    ROCK_FLIGHT_DIV: 700,
    JUMPER_RADIUS: 210,           // 2.5 m
    JUMPER_VY: -350,              // sube ~68 px, como el salto máximo del slime
    JUMPER_RECOVER: 0.7,
    DART_AIM: 0.5,                // aviso antes de disparar
    DART_SHOOT: 0.15,             // fogonazo / retroceso
    DART_COOLDOWN: 1.6,           // recarga total desde el disparo
    DART_SPEED: 260,
    DART_Y: 19,                   // altura del dardo medida desde los pies del lanzadardos
    HIT_W: 24, HIT_H: 24
});

function createEnemy(type, x, y, opts = {}) {
    const quieto = type === 'thrower' || type === 'jumper' || type === 'dart';
    return {
        type, x, y, vx: 0, vy: 0, dir: opts.dir || -1, alive: true,
        cooldown: 0, charging: false, rocks: [], darts: [],
        state: quieto ? 'idle' : 'patrol',
        timer: 0, targetX: null,
        homeX: x, homeY: y, minX: opts.minX, maxX: opts.maxX
    };
}

const hayPiso = (x, y, dir, solidAt) => solidAt(x + dir * 10, y + 4);
const hayPared = (x, y, dir, solidAt) => solidAt(x + dir * 14, y - 10);

// Patrulla lenta de un lado a otro: respeta el área definida y el borde de la plataforma.
function patrullar(e, speed, dt, solidAt) {
    const paso = e.dir * speed * dt;
    if (e.minX !== undefined && e.x + paso < e.minX) { e.x = e.minX; e.dir = 1; return; }
    if (e.maxX !== undefined && e.x + paso > e.maxX) { e.x = e.maxX; e.dir = -1; return; }
    if (hayPiso(e.x, e.y, e.dir, solidAt)) e.x += paso;
    else e.dir *= -1;
}

// Lancero: patrulla, ve de frente a la misma altura, avisa 0.4 s, embiste y descansa 0.8 s.
function updateSpear(e, player, dt, solidAt) {
    if (e.state === 'patrol') {
        e.charging = false;
        const dx = player.x - e.x;
        const deFrente = dx * e.dir > 0;
        const mismaAltura = Math.abs(player.y - e.y) < E.SPEAR_HEIGHT;
        if (deFrente && mismaAltura && Math.abs(dx) <= E.SPEAR_VISION) {
            e.state = 'warn';
            e.timer = E.SPEAR_WARN;
            e.targetX = player.x;
            return;
        }
        patrullar(e, E.SPEAR_PATROL, dt, solidAt);
    } else if (e.state === 'warn') {
        e.timer -= dt;
        if (e.timer <= 0) {
            if (e.targetX !== null && e.targetX !== e.x) e.dir = e.targetX < e.x ? -1 : 1;
            e.state = 'charge';
            e.charging = true;
        }
    } else if (e.state === 'charge') {
        const nx = e.x + e.dir * E.SPEAR_CHARGE * dt;
        const alcanzo = e.targetX !== null && (e.dir > 0 ? nx >= e.targetX : nx <= e.targetX);
        if (alcanzo || hayPared(e.x, e.y, e.dir, solidAt) || !hayPiso(e.x, e.y, e.dir, solidAt)) {
            if (alcanzo) e.x = e.targetX;
            e.state = 'recover';
            e.charging = false;
            e.timer = E.SPEAR_RECOVER;
        } else {
            e.x = nx;
        }
    } else if (e.state === 'recover') {
        e.charging = false;
        e.timer -= dt;
        if (e.timer <= 0) {
            e.state = 'patrol';
            // si la embestida lo dejó fuera de su área definida, vuelve caminando
            if (e.minX !== undefined && e.x < e.minX) e.dir = 1;
            else if (e.maxX !== undefined && e.x > e.maxX) e.dir = -1;
        }
    }
}

function sueloEn(x, desdeY, solidAt) {
    for (let y = Math.floor(desdeY); y <= desdeY + 400; y++) {
        if (solidAt(x, y + 1)) return y;
    }
    return desdeY;
}

// Lanzarrocas: reposo fuera de 5 m, apunta 0.5 s, lanza al punto donde estabas y recarga 1.75 s.
function lanzarRoca(e, player, solidAt) {
    const dir = player.x < e.x ? -1 : 1;
    const sx = e.x + dir * 8, sy = e.y - 28;
    const tx = player.x, ty = sueloEn(tx, player.y, solidAt);
    let t = Math.max(E.ROCK_FLIGHT_MIN, Math.min(E.ROCK_FLIGHT_MAX, E.ROCK_FLIGHT_MIN + Math.abs(tx - sx) / E.ROCK_FLIGHT_DIV));
    // si el objetivo está por encima, alarga el vuelo para que la roca llegue cayendo
    const subida = sy - (ty - 6);
    if (subida > 0) t = Math.max(t, Math.sqrt(2 * subida / E.ROCK_GRAVITY) * 1.15);
    const vy = (ty - 6 - sy - 0.5 * E.ROCK_GRAVITY * t * t) / t;
    e.rocks.push({ x: sx, y: sy, vx: (tx - sx) / t, vy, T: t, flight: 0, targetX: tx, targetY: ty, alive: true });
}

function updateThrower(e, player, dt, solidAt) {
    if (e.cooldown > 0) e.cooldown = Math.max(0, e.cooldown - dt);
    const enRango = Math.abs(player.x - e.x) <= E.THROWER_RANGE;
    if (e.state === 'idle') {
        if (enRango && e.cooldown <= 0) { e.state = 'aim'; e.timer = E.THROWER_AIM; }
    } else if (e.state === 'aim') {
        if (!enRango) { e.state = 'idle'; e.timer = 0; }
        else {
            e.timer -= dt;
            if (e.timer <= 0) {
                lanzarRoca(e, player, solidAt);
                e.state = 'reload';
                e.cooldown = E.THROWER_COOLDOWN;
            }
        }
    } else if (e.state === 'reload') {
        if (e.cooldown <= 0) e.state = 'idle';
    }
}

// Saltarín: quieto; si el jugador salta dentro de su radio, salta al instante y luego descansa.
function updateJumper(e, player, dt) {
    if (e.state === 'idle') {
        const cerca = Math.hypot(player.x - e.x, player.y - e.y) <= E.JUMPER_RADIUS;
        const saltando = player.vy < 0 && !player.onGround;
        if (cerca && saltando) { e.state = 'air'; e.vy = E.JUMPER_VY; }
    } else if (e.state === 'air') {
        e.vy += E.GRAVITY * dt;
        e.y += e.vy * dt;
        if (e.vy > 0 && e.y >= e.homeY) {
            e.y = e.homeY; e.vy = 0;
            e.state = 'recover';
            e.timer = E.JUMPER_RECOVER;
        }
    } else if (e.state === 'recover') {
        e.timer -= dt;
        if (e.timer <= 0) e.state = 'idle';
    }
}

// Lanzadardos: sin límite de distancia; solo necesita tener al slime a la vista
// (de frente, a la altura de su dardo y con la línea despejada de paredes/plataformas).
function tieneVistaDardo(e, player, solidAt) {
    const dx = player.x - e.x;
    if (dx * e.dir <= 0) return false;
    const yDardo = e.y - E.DART_Y;
    if (yDardo < player.y - 38 || yDardo > player.y) return false;
    for (let x = e.x + e.dir * 22; (x - player.x) * e.dir < 0; x += e.dir * 8) {
        if (solidAt(x, yDardo)) return false;
    }
    return true;
}

function updateDart(e, player, dt, solidAt) {
    if (e.cooldown > 0) e.cooldown = Math.max(0, e.cooldown - dt);
    const ve = tieneVistaDardo(e, player, solidAt);
    if (e.state === 'idle') {
        if (ve && e.cooldown <= 0) { e.state = 'aim'; e.timer = E.DART_AIM; }
    } else if (e.state === 'aim') {
        if (!ve) { e.state = 'idle'; e.timer = 0; }
        else {
            e.timer -= dt;
            if (e.timer <= 0) {
                e.darts.push({ x: e.x + e.dir * 20, y: e.y - E.DART_Y, vx: e.dir * E.DART_SPEED, alive: true });
                e.state = 'shoot';
                e.timer = E.DART_SHOOT;
                e.cooldown = E.DART_COOLDOWN;
            }
        }
    } else if (e.state === 'shoot') {
        e.timer -= dt;
        if (e.timer <= 0) e.state = 'reload';
    } else if (e.state === 'reload') {
        if (e.cooldown <= 0) e.state = 'idle';
    }
}

function updateEnemy(e, player, dt, solidAt) {
    if (!e.alive) return e;
    if (e.type === 'spear') updateSpear(e, player, dt, solidAt);
    else if (e.type === 'spikes') { e.state = 'patrol'; patrullar(e, E.SPIKES_SPEED, dt, solidAt); }
    else if (e.type === 'thrower') updateThrower(e, player, dt, solidAt);
    else if (e.type === 'jumper') updateJumper(e, player, dt);
    else if (e.type === 'dart') updateDart(e, player, dt, solidAt);
    for (const r of e.rocks) {
        r.vy += E.ROCK_GRAVITY * dt;
        r.x += r.vx * dt; r.y += r.vy * dt;
        r.flight += dt;
        if ((r.vy > 0 && solidAt(r.x, r.y + 6)) || r.flight >= r.T) r.alive = false;
    }
    e.rocks = e.rocks.filter((r) => r.alive);
    for (const d of e.darts) {
        d.x += d.vx * dt;
        if (solidAt(d.x, d.y) || d.x < -80 || d.x > 4200) d.alive = false;
    }
    e.darts = e.darts.filter((d) => d.alive);
    return e;
}

// Resultado del contacto: 'stomp' (pisado), 'dash' (atravesado con dash) o 'damage'.
function touchResult(e, player, playerVy) {
    const dx = Math.abs(player.x - e.x), dy = Math.abs(player.y - e.y);
    if (dx > E.HIT_W || dy > E.HIT_H) return null;
    if (player.dashTime > 0) return 'dash';
    if (e.type === 'spikes') return 'damage';
    if (e.type === 'jumper' && e.state === 'air') return 'damage';
    const desdeArriba = playerVy > 0 && player.y - e.y < 14;
    return desdeArriba ? 'stomp' : 'damage';
}

const api = { E, createEnemy, updateEnemy, touchResult };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.Enemigos = api;
