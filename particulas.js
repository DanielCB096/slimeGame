// T1-07 / T0-09: sistema de partículas para las arenas de jefes.
// Lógica pura sin DOM (el dibujo lo hace escenaJefe.js con Canvas 2D).
// Formas: polvo, linea (líneas de velocidad), estrella (orbitando), chispa y astilla.
// El azar se puede inyectar con opciones.rnd() para pruebas deterministas.
'use strict';
(() => {
    const limitar = (v) => Math.max(0, Math.min(1, v));
    const rnd = (op, a, b) => {
        const r = op && typeof op.rnd === 'function' ? op.rnd() : Math.random();
        return a + (b - a) * limitar(r);
    };
    const azar = (op, a, b) => (op && typeof op.rnd === 'function' ? a + (b - a) * limitar(op.rnd()) : a + Math.random() * (b - a));

    function crearSistema() {
        return { items: [], t: 0 };
    }

    function limpiar(S) {
        S.items.length = 0;
        S.t = 0;
        return S;
    }

    function meter(S, p) {
        S.items.push(p);
        return p;
    }

    // Nube de polvo: crece y se desvanece. op: { n, vx, vy, escala, rnd }
    function polvo(S, x, y, op = {}) {
        const n = op.n == null ? 3 : op.n;
        const esc = op.escala == null ? 1 : op.escala;
        const out = [];
        for (let k = 0; k < n; k++) {
            out.push(meter(S, {
                tipo: 'polvo',
                x: x + rnd(op, -7, 7),
                y: y + rnd(op, -3, 1),
                vx: rnd(op, -16, 16) + (op.vx || 0),
                vy: rnd(op, -26, -8) + (op.vy || 0),
                r: rnd(op, 4.5, 8.5) * esc,
                crece: rnd(op, 10, 22) * esc,
                vida: 0, dur: rnd(op, 0.32, 0.55),
                color: op.color || 'claro'
            }));
        }
        return out;
    }

    // Línea de velocidad horizontal que sale disparada hacia dirViento (-1 izq, +1 der).
    function lineaVelocidad(S, x, y, dirViento, op = {}) {
        return meter(S, {
            tipo: 'linea', x, y,
            vx: (dirViento < 0 ? -1 : 1) * rnd(op, 300, 460),
            largo: rnd(op, 22, 56), grosor: rnd(op, 1.6, 2.6),
            vida: 0, dur: rnd(op, 0.16, 0.28)
        });
    }

    // Estrellas amarillas orbitando alrededor de (cx, cy). Si op.sigue es true,
    // el centro sigue al ancla que se pasa a actualizarParticulas (pies del jefe)
    // con desplazamiento (op.dx, op.dy).
    function estrellasOrbitales(S, cx, cy, op = {}) {
        const n = op.n == null ? 4 : op.n;
        const rx = op.rx == null ? 46 : op.rx;
        const ry = op.ry == null ? 14 : op.ry;
        const dur = op.dur == null ? 1.15 : op.dur;
        const out = [];
        for (let k = 0; k < n; k++) {
            out.push(meter(S, {
                tipo: 'estrella', vida: 0, dur: dur + rnd(op, -0.06, 0.04),
                r: rnd(op, 7, 10), giro: rnd(op, -1.2, 1.2),
                orbita: {
                    cx, cy, dx: op.dx == null ? 0 : op.dx, dy: op.dy == null ? 0 : op.dy,
                    rx, ry, ang: (k / n) * Math.PI * 2 + rnd(op, -0.25, 0.25),
                    vel: op.vel == null ? 2.9 : op.vel, sigue: Boolean(op.sigue)
                }
            }));
        }
        return out;
    }

    // Chispas de impacto contra los pinchos: salen hacia dirCentro y hacia arriba.
    function chispasImpacto(S, x, y, dirCentro, op = {}) {
        const n = op.n == null ? 8 : op.n;
        const dc = dirCentro < 0 ? -1 : 1;
        const out = [];
        for (let k = 0; k < n; k++) {
            const ang = rnd(op, -1.15, 1.15);
            const vel = rnd(op, 90, 260);
            out.push(meter(S, {
                tipo: 'chispa', x, y: y + rnd(op, -10, 10),
                vx: dc * Math.cos(ang) * vel, vy: Math.sin(ang) * vel - rnd(op, 10, 60),
                largo: rnd(op, 5, 10), g: 380,
                vida: 0, dur: rnd(op, 0.25, 0.5)
            }));
        }
        return out;
    }

    // Astillas (madera o piedra) que saltan con gravedad. op: { dir, color, rnd }
    function astillas(S, x, y, n = 5, op = {}) {
        const dir = op.dir == null ? -1 : (op.dir < 0 ? -1 : 1);
        const out = [];
        for (let k = 0; k < n; k++) {
            out.push(meter(S, {
                tipo: 'astilla', x: x + rnd(op, -6, 6), y: y + rnd(op, -14, 6),
                vx: dir * rnd(op, 30, 150), vy: rnd(op, -210, -80),
                rot: rnd(op, 0, 6.28), vr: rnd(op, -9, 9), tam: rnd(op, 3, 6),
                color: op.color || 'piedra', g: 640,
                vida: 0, dur: rnd(op, 0.55, 0.9)
            }));
        }
        return out;
    }

    // Avanza las partículas dt segundos y elimina las agotadas. Devuelve cuántas quedan.
    function actualizarParticulas(S, dt, ancla) {
        S.t += dt;
        const arr = S.items;
        for (let i = arr.length - 1; i >= 0; i--) {
            const p = arr[i];
            p.vida += dt;
            if (p.vida >= p.dur) { arr.splice(i, 1); continue; }
            switch (p.tipo) {
            case 'polvo':
                p.x += p.vx * dt; p.y += p.vy * dt;
                p.vx *= Math.max(0, 1 - 2.4 * dt);
                p.vy = p.vy * Math.max(0, 1 - 1.2 * dt) - 6 * dt;
                p.r += p.crece * dt;
                break;
            case 'linea':
                p.x += p.vx * dt;
                break;
            case 'chispa':
                p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt;
                p.vx *= Math.max(0, 1 - 1.5 * dt);
                break;
            case 'astilla':
                p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.rot += p.vr * dt;
                break;
            case 'estrella':
                if (p.orbita.sigue && ancla) {
                    p.orbita.cx = ancla.x + p.orbita.dx;
                    p.orbita.cy = ancla.y + p.orbita.dy;
                }
                break;
            default:
                break;
            }
        }
        return arr.length;
    }

    // Posición, radio y giro (radianes) de una estrella orbital en su vida actual.
    function posicionEstrella(p) {
        const o = p.orbita;
        const a = o.ang + o.vel * p.vida;
        return {
            x: o.cx + o.rx * Math.cos(a),
            y: o.cy + o.ry * Math.sin(a),
            r: p.r * (0.8 + 0.25 * Math.sin(a)),
            giro: p.giro + 2.2 * p.vida
        };
    }

    // 10 puntos de una estrella de 5 puntas (alternando radio exterior e interior).
    function puntosEstrella(cx, cy, r, ang = 0) {
        const pts = [];
        for (let k = 0; k < 10; k++) {
            const a = ang + k * Math.PI / 5 - Math.PI / 2;
            const rr = (k % 2 === 0) ? r : r * 0.46;
            pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
        }
        return pts;
    }

    const api = {
        crearSistema, limpiar, polvo, lineaVelocidad, estrellasOrbitales,
        chispasImpacto, astillas, actualizarParticulas, posicionEstrella, puntosEstrella, azar
    };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (typeof window !== 'undefined') window.Particulas = api;
})();
