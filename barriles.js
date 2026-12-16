// Mecánicas del Mundo 3 · Nivel 2 (El Interior de la Fortaleza): vigías con catapulta que
// avisan, lanzan un barril y lo hacen rodar por el suelo; el caparazón de Tula lo rebota.
// Lógica pura, sin dibujo (se prueba con node --test).
(function () {
    'use strict';
    const B = Object.freeze({
        VIGIA_RANGO: 520,       // px a los que detecta al jugador de frente
        VIGIA_APUNTA: 0.7,      // s de aviso antes de lanzar
        VIGIA_RECARGA: 2.4,     // s entre lanzamientos
        VIGIA_ALTO: 70,         // diferencia máxima de altura (misma planta)
        BARRIL_VEL: 95,         // px/s de rodadura
        BARRIL_RADIO: 11,       // radio del barril
        BARRIL_ALTO: 20,        // alto del barril (choque con el jugador)
        BARRIL_CHOQUE_X: 22,    // semiancho de choque barril-jugador
        BARRIL_VIDA: 7          // s antes de romperse solo
    });

    // --- Vigía con catapulta ----------------------------------------------------
    function crearVigia(x, y, opts = {}) {
        return {
            x, y, dir: opts.dir < 0 ? -1 : 1,
            rango: opts.rango == null ? B.VIGIA_RANGO : opts.rango,
            estado: 'reposo', t: 0
        };
    }
    function crearVigias(lista) {
        return (lista || []).map(([x, y, opts]) => crearVigia(x, y, opts));
    }

    // ¿Ve al jugador? De frente (con margen en los pies), dentro del alcance y en la misma planta.
    function veAlJugador(v, player) {
        if (!v || v.estado === 'derrotado' || !player) return false;
        const dx = player.x - v.x;
        if (dx * v.dir < -16 || Math.abs(dx) > v.rango) return false;
        return Math.abs(player.y - v.y) <= B.VIGIA_ALTO;
    }

    // Devuelve { tipo: 'avisa' | 'cancela' | 'lanza' } o null.
    function actualizarVigia(v, player, dt) {
        if (!v || v.estado === 'derrotado') return null;
        if (v.estado === 'reposo') {
            if (veAlJugador(v, player)) { v.estado = 'apunta'; v.t = 0; return { tipo: 'avisa' }; }
        } else if (v.estado === 'apunta') {
            if (!veAlJugador(v, player)) { v.estado = 'reposo'; v.t = 0; return { tipo: 'cancela' }; }
            v.t += dt;
            if (v.t >= B.VIGIA_APUNTA) { v.estado = 'recarga'; v.t = 0; return { tipo: 'lanza' }; }
        } else if (v.estado === 'recarga') {
            v.t += dt;
            if (v.t >= B.VIGIA_RECARGA) { v.estado = 'reposo'; v.t = 0; }
        }
        return null;
    }

    function derrotarVigia(v) {
        if (!v || v.estado === 'derrotado') return false;
        v.estado = 'derrotado';
        return true;
    }

    // --- Barril rodante ---------------------------------------------------------
    function crearBarril(x, y, dir, opts = {}) {
        const d = dir < 0 ? -1 : 1;
        return {
            x, y, dir: d,
            vx: d * (opts.vel == null ? B.BARRIL_VEL : opts.vel),
            giro: 0, vida: B.BARRIL_VIDA, estado: 'rueda', rebotado: false
        };
    }

    // Avanza el barril por el suelo. Devuelve 'rompe' si choca con una pared,
    // se acaba el suelo delante o se agota su vida; b.estado pasa a 'roto'.
    function actualizarBarril(b, dt, solidAt) {
        if (!b || b.estado !== 'rueda') return null;
        b.vida -= dt;
        if (b.vida <= 0) { b.estado = 'roto'; return 'rompe'; }
        const nx = b.x + b.vx * dt;
        const s = b.vx < 0 ? -1 : 1;
        if (solidAt && solidAt(nx + s * B.BARRIL_RADIO, b.y - B.BARRIL_ALTO * 0.5)) { b.estado = 'roto'; return 'rompe'; }
        if (solidAt && !solidAt(nx + s * (B.BARRIL_RADIO + 2), b.y + 2)) { b.estado = 'roto'; return 'rompe'; }
        b.x = nx;
        b.giro += Math.abs(b.vx) * dt;
        return null;
    }

    // ¿Choca con el jugador? alt = alto del cuerpo del jugador (38 normal, 26 con caparazón).
    function tocaBarril(b, player, alt = 38) {
        if (!b || b.estado !== 'rueda' || !player) return false;
        if (Math.abs(b.x - player.x) >= B.BARRIL_CHOQUE_X) return false;
        return b.y >= player.y - alt && b.y - B.BARRIL_ALTO <= player.y;
    }

    // El caparazón lo hace rebotar: invierte la dirección y sigue rodando.
    function rebotarBarril(b) {
        if (!b || b.estado !== 'rueda') return false;
        b.vx = -b.vx; b.dir = -b.dir; b.rebotado = true;
        return true;
    }

    const api = {
        B, crearVigia, crearVigias, veAlJugador, actualizarVigia, derrotarVigia,
        crearBarril, actualizarBarril, tocaBarril, rebotarBarril
    };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (typeof window !== 'undefined') window.Barriles = api;
})();
