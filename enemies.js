// Enemigos de Slime Game: lógica pura, sin dibujo (se prueba con node --test).
'use strict';
const E = Object.freeze({
    SPEAR_SPEED: 50, SPEAR_CHARGE: 110, SPEAR_CHARGE_RANGE: 70,
    THROWER_RANGE: 420, THROWER_COOLDOWN: 2, ROCK_VX: 110, ROCK_GRAVITY: 600,
    SPIKES_SPEED: 32, HIT_W: 24, HIT_H: 24
});

function createEnemy(type, x, y) {
    return { type, x, y, vx: 0, vy: 0, dir: -1, alive: true, cooldown: 1, charging: false, rocks: [] };
}

function haySuelo(x, y, solidAt) { return solidAt(x + 14, y + 4); }

function updateEnemy(e, player, dt, solidAt) {
    if (!e.alive) return e;
    const dx = player.x - e.x;
    if (e.type === 'spear') {
        // cuadrado rojo con lanza: persigue y embiste en línea recta; no cae de las plataformas
        e.dir = dx < 0 ? -1 : 1;
        e.charging = Math.abs(dx) < E.SPEAR_CHARGE_RANGE && Math.abs(player.y - e.y) < 30;
        const vel = e.charging ? E.SPEAR_CHARGE : E.SPEAR_SPEED;
        if (haySuelo(e.x + e.dir * vel * dt, e.y, solidAt)) e.x += e.dir * vel * dt;
    } else if (e.type === 'spikes') {
        // slime negro con casco y picos: lento, también respeta bordes
        e.dir = dx < 0 ? -1 : 1;
        if (haySuelo(e.x + e.dir * E.SPIKES_SPEED * dt, e.y, solidAt)) e.x += e.dir * E.SPIKES_SPEED * dt;
    } else if (e.type === 'thrower') {
        // lanzarrocas: quieto, lanza una piedra en parábola hacia el jugador cada 2 s
        e.cooldown -= dt;
        if (e.cooldown <= 0 && Math.abs(dx) < E.THROWER_RANGE) {
            e.cooldown = E.THROWER_COOLDOWN;
            const dir = dx < 0 ? -1 : 1;
            e.rocks.push({ x: e.x + dir * 12, y: e.y - 18, vx: dir * E.ROCK_VX, vy: -170, alive: true });
        }
    }
    for (const r of e.rocks) {
        r.vy += E.ROCK_GRAVITY * dt;
        r.x += r.vx * dt; r.y += r.vy * dt;
        if (r.vy > 0 && solidAt(r.x, r.y + 6)) r.alive = false;
    }
    e.rocks = e.rocks.filter((r) => r.alive);
    return e;
}

// Resultado del contacto: 'stomp' (pisado), 'dash' (atravesado con dash) o 'damage'.
function touchResult(e, player, playerVy) {
    const dx = Math.abs(player.x - e.x), dy = Math.abs(player.y - e.y);
    if (dx > E.HIT_W || dy > E.HIT_H) return null;
    if (player.dashTime > 0) return 'dash';
    const desdeArriba = playerVy > 0 && player.y - e.y < 14;
    if (e.type === 'spikes') return 'damage';
    return desdeArriba ? 'stomp' : 'damage';
}

const api = { E, createEnemy, updateEnemy, touchResult };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.Enemigos = api;
