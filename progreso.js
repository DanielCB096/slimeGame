// Guardado del avance de la aventura: nivel más alto alcanzado y final completado.
// Se guarda en localStorage ('slime-progreso'): { nivel: 1..12, completado: boolean }.
// nivel 12 = jefe final (Capitán Cerbatana) pendiente.
(function () {
    'use strict';
    const CLAVE = 'slime-progreso';
    const NOMBRES = {
        1: 'Pradera', 2: 'Colinas de la Pradera', 3: 'El Acantilado al Atardecer',
        4: 'El Bosque Sombrío', 5: 'La Cueva de la Marea Ácida', 6: 'El Lago de Ácido',
        7: 'El Camino a la Fortaleza', 8: 'El Interior de la Fortaleza', 9: 'Las Torres y el Tejado',
        10: 'Cueva luminosa', 11: 'Ruinas del atardecer', 12: 'Jefe final: Capitán Cerbatana'
    };

    function leer() {
        try {
            const d = JSON.parse(localStorage.getItem(CLAVE) || 'null');
            if (d && Number.isFinite(Number(d.nivel))) {
                const nivel = Math.max(1, Math.min(12, Math.floor(Number(d.nivel))));
                return { nivel, completado: Boolean(d.completado) };
            }
        } catch (e) { /* sin localStorage o JSON roto */ }
        return { nivel: 1, completado: false };
    }

    function guardar(nivel, completado = false) {
        const n = Math.max(1, Math.min(12, Math.floor(Number(nivel) || 1)));
        const estado = { nivel: n, completado: Boolean(completado) };
        try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch (e) { /* sin localStorage */ }
        return estado;
    }

    // Registra que se ha entrado en el nivel n (1..11). No retrocede el avance si se repite un nivel,
    // salvo que se empiece una aventura nueva (nivel 1) después de haber completado el juego.
    function registrarNivel(n) {
        const p = leer();
        if (p.completado) {
            if (n <= 1) return guardar(1, false);
            return p;
        }
        if (n > p.nivel) return guardar(n, false);
        return p;
    }

    function marcarFinalJefePendiente() {
        const p = leer();
        if (!p.completado) return guardar(12, false);
        return p;
    }

    function marcarCompletado() { return guardar(12, true); }
    function borrar() { try { localStorage.removeItem(CLAVE); } catch (e) { /* sin localStorage */ } }

    const api = { CLAVE, NOMBRES, leer, guardar, registrarNivel, marcarFinalJefePendiente, marcarCompletado, borrar };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (typeof window !== 'undefined') window.Progreso = api;
})();
