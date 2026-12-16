// Controlador de plataformas 2D inspirado en el feel de Celeste (PICO-8).
// Código propio en JS; constantes en px/s con paso fijo de 1/30 s.
'use strict';

const C = Object.freeze({
    DT: 1 / 30,
    MAX_RUN: 90, SQUASH_RUN: 40, RUN_ACCEL: 600, RUN_FRICTION: 450, AIR_MULT: 0.65,
    GRAVITY: 900, MAX_FALL: 170, JUMP_SPEED: 230, VAR_JUMP_MULT: 0.45,
    COYOTE: 0.25, BUFFER: 0.15,
    DASH_SPEED: 240, DASH_TIME: 0.15, DASH_END_SPEED: 150, MAX_DASHES: 1,
    WALL_SLIDE: 40, WALL_JUMP_X: 140, WALL_JUMP_Y: 215,
    HIT_H: 38, SQUASH_H: 16,         // alto del slime de pie y aplastado (esquiva dardos)
    GLIDE_FALL: 55, GLIDE_DECEL: 3000, // Brisa: velocidad de caída al planear (manteniendo salto en el aire)
    TULA_RUN: 58, TULA_SHELL_RUN: 34, TULA_JUMP: 170, // Tula: lenta, salto bajo y caparazón con abajo
    RUPERTO_RUN: 72, RUPERTO_JUMP: 205 // Ruperto: más lento que el slime y salto más bajo; compensa con la lengua-gancho
});

function createPlayer(x, y, personaje = 'slime') {
    return {
        x, y, vx: 0, vy: 0, onGround: true, facing: 1, squashed: false, personaje,
        coyote: 0, buffer: 0, dashes: C.MAX_DASHES, dashTime: 0, dashX: 0, dashY: 0,
        prevJump: false, prevDash: false
    };
}

const appr = (v, target, step) => v < target ? Math.min(v + step, target) : Math.max(v - step, target);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function step(p, input, solidAt) {
    const dt = C.DT;
    const left = input.left ? 1 : 0, right = input.right ? 1 : 0;
    const move = right - left;
    const jumpHeld = Boolean(input.jump);
    const jumpStart = jumpHeld && !p.prevJump;
    const dashStart = Boolean(input.dash) && !p.prevDash;
    p.prevJump = jumpHeld; p.prevDash = Boolean(input.dash);

    // Tula metida en el caparazón (abajo): no salta
    const caparazon = p.personaje === 'tula' && Boolean(input.down);
    // buffer y coyote
    p.buffer = jumpStart && !caparazon ? C.BUFFER : Math.max(0, p.buffer - dt);
    if (p.onGround) { p.coyote = C.COYOTE; p.dashes = C.MAX_DASHES; } else { p.coyote = Math.max(0, p.coyote - dt); }

    if (dashStart && p.dashes > 0) {
        let dx = move, dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
        if (!dx && !dy) dx = p.facing;
        const len = Math.hypot(dx, dy) || 1;
        p.dashX = dx / len; p.dashY = dy / len;
        p.dashes -= 1; p.dashTime = C.DASH_TIME;
        p.vy = 0; p.vx = 0;
    }

    // paredes: el cuerpo está unos píxeles por encima de los pies
    const paredIzq = !p.onGround && solidAt && solidAt(p.x - 10, p.y - 10);
    const paredDer = !p.onGround && solidAt && solidAt(p.x + 10, p.y - 10);
    const pared = paredIzq ? -1 : paredDer ? 1 : 0;

    if (p.dashTime > 0) {
        p.squashed = false;
        p.dashTime -= dt;
        p.vx = p.dashX * C.DASH_SPEED;
        p.vy = p.dashY * C.DASH_SPEED;
        if (p.dashTime <= 0) { p.vx = p.dashX * C.DASH_END_SPEED; p.vy = 0; }
    } else {
        // aplastarse: mantener abajo aplana al slime (esquiva dardos, activa cuerdas/válvulas)
        p.squashed = Boolean(input.down);
        const maxRun = p.personaje === 'tula'
            ? (p.squashed && p.onGround ? C.TULA_SHELL_RUN : C.TULA_RUN)
            : p.personaje === 'ruperto'
                ? ((p.squashed && p.onGround) ? C.SQUASH_RUN : C.RUPERTO_RUN)
                : ((p.squashed && p.onGround) ? C.SQUASH_RUN : C.MAX_RUN);
        if (move) { p.facing = move; p.vx = appr(p.vx, move * maxRun, C.RUN_ACCEL * (p.onGround ? 1 : C.AIR_MULT) * dt); }
        else { p.vx = appr(p.vx, 0, C.RUN_FRICTION * dt); }
        const g = (p.vy < 0 && jumpHeld) ? C.GRAVITY * C.VAR_JUMP_MULT : C.GRAVITY;
        p.vy = Math.min(p.vy + g * dt, C.MAX_FALL);
        // deslizarse por la pared: frena la caída
        if (pared && p.vy > C.WALL_SLIDE) p.vy = C.WALL_SLIDE;
        if (p.buffer > 0 && pared && !caparazon) {
            // salto desde la pared: impulso hacia arriba y hacia fuera
            p.vy = -C.WALL_JUMP_Y; p.vx = -pared * C.WALL_JUMP_X; p.facing = -pared;
            p.buffer = 0; p.coyote = 0;
        } else if (p.buffer > 0 && p.coyote > 0 && !caparazon) {
            const velSalto = p.personaje === 'tula' ? C.TULA_JUMP : (p.personaje === 'ruperto' ? C.RUPERTO_JUMP : C.JUMP_SPEED);
            p.vy = -velSalto; p.buffer = 0; p.coyote = 0; p.onGround = false;
        }
        // Brisa (la murciélaga): si mantiene salto mientras cae, planea a 55 px/s en vez de caer a 170
        if (p.personaje === 'brisa' && !p.onGround && jumpHeld && p.vy > C.GLIDE_FALL) {
            p.vy = Math.max(C.GLIDE_FALL, p.vy - C.GLIDE_DECEL * dt);
        }
    }

    // integración por ejes con colisión sencilla
    const nx = p.x + p.vx * dt;
    if (!solidAt || !solidAt(nx, p.y)) p.x = nx; else p.vx = 0;
    const ny = p.y + p.vy * dt;
    if (solidAt && solidAt(p.x, ny)) {
        if (p.vy > 0) p.onGround = true;
        p.vy = 0; p.dashTime = 0;
    } else { p.y = ny; p.onGround = false; }
    p.x = clamp(p.x, 0, 100000);
    return p;
}

if (typeof module !== 'undefined' && module.exports) module.exports = { C, createPlayer, step, appr };
if (typeof window !== 'undefined') window.Controlador = { C, createPlayer, step, appr };
