// Mecánicas de Ruperto, la rana de lengua-gancho (protagonista seleccionable).
// Lógica pura, sin dibujo (se prueba con node --test).
(function () {
    'use strict';
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    const R = Object.freeze({
        ALCANCE: 336,          // ~4 metros (4 × 84 px)
        PASO_RAYO: 4,
        BOCA: 24,              // altura de la boca sobre los pies
        MIN_LARGO: 8,          // permite engancharse justo encima (y enrollar casi hasta el agarre)
        GRAVEDAD: 900,
        BOMBEO: 2.4,           // aceleración angular al bombear izquierda/derecha
        OMEGA_MAX: 3.8,
        ANG_MAX: 1.25,         // ±~72° para no dar la vuelta completa
        AMORTIGUA: 0.14,
        RECOGER_VEL: 170,      // con abajo se enrolla la lengua y sube
        ENFRIAR: 0.16,
        FALLO_TIEMPO: 0.16,    // la lengua fallida se estira y recoge
        RETRAE_VISUAL: 0.10,   // al soltar, la lengua se recoge visualmente
        IMPULSO_SALTO: 70,     // al soltar con salto recién pulsado
        RADIO_JALON: 22,       // estrellas (objetos ligeros) que atrae la lengua
        VX_MAX: 320,
        VY_MIN: -320,
        VY_MAX: 190
    });

    function crearLengua() {
        return {
            estado: 'listo',   // listo | enganchado | fallo
            ax: 0, ay: 0, largo: 0, theta: 0, omega: 0, t: 0, enfriar: 0,
            puntaX: 0, puntaY: 0, retra: 0, ultimo: null
        };
    }

    // Dirección de disparo: por defecto diagonal arriba-hacia delante; arriba = vertical
    // (o diagonal con izquierda/derecha); abajo = horizontal en la dirección pulsada/mirada.
    function direccionLengua(input, facing) {
        const right = Boolean(input && input.right), left = Boolean(input && input.left);
        const up = Boolean(input && input.up), down = Boolean(input && input.down);
        const h = (right ? 1 : 0) - (left ? 1 : 0);
        const frente = facing >= 0 ? 1 : -1;
        let dx, dy;
        if (up && !h) { dx = 0; dy = -1; }
        else if (down && !h) { dx = frente; dy = 0; }
        else if (down) { dx = h; dy = 0; }
        else if (up) { dx = h; dy = -1; }
        else { dx = h || frente; dy = -1; }
        const len = Math.hypot(dx, dy) || 1;
        return { x: dx / len, y: dy / len };
    }

    // Lanza un rayo desde la boca en la dirección dada y devuelve el último punto libre antes
    // del primer sólido (techo, pared u obstáculo) dentro del alcance, o null.
    function buscarAnclaje(solidFn, x, y, dir, alcance = R.ALCANCE) {
        if (!solidFn || !dir) return null;
        const paso = R.PASO_RAYO;
        for (let d = paso; d <= alcance; d += paso) {
            const px = x + dir.x * d, py = y + dir.y * d;
            if (solidFn(px, py)) {
                const dd = d - paso;
                if (dd < R.MIN_LARGO) return null;
                return { x: x + dir.x * dd, y: y + dir.y * dd, dist: dd };
            }
        }
        return null;
    }

    // Dispara la lengua si está lista. Si encuentra agarre queda 'enganchado' (con la longitud,
    // ángulo y velocidad angular iniciales); si no, queda 'fallo' y se recoge.
    function dispararLengua(l, player, solidFn, input) {
        if (!l || !player || l.estado === 'enganchado' || l.enfriar > 0) return false;
        const dir = direccionLengua(input, player.facing);
        const bx = player.x, by = player.y - R.BOCA;
        const hit = buscarAnclaje(solidFn, bx, by, dir, R.ALCANCE);
        if (!hit) {
            l.estado = 'fallo';
            l.t = 0;
            l.puntaX = bx + dir.x * R.ALCANCE;
            l.puntaY = by + dir.y * R.ALCANCE;
            l.enfriar = R.ENFRIAR;
            l.retra = 0;
            l.ultimo = null;
            return false;
        }
        l.estado = 'enganchado';
        l.ax = hit.x; l.ay = hit.y;
        l.t = 0; l.retra = 0; l.ultimo = null;
        l.largo = clamp(Math.hypot(hit.x - bx, hit.y - by), R.MIN_LARGO, R.ALCANCE);
        l.theta = Math.atan2(bx - hit.x, by - hit.y);
        const cos = Math.cos(l.theta), sin = Math.sin(l.theta);
        const vx = player.vx || 0, vy = player.vy || 0;
        l.omega = clamp((vx * cos - vy * sin) / l.largo, -R.OMEGA_MAX, R.OMEGA_MAX);
        return true;
    }

    // Péndulo mientras está colgado: izquierda/derecha bombean; abajo enrolla la lengua
    // (acorta el largo y sube hacia el agarre).
    function actualizarColgada(l, dt, input) {
        const pump = ((input && input.right) ? 1 : 0) - ((input && input.left) ? 1 : 0);
        l.omega += pump * R.BOMBEO * dt;
        l.omega += -(R.GRAVEDAD / Math.max(R.MIN_LARGO, l.largo)) * Math.sin(l.theta) * dt;
        l.omega *= Math.max(0, 1 - R.AMORTIGUA * dt);
        l.omega = clamp(l.omega, -R.OMEGA_MAX, R.OMEGA_MAX);
        l.theta += l.omega * dt;
        if (l.theta > R.ANG_MAX) { l.theta = R.ANG_MAX; if (l.omega > 0) l.omega = 0; }
        else if (l.theta < -R.ANG_MAX) { l.theta = -R.ANG_MAX; if (l.omega < 0) l.omega = 0; }
        if (input && input.down) l.largo = Math.max(R.MIN_LARGO, l.largo - R.RECOGER_VEL * dt);
        return l;
    }

    // Posición de los pies de Ruperto colgado (la boca está a R.BOCA sobre los pies).
    function cuerpoColgando(l) {
        const x = l.ax + Math.sin(l.theta) * l.largo;
        const yMouth = l.ay + Math.cos(l.theta) * l.largo;
        return { x, y: yMouth + R.BOCA };
    }

    // Suelta la lengua: conserva la velocidad tangencial del columpio; si se suelta con salto
    // recién pulsado añade un pequeño impulso hacia arriba.
    function soltarLengua(l, input) {
        const theta = l.theta, L = l.largo, omega = l.omega;
        let vx = clamp(Math.cos(theta) * L * omega, -R.VX_MAX, R.VX_MAX);
        let vy = clamp(-Math.sin(theta) * L * omega, R.VY_MIN, R.VY_MAX);
        if (input && input.jump) vy = clamp(vy - R.IMPULSO_SALTO, R.VY_MIN - 20, R.VY_MAX);
        l.ultimo = { ax: l.ax, ay: l.ay };
        l.estado = 'listo';
        l.omega = 0; l.theta = 0; l.largo = 0; l.t = 0;
        l.enfriar = R.ENFRIAR;
        l.retra = R.RETRAE_VISUAL;
        return { vx, vy };
    }

    function cancelarLengua(l) {
        if (!l) return l;
        l.estado = 'listo';
        l.ax = 0; l.ay = 0; l.largo = 0; l.theta = 0; l.omega = 0; l.t = 0;
        l.puntaX = 0; l.puntaY = 0; l.retra = 0; l.ultimo = null;
        return l;
    }

    // Temporizadores (enfriamiento, recogida visual y fallo).
    function actualizarLengua(l, dt) {
        if (!l) return l;
        if (l.enfriar > 0) l.enfriar = Math.max(0, l.enfriar - dt);
        if (l.retra > 0) l.retra = Math.max(0, l.retra - dt);
        if (l.estado === 'enganchado' || l.estado === 'fallo') l.t += dt;
        if (l.estado === 'fallo' && l.t >= R.FALLO_TIEMPO) { l.estado = 'listo'; l.t = 0; }
        return l;
    }

    // Distancia de un punto (px,py) al segmento (ax,ay)-(bx,by); se usa para atraer estrellas
    // (objetos ligeros) que toque la lengua.
    function distanciaSegmento(px, py, ax, ay, bx, by) {
        const dx = bx - ax, dy = by - ay;
        const l2 = dx * dx + dy * dy;
        if (l2 === 0) return Math.hypot(px - ax, py - ay);
        let t = ((px - ax) * dx + (py - ay) * dy) / l2;
        t = Math.max(0, Math.min(1, t));
        return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
    }

    const api = {
        R, crearLengua, direccionLengua, buscarAnclaje, dispararLengua,
        actualizarColgada, cuerpoColgando, soltarLengua, cancelarLengua,
        actualizarLengua, distanciaSegmento
    };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (typeof window !== 'undefined') window.Ruperto = api;
})();
