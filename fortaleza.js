// Mecánicas del Mundo 3 · El Camino a la Fortaleza: redes trampa que atrapan ~2 s y el rescate de Tula
// (tres rebotes de dardo en su caparazón cortan las cuerdas de la red grande).
// Lógica pura, sin dibujo (se prueba con node --test).
(function () {
    'use strict';
    const F = Object.freeze({
        RED_DURACION: 2.0,       // s que la red deja colgado al slime
        RED_ENFRIAR: 1.6,        // s antes de poder volver a activarse
        RED_ANCHO: 24,           // semiancho horizontal de la zona de la red
        RED_ALTO: 38,            // alto del cuerpo del slime para el choque con la red
        RED_MEce: 22,            // px que se puede uno mecer a izquierda/derecha colgado
        TULA_RADIO: 18,          // semiancho del caparazón que rebota los dardos
        TULA_ALTO: 58,           // alto del caparazón desde el suelo
        TULA_REBOTES: 3          // rebotes necesarios para abrir la red grande
    });

    // --- Red trampa -----------------------------------------------------------
    // y = altura a la que quedan los pies del slime cuando la red lo atrapa (colgado).
    function crearRed(x, y, opts = {}) {
        return {
            tipo: 'red', x, y,
            ancho: opts.ancho == null ? F.RED_ANCHO : opts.ancho,
            duracion: opts.duracion == null ? F.RED_DURACION : opts.duracion,
            estado: 'lista', t: 0, enfriar: 0
        };
    }
    function crearRedes(lista) {
        return (lista || []).map(([x, y]) => crearRed(x, y));
    }

    // ¿El slime entra en la red? (pasa por debajo o salta a través de su zona)
    function tocaRed(red, player) {
        if (!red || red.estado !== 'lista') return false;
        if (Math.abs(player.x - red.x) > red.ancho) return false;
        // los pies del slime entre un poco por encima de la red y ~70 px por debajo (pasar por debajo andando)
        return player.y >= red.y - 12 && player.y <= red.y + 70;
    }

    function atraparRed(red) {
        if (!red || red.estado !== 'lista') return false;
        red.estado = 'atrapa'; red.t = 0;
        return true;
    }

    // Devuelve 'suelta' cuando termina de colgar, 'lista' cuando se rearma, o null.
    function actualizarRed(red, dt) {
        if (red.estado === 'atrapa') {
            red.t += dt;
            if (red.t >= red.duracion) {
                red.estado = 'enfriar';
                red.t = 0;
                red.enfriar = F.RED_ENFRIAR;
                return 'suelta';
            }
        } else if (red.estado === 'enfriar') {
            red.enfriar -= dt;
            if (red.enfriar <= 0) { red.enfriar = 0; red.estado = 'lista'; return 'lista'; }
        }
        return null;
    }

    function actualizarRedes(redes, dt) {
        const ev = [];
        for (let i = 0; i < redes.length; i++) {
            const e = actualizarRed(redes[i], dt);
            if (e) ev.push({ tipo: e, i, red: redes[i] });
        }
        return ev;
    }

    // --- Rescate de Tula: 3 dardos que rebotan en su caparazón cortan la red grande ---
    function crearRescateTula(x, y, puntoX, opts = {}) {
        return {
            x, y, puntoX,
            estado: 'atrapada', rebotes: 0,
            cuerdas: opts.cuerdas == null ? F.TULA_REBOTES : opts.cuerdas,
            t: 0, ultimoRebote: -1
        };
    }

    // ¿El dardo impacta en el caparazón de Tula? (dardo en vuelo, a la altura de la concha)
    function tocaCaparazon(tula, dardo) {
        if (!tula || tula.estado !== 'atrapada' || !dardo || dardo.stuck || !dardo.alive) return false;
        if (Math.abs(dardo.x - tula.x) > F.TULA_RADIO) return false;
        return dardo.y >= tula.y - F.TULA_ALTO && dardo.y <= tula.y - 2;
    }

    // Registra el rebote. Devuelve true cuando el golpe abre la red (3.er rebote).
    function reboteEnTula(tula) {
        if (!tula || tula.estado !== 'atrapada') return false;
        tula.rebotes += 1;
        tula.t = 0;
        if (tula.rebotes >= tula.cuerdas) {
            tula.estado = 'libre';
            return true;
        }
        return false;
    }

    function actualizarTula(tula, dt) {
        if (tula) tula.t += dt;
        return tula;
    }

    const api = {
        F, crearRed, crearRedes, tocaRed, atraparRed, actualizarRed, actualizarRedes,
        crearRescateTula, tocaCaparazon, reboteEnTula, actualizarTula
    };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (typeof window !== 'undefined') window.Fortaleza = api;
})();
