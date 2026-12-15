// Mecánicas del Mundo 2 · El Bosque Sombrío: honguito de esporas, lianas columpio y la jaula de Brisa.
// Lógica pura, sin dibujo (se prueba con node --test).
(function () {
    'use strict';
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    const B = Object.freeze({
        // Honguito de esporas: cada ~3 s avisa (se infla) y suelta una nube que duerme 1 s sin quitar vida.
        HONGO_CICLO: 3.0,
        HONGO_AVISO: 0.45,
        ESPORA_DUR: 1.7,
        ESPORA_R_MIN: 10,
        ESPORA_R_MAX: 30,
        ESPORA_ALTO: 34,           // centro de la nube sobre los pies del hongo
        DORMIR: 1.0,

        // Lianas columpio: péndulo con gravedad; al soltarse se conserva la velocidad tangencial.
        MANOS: 32,                 // altura de las manos del slime sobre sus pies
        AGARRE_RADIO: 26,
        LIANA_LARGO: 92,
        LIANA_GRAVED: 900,
        LIANA_IMPULSO: 2.5,        // velocidad angular inicial al agarrarse (rad/s)
        LIANA_BOMBEO: 2.4,         // aceleración angular con izquierda/derecha
        LIANA_OMEGA_MAX: 3.4,
        LIANA_ANG_MAX: 1.1,
        LIANA_ENFRIAR: 0.45,       // tiempo antes de poder volver a agarrarla
        LIANA_CUERPO: 30,          // los pies del slime cuelgan 30 px por debajo del nudo de la liana

        // Cuerda de la jaula de Brisa: se rompe cayendo encima con abajo pulsado.
        JAULA_ANCHO: 9,            // semiancho del nudo sólido
        JAULA_ALTO: 6,
        JAULA_CAIDA: 46            // lo que cae la jaula hacia el ácido al romperse la cuerda
    });

    // --- Honguito de esporas ------------------------------------------------
    function crearHongo(x, y, retraso = 0.8) {
        return { tipo: 'hongo', x, y, homeY: y, timer: retraso, infla: false, nube: null, fase: (x * 0.013) % 6.283 };
    }

    function crearHongos(lista) {
        return (lista || []).map(([x, y, retraso], i) => crearHongo(x, y, retraso == null ? 0.8 + i * 0.5 : retraso));
    }

    function actualizarHongo(h, dt) {
        const ev = [];
        h.timer -= dt;
        if (h.timer <= 0) {
            if (!h.infla) {
                h.infla = true;
                h.timer = B.HONGO_AVISO;
                ev.push({ tipo: 'aviso', x: h.x, y: h.y });
            } else {
                h.infla = false;
                h.timer = B.HONGO_CICLO;
                h.nube = { x: h.x, y: h.y - B.ESPORA_ALTO, t: 0, dur: B.ESPORA_DUR, r: B.ESPORA_R_MIN };
                ev.push({ tipo: 'esporas', x: h.x, y: h.y - B.ESPORA_ALTO });
            }
        }
        if (h.nube) {
            const n = h.nube;
            n.t += dt;
            const k = Math.min(1, n.t / 0.55);
            n.r = B.ESPORA_R_MIN + (B.ESPORA_R_MAX - B.ESPORA_R_MIN) * k;
            n.y += 4 * dt; // la nube sube despacio
            if (n.t >= n.dur) {
                h.nube = null;
                ev.push({ tipo: 'nubeFin', x: h.x, y: h.y - B.ESPORA_ALTO });
            }
        }
        return ev;
    }

    function actualizarHongos(hongos, dt) {
        const ev = [];
        for (const h of hongos) {
            const e = actualizarHongo(h, dt);
            for (const x of e) ev.push(x);
        }
        return ev;
    }

    // ¿Las esporas activas tocan el cuerpo del slime? (centro del slime a 19 px sobre sus pies)
    function tocaEsporas(hongos, player) {
        const py = player.y - 19;
        for (const h of hongos) {
            const n = h.nube;
            if (!n) continue;
            const dx = player.x - n.x, dy = py - n.y;
            if (dx * dx + dy * dy <= n.r * n.r) return true;
        }
        return false;
    }

    // --- Lianas columpio ----------------------------------------------------
    function crearLiana(ax, ay, opts = {}) {
        return {
            ax, ay, largo: opts.largo || B.LIANA_LARGO,
            estado: 'quieta', theta: 0, omega: 0, t: 0,
            fase: opts.fase == null ? (ax * 0.011) % 6.283 : opts.fase,
            enfriar: 0
        };
    }

    function crearLianas(lista) {
        return (lista || []).map(([ax, ay, largo], i) => crearLiana(ax, ay, { largo, fase: 0.7 + i * 1.1 }));
    }

    // Nudo de la liana (donde se agarra el slime).
    function puntoLiana(l) {
        return { x: l.ax + Math.sin(l.theta) * l.largo, y: l.ay + Math.cos(l.theta) * l.largo };
    }

    // Posición del slime colgado (los pies cuelgan por debajo del nudo).
    function cuerpoColgando(l) {
        const b = puntoLiana(l);
        return { x: b.x, y: b.y + B.LIANA_CUERPO };
    }

    // Liana libre: se balancea suavemente; si acaba de soltarse, vuelve a la vertical.
    function actualizarLiana(l, dt) {
        if (l.enfriar > 0) l.enfriar = Math.max(0, l.enfriar - dt);
        if (l.estado === 'colgada') return l;
        l.t += dt;
        const reposo = 0.13 * Math.sin(l.t * 1.7 + l.fase);
        if (l.enfriar > 0) l.theta += (reposo - l.theta) * Math.min(1, dt * 6);
        else l.theta = reposo;
        l.omega = 0;
        return l;
    }

    function actualizarLianas(lianas, dt) {
        for (const l of lianas) actualizarLiana(l, dt);
        return lianas;
    }

    // ¿Puede el slime agarrarse? En el aire, con las manos cerca del nudo y la liana disponible.
    function puedeAgarrar(l, player) {
        if (l.estado !== 'quieta' || l.enfriar > 0 || player.onGround) return false;
        const b = puntoLiana(l);
        const dx = player.x - b.x, dy = (player.y - B.MANOS) - b.y;
        return dx * dx + dy * dy <= B.AGARRE_RADIO * B.AGARRE_RADIO;
    }

    // Se agarra con impulso en la dirección en la que iba (o mira) el slime.
    function agarrarLiana(l, player) {
        const dir = player.vx > 20 ? 1 : (player.vx < -20 ? -1 : (player.facing >= 0 ? 1 : -1));
        l.estado = 'colgada';
        l.theta = 0;
        l.omega = dir * B.LIANA_IMPULSO;
        l.t = 0;
        l.enfriar = 0;
        return l;
    }

    // Péndulo mientras está colgado. input.right / input.left bombean el columpio.
    function actualizarColgada(l, dt, input) {
        const pump = ((input && input.right ? 1 : 0) - (input && input.left ? 1 : 0));
        l.omega += pump * B.LIANA_BOMBEO * dt;
        l.omega += -(B.LIANA_GRAVED / l.largo) * Math.sin(l.theta) * dt;
        l.omega *= Math.max(0, 1 - 0.12 * dt);
        l.omega = clamp(l.omega, -B.LIANA_OMEGA_MAX, B.LIANA_OMEGA_MAX);
        l.theta += l.omega * dt;
        if (l.theta > B.LIANA_ANG_MAX) { l.theta = B.LIANA_ANG_MAX; if (l.omega > 0) l.omega = 0; }
        else if (l.theta < -B.LIANA_ANG_MAX) { l.theta = -B.LIANA_ANG_MAX; if (l.omega < 0) l.omega = 0; }
        return l;
    }

    function reiniciarLiana(l, enfriar) {
        l.estado = 'quieta';
        l.omega = 0;
        l.t = 0;
        l.enfriar = enfriar == null ? B.LIANA_ENFRIAR : enfriar;
        return l;
    }

    // Soltar el columpio: velocidad tangencial (x, y) para el controlador.
    function soltarLiana(l) {
        const vx = clamp(Math.cos(l.theta) * l.largo * l.omega, -300, 300);
        const vy = clamp(-Math.sin(l.theta) * l.largo * l.omega, -280, 180);
        reiniciarLiana(l, B.LIANA_ENFRIAR);
        return { vx, vy };
    }

    // Soltar sin impulso (por ejemplo si un dardo te da y te suelta).
    function soltarLianaPorDano(l) {
        return reiniciarLiana(l, 0.6);
    }

    // --- Jaula de Brisa: cuerda con nudo que se rompe al caer encima con abajo ----
    function crearJaula(x, y, opts = {}) {
        return {
            x, y,                        // nudo de la cuerda (superficie superior del nudo)
            estado: opts.abierta ? 'abierta' : 'cerrada',
            t: 0, caida: 0,
            brisa: Boolean(opts.abierta),
            brisaX: opts.brisaX == null ? x : opts.brisaX,
            brisaY: opts.brisaY == null ? y + 64 : opts.brisaY
        };
    }

    // El nudo es sólido mientras la jaula sigue cerrada (se puede pisar sin romperlo).
    function solidNudo(jaula, x, y) {
        if (!jaula || jaula.estado !== 'cerrada') return false;
        return Math.abs(x - jaula.x) <= B.JAULA_ANCHO && y > jaula.y && y <= jaula.y + B.JAULA_ALTO;
    }

    // Se rompe al caer sobre el nudo con el movimiento hacia abajo (aplastado) pulsado.
    function tocaNudo(jaula, player, vyAntes) {
        if (!jaula || jaula.estado !== 'cerrada') return false;
        if (!player.squashed) return false;
        if (!(vyAntes > 40)) return false;
        if (Math.abs(player.x - jaula.x) > B.JAULA_ANCHO + 4) return false;
        return player.y >= jaula.y - 4 && player.y <= jaula.y + 10;
    }

    function romperJaula(jaula) {
        if (!jaula || jaula.estado !== 'cerrada') return false;
        jaula.estado = 'abierta';
        jaula.t = 0;
        jaula.caida = 0;
        jaula.brisa = true;
        return true;
    }

    function actualizarJaula(jaula, dt) {
        if (jaula && jaula.estado === 'abierta') {
            jaula.t += dt;
            jaula.caida = Math.min(B.JAULA_CAIDA, jaula.caida + 140 * dt);
        }
        return jaula;
    }

    const api = {
        B, crearHongo, crearHongos, actualizarHongo, actualizarHongos, tocaEsporas,
        crearLiana, crearLianas, puntoLiana, cuerpoColgando, actualizarLiana, actualizarLianas,
        puedeAgarrar, agarrarLiana, actualizarColgada, soltarLiana, soltarLianaPorDano,
        crearJaula, solidNudo, tocaNudo, romperJaula, actualizarJaula
    };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (typeof window !== 'undefined') window.Bosque = api;
})();
