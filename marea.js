// Mecánicas del Mundo 2 · La Cueva de la Marea Ácida: marea que sube y baja y plataformas que se hunden.
// Lógica pura, sin dibujo (se prueba con node --test).
(function () {
    'use strict';
    const M = Object.freeze({
        // Plataformas que se hunden: aguantan 2 s al pisarlas (1 s si el Saltarín las hunde con su peso).
        HUNDIR: 2.0,
        HUNDIR_DOBLE: 1.0,
        HUNDIR_BAJADA: 26,     // px que baja la plataforma mientras se hunde
        REAPARECE: 2.6,        // s hasta que vuelve a flotar a su altura
        ALTO: 14               // alto de la plataforma flotante
    });

    // --- Marea ácida ---------------------------------------------------------
    // Ciclo: sube (subida) -> alta (alta) -> baja (bajada) -> reposo abajo (reposo) -> ...
    // `retraso` > 0: la marea empieza abajo y espera ese tiempo antes de subir por primera vez.
    function crearMarea(z) {
        const m = {
            tipo: 'marea',
            x0: z.x0, x1: z.x1,
            yBaja: z.yBaja, yAlta: z.yAlta,
            subida: z.subida == null ? 4 : z.subida,
            alta: z.alta == null ? 2 : z.alta,
            bajada: z.bajada == null ? 4 : z.bajada,
            reposo: z.reposo == null ? 1.5 : z.reposo,
            t: -(z.retraso || 0),
            fase: 'reposo',
            progreso: 0,
            nivel: z.yBaja
        };
        return m;
    }

    function crearMareas(lista) {
        return (lista || []).map((z) => crearMarea(z));
    }

    function duracionMarea(m) {
        return m.subida + m.alta + m.bajada + m.reposo;
    }

    // Avanza la marea. Devuelve el nombre de la nueva fase si cambia en este paso, o null.
    function actualizarMarea(m, dt) {
        const antes = m.fase;
        m.t += dt;
        if (m.t < 0) {
            m.fase = 'reposo'; m.progreso = 0; m.nivel = m.yBaja;
            return antes === m.fase ? null : m.fase;
        }
        const periodo = duracionMarea(m);
        if (m.t >= periodo) m.t -= Math.floor(m.t / periodo) * periodo;
        const t = m.t;
        if (t < m.subida) {
            m.fase = 'sube';
            m.progreso = t / m.subida;
        } else if (t < m.subida + m.alta) {
            m.fase = 'alta';
            m.progreso = 1;
        } else if (t < m.subida + m.alta + m.bajada) {
            m.fase = 'baja';
            m.progreso = 1 - (t - m.subida - m.alta) / m.bajada;
        } else {
            m.fase = 'reposo';
            m.progreso = 0;
        }
        m.nivel = m.yBaja + (m.yAlta - m.yBaja) * m.progreso;
        return antes === m.fase ? null : m.fase;
    }

    function actualizarMareas(mareas, dt) {
        const ev = [];
        for (let i = 0; i < mareas.length; i++) {
            const fase = actualizarMarea(mareas[i], dt);
            if (fase) ev.push({ i, fase, marea: mareas[i] });
        }
        return ev;
    }

    // ¿Toca el ácido de la marea? (los pies del jugador por debajo de la superficie, dentro de la zona)
    function tocaMarea(m, player) {
        if (player.x < m.x0 || player.x > m.x1) return false;
        return player.y > m.nivel;
    }

    // --- Plataformas que se hunden --------------------------------------------
    function crearHundible(x, y, w, opts = {}) {
        return {
            tipo: 'hundible', x, y0: y, y, w, h: opts.h || M.ALTO,
            estado: 'firme', timer: 0, dy: 0, doble: Boolean(opts.doble),
            fase: (x * 0.013) % 6.283
        };
    }

    function crearHundibles(lista) {
        return (lista || []).map(([x, y, w, doble]) => crearHundible(x, y, w, { doble: Boolean(doble) }));
    }

    function solidHundible(pl, px, py) {
        if (pl.estado === 'hundida') return false;
        return px >= pl.x && px <= pl.x + pl.w && py > pl.y && py <= pl.y + pl.h;
    }

    function solidHundibles(plataformas, px, py) {
        for (const pl of plataformas) if (solidHundible(pl, px, py)) return true;
        return false;
    }

    // ¿El jugador está de pie encima? (los pies pueden quedar hasta 8 px por encima del borde)
    function dePieEnHundible(pl, player) {
        if (pl.estado === 'hundida') return false;
        if (player.x < pl.x - 4 || player.x > pl.x + pl.w + 4) return false;
        if (!player.onGround) return false;
        return player.y >= pl.y - 8 && player.y <= pl.y + 4;
    }

    // Avanza una plataforma. `pesoExtra` = hay un Saltarín encima (con doble=true se hunde el doble de rápido).
    function actualizarHundible(pl, player, dt, pesoExtra) {
        const ev = [];
        if (pl.estado === 'firme') {
            if (dePieEnHundible(pl, player)) {
                pl.estado = 'hundiendo';
                pl.timer = (pl.doble && pesoExtra) ? M.HUNDIR_DOBLE : M.HUNDIR;
                pl.dy = 0; pl.y = pl.y0;
                ev.push({ tipo: 'aviso' });
            }
        } else if (pl.estado === 'hundiendo') {
            const total = (pl.doble && pesoExtra) ? M.HUNDIR_DOBLE : M.HUNDIR;
            pl.timer -= dt;
            pl.dy = M.HUNDIR_BAJADA * Math.min(1, 1 - Math.max(0, pl.timer) / total);
            pl.y = pl.y0 + pl.dy;
            if (pl.timer <= 0) {
                pl.estado = 'hundida';
                pl.timer = M.REAPARECE;
                pl.dy = M.HUNDIR_BAJADA;
                pl.y = pl.y0 + pl.dy;
                ev.push({ tipo: 'hunde' });
            }
        } else if (pl.estado === 'hundida') {
            pl.timer -= dt;
            if (pl.timer <= 0) {
                pl.estado = 'firme'; pl.timer = 0; pl.dy = 0; pl.y = pl.y0;
                ev.push({ tipo: 'reaparece' });
            }
        }
        return ev;
    }

    // opts.pesoExtra: booleano o función (i, pl) => bool
    function actualizarHundibles(plataformas, player, dt, opts = {}) {
        const ev = [];
        for (let i = 0; i < plataformas.length; i++) {
            const pl = plataformas[i];
            const peso = typeof opts.pesoExtra === 'function' ? Boolean(opts.pesoExtra(i, pl)) : Boolean(opts.pesoExtra);
            for (const e of actualizarHundible(pl, player, dt, peso)) ev.push({ ...e, i, pl });
        }
        return ev;
    }

    const api = {
        M, crearMarea, crearMareas, duracionMarea, actualizarMarea, actualizarMareas, tocaMarea,
        crearHundible, crearHundibles, solidHundible, solidHundibles, dePieEnHundible, actualizarHundible, actualizarHundibles
    };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (typeof window !== 'undefined') window.Marea = api;
})();
