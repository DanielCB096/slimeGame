// Mecánicas del Mundo 3 · Nivel 3 (Las Torres y el Tejado): ráfagas de viento periódicas
// que avisan, barren la zona empujando al jugador en el aire y luego dan una calma para saltar.
// Lógica pura, sin dibujo (se prueba con node --test).
(function () {
    'use strict';
    const T = Object.freeze({
        AVISO: 0.9,        // s de aviso antes de la ráfaga
        RACHA: 1.5,        // s que sopla y empuja
        CALMA: 1.6,        // s de calma para cruzar
        CICLO: 4.0,        // AVISO + RACHA + CALMA
        EMPUJE: 105        // px/s que empuja en el aire durante la racha
    });

    function estadoSegunT(t) {
        if (t < T.AVISO) return 'aviso';
        if (t < T.AVISO + T.RACHA) return 'racha';
        return 'calma';
    }

    function crearRafaga(x0, x1, y0, y1, dir, desfase = 0) {
        const t = ((desfase % T.CICLO) + T.CICLO) % T.CICLO;
        return {
            x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0, y1,
            dir: dir < 0 ? -1 : 1, t,
            estado: estadoSegunT(t)
        };
    }

    function crearRafagas(lista) {
        return (lista || []).map(([x0, x1, y0, y1, dir, desfase]) => crearRafaga(x0, x1, y0, y1, dir, desfase || 0));
    }

    function dentroRafaga(r, x, y) {
        return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
    }

    // Avanza el ciclo de una ráfaga. Devuelve el nuevo estado si cambió ('aviso' | 'racha' | 'calma').
    function actualizarRafaga(r, dt) {
        const antes = r.estado;
        r.t = (r.t + dt) % T.CICLO;
        r.estado = estadoSegunT(r.t);
        return r.estado !== antes ? r.estado : null;
    }

    // Devuelve eventos [{ tipo, rafaga }] de los cambios de estado.
    function actualizarRafagas(rafagas, dt) {
        const ev = [];
        for (const r of rafagas) {
            const tipo = actualizarRafaga(r, dt);
            if (tipo) ev.push({ tipo, rafaga: r });
        }
        return ev;
    }

    // Empuje horizontal (px/s) que sufre el jugador en (x, y): solo dentro de una ráfaga en 'racha'.
    function empujeEn(rafagas, x, y) {
        let e = 0;
        for (const r of rafagas) {
            if (r.estado === 'racha' && dentroRafaga(r, x, y)) e += r.dir * T.EMPUJE;
        }
        return e;
    }

    const api = { T, crearRafaga, crearRafagas, dentroRafaga, actualizarRafaga, actualizarRafagas, empujeEn };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (typeof window !== 'undefined') window.Tejado = api;
})();
