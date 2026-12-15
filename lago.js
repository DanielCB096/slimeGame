// Mecánicas del Mundo 2 · El Lago de Ácido: balsas que se mueven solas, válvulas que bajan el lago,
// el nivel del lago y las corrientes de aire caliente.
// Lógica pura, sin dibujo (se prueba con node --test).
(function () {
    'use strict';
    const L = Object.freeze({
        BALSA_VEL: 60,
        VALVULA_ANCHO: 22,       // semiancho de la válvula (48x48 visual)
        VALVULA_ALTO: 22,
        LAGO_VEL: 55,            // px/s a los que baja la superficie del lago al prensar una válvula
        SUMERGIR_MARGEN: 0
    });

    // --- Balsas: plataformas que se mueven solas -------------------------------
    // opts: { x0, x1 (rango del borde izquierdo), vel, dir, tipo: 'vaiven' | 'rio' }
    function crearBalsa(x, y, w, opts = {}) {
        return {
            tipo: opts.tipo || 'vaiven',
            x: opts.x0 == null ? x : opts.x0, y, w, h: opts.h || 14,
            x0: opts.x0 == null ? x : opts.x0,
            x1: opts.x1 == null ? x : opts.x1,
            vel: opts.vel || L.BALSA_VEL,
            dir: opts.dir || 1,
            xAntes: opts.x0 == null ? x : opts.x0
        };
    }

    function crearBalsas(lista) {
        return (lista || []).map((b) => {
            if (Array.isArray(b)) return crearBalsa(b[0], b[1], b[2], { x0: b[3], x1: b[4], vel: b[5], tipo: b[6] });
            return crearBalsa(b.x == null ? b.x0 : b.x, b.y, b.w, b);
        });
    }

    function actualizarBalsa(b, dt) {
        b.xAntes = b.x;
        if (b.tipo === 'rio') {
            b.x += b.vel * dt;
            if (b.x > b.x1) b.x = b.x0; // vuelve a aparecer por la orilla como un río
        } else {
            b.x += b.dir * b.vel * dt;
            if (b.x >= b.x1) { b.x = b.x1; b.dir = -1; }
            else if (b.x <= b.x0) { b.x = b.x0; b.dir = 1; }
        }
        return b;
    }

    function actualizarBalsas(balsas, dt) {
        for (const b of balsas) actualizarBalsa(b, dt);
        return balsas;
    }

    function solidBalsa(b, x, y) {
        return x >= b.x && x <= b.x + b.w && y > b.y && y <= b.y + b.h;
    }

    function solidBalsas(balsas, x, y) {
        for (const b of balsas) if (solidBalsa(b, x, y)) return true;
        return false;
    }

    function dePieEnBalsa(b, player) {
        if (player.x < b.x - 4 || player.x > b.x + b.w + 4) return false;
        if (!player.onGround) return false;
        return player.y >= b.y - 8 && player.y <= b.y + 4;
    }

    // --- Válvulas de práctica: se prensan cayendo encima con abajo ---------------
    function crearValvula(x, y, opts = {}) {
        return { x, y, estado: 'cerrada', t: 0, paso: opts.paso || 1 };
    }

    function crearValvulas(lista) {
        return (lista || []).map(([x, y, paso], i) => crearValvula(x, y, { paso: paso == null ? i + 1 : paso }));
    }

    // La válvula es sólida (sobresale de la plataforma) mientras está cerrada.
    function solidValvula(v, x, y) {
        if (v.estado !== 'cerrada') return false;
        return Math.abs(x - v.x) <= L.VALVULA_ANCHO && y > v.y && y <= v.y + L.VALVULA_ALTO;
    }

    function solidValvulas(valvulas, x, y) {
        for (const v of valvulas) if (solidValvula(v, x, y)) return true;
        return false;
    }

    // Solo se prensa cayendo desde arriba con el movimiento hacia abajo (aplastado) pulsado.
    function tocaValvula(v, player, vyAntes) {
        if (!v || v.estado !== 'cerrada') return false;
        if (!player.squashed) return false;
        if (!(vyAntes > 40)) return false;
        if (Math.abs(player.x - v.x) > L.VALVULA_ANCHO - 2) return false;
        return player.y >= v.y - 8 && player.y <= v.y + 14;
    }

    function prensarValvula(v) {
        if (!v || v.estado !== 'cerrada') return false;
        v.estado = 'prensa';
        v.t = 0;
        return true;
    }

    function actualizarValvula(v, dt) {
        if (v.estado === 'prensa') v.t += dt;
        return v;
    }

    // --- Lago de ácido: nivel que baja con las válvulas ----------------------------
    function crearLago(z = {}) {
        const yIni = z.yIni == null ? 330 : z.yIni;
        const y1 = z.y1 == null ? yIni + 42 : z.y1;
        const y2 = z.y2 == null ? y1 + 42 : z.y2;
        return {
            x0: z.x0 == null ? 0 : z.x0, x1: z.x1 == null ? 100000 : z.x1,
            yIni, y1, y2, nivel: yIni, objetivo: yIni, vel: z.vel || L.LAGO_VEL, bajando: false
        };
    }

    // paso 1 -> y1 (primera válvula); paso 2 (o más) -> y2 (segunda válvula).
    function bajarLago(lago, paso) {
        const destino = paso <= 1 ? lago.y1 : lago.y2;
        if (destino <= lago.objetivo) return false;
        lago.objetivo = destino;
        lago.bajando = true;
        return true;
    }

    // Devuelve 'bajando' mientras se mueve, 'llega' al alcanzar el objetivo y null si no cambia.
    function actualizarLago(lago, dt) {
        if (lago.nivel >= lago.objetivo) { lago.bajando = false; return null; }
        const antes = lago.nivel;
        lago.nivel = Math.min(lago.objetivo, lago.nivel + lago.vel * dt);
        if (lago.nivel >= lago.objetivo) {
            lago.nivel = lago.objetivo; lago.bajando = false;
            return 'llega';
        }
        return lago.nivel !== antes ? 'bajando' : null;
    }

    // ¿Toca el ácido del lago? (pies bajo la superficie y dentro del rango horizontal)
    function tocaLago(lago, player) {
        if (player.x < lago.x0 || player.x > lago.x1) return false;
        return player.y > lago.nivel;
    }

    // ¿Está seco un apoyo cuya superficie está en `y`? (por encima de la superficie del ácido)
    function secoEnLago(lago, y) {
        return y < lago.nivel;
    }

    // --- Corrientes de aire caliente (empujan a Brisa) ------------------------------
    function crearCorrientes(lista) {
        return (lista || []).map(([x0, x1, y0, y1, vx]) => ({ x0, x1, y0, y1, vx: vx == null ? 70 : vx }));
    }

    function dentroCorriente(c, x, y) {
        return x >= c.x0 && x <= c.x1 && y >= c.y0 && y <= c.y1;
    }

    const api = {
        L, crearBalsa, crearBalsas, actualizarBalsa, actualizarBalsas, solidBalsa, solidBalsas, dePieEnBalsa,
        crearValvula, crearValvulas, solidValvula, solidValvulas, tocaValvula, prensarValvula, actualizarValvula,
        crearLago, bajarLago, actualizarLago, tocaLago, secoEnLago,
        crearCorrientes, dentroCorriente
    };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (typeof window !== 'undefined') window.Lago = api;
})();
