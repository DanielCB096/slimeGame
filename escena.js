// Slime Game: niveles con scroll horizontal, cámara, enemigos, vidas, meta y sonido.
(() => {
    'use strict';
    const { C, createPlayer, step } = window.Controlador;
    const { createEnemy, updateEnemy, touchResult } = window.Enemigos;
    const { crearTrampa, actualizarTrampa, tocaTrampa } = window.Trampas;
    const {
        crearPinchos, actualizarPinchos, tocaPinchos,
        crearRodillo, actualizarRodillo, tocaRodillo,
        crearCharco, actualizarCharco, tocaCharco
    } = window.Peligros;
    const { camaraX } = window.Camara;
    const Sonido = window.Sonido;
    const canvas = document.getElementById('lienzo');
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const W = canvas.width, H = canvas.height;

    // Cada nivel: tema de fondo, ancho, spawn, meta, plataformas [x, y, ancho, alto] y enemigos [tipo, x, y]
    const NIVELES = [
        {
            nombre: 'Pradera', tema: 'pradera', ancho: 2400,
            spawn: { x: 60, y: 390 }, meta: { x: 2320, y: 317 },
            solidos: [
                [0, 390, 2400, 60],
                [120, 345, 140, 16],
                [320, 285, 120, 16],
                [510, 215, 150, 16],
                [640, 320, 20, 70],
                [720, 330, 110, 16],
                [870, 280, 110, 16],
                [1010, 330, 90, 16],
                [1140, 275, 120, 16],
                [1310, 320, 110, 16],
                [1450, 290, 24, 100],
                [1540, 250, 130, 16],
                [1720, 300, 120, 16],
                [1890, 250, 110, 16],
                [2050, 205, 120, 16],
                [2210, 330, 190, 16]
            ],
            enemigos: [
                ['spear', 920, 280], ['spikes', 1365, 320], ['dart', 1600, 250, { dir: -1 }],
                ['thrower', 1850, 390], ['jumper', 1950, 250]
            ],
            trampas: [
                ['estalactita', 1195, 34], ['estalactita', 1780, 34], ['estalactita', 2110, 34],
                ['piedra', 1370, 34], ['piedra', 1970, 34]
            ],
            pinchos: [[520, 390, 0.2], [1060, 390, 0.9], [1720, 390, 1.5]],
            rodillos: [[585, 215, 532, 638, 1], [770, 330, 740, 800, -1]],
            charcos: [[800, 390], [1560, 390], [2280, 390]]
        },
        {
            nombre: 'Cueva luminosa', tema: 'cueva', ancho: 2200,
            spawn: { x: 60, y: 390 }, meta: { x: 2030, y: 287 },
            solidos: [
                [0, 390, 2200, 60],
                [100, 340, 140, 16],
                [300, 285, 120, 16],
                [480, 230, 130, 16],
                [680, 290, 110, 16],
                [850, 310, 26, 80],
                [930, 250, 120, 16],
                [1110, 300, 110, 16],
                [1280, 245, 130, 16],
                [1490, 285, 120, 16],
                [1650, 300, 26, 90],
                [1740, 250, 130, 16],
                [1930, 300, 200, 16]
            ],
            enemigos: [
                ['spear', 360, 285], ['spear', 735, 290], ['spikes', 990, 250], ['thrower', 1230, 390],
                ['dart', 1350, 245, { dir: -1 }], ['spikes', 1550, 285], ['jumper', 1805, 250]
            ],
            trampas: [
                ['estalactita', 555, 34], ['estalactita', 760, 34], ['estalactita', 1200, 34],
                ['estalactita', 1570, 34], ['estalactita', 1960, 34],
                ['piedra', 360, 34], ['piedra', 1810, 34]
            ],
            pinchos: [[620, 390, 0.4], [1040, 390, 1.1], [1800, 390, 0.7]],
            rodillos: [[470, 390, 420, 560, 1], [1550, 390, 1480, 1620, -1]],
            charcos: [[220, 390], [1400, 390], [2040, 390]]
        },
        {
            nombre: 'Ruinas del atardecer', tema: 'atardecer', ancho: 2600,
            spawn: { x: 60, y: 390 }, meta: { x: 2395, y: 287 },
            solidos: [
                [0, 390, 2600, 60],
                [110, 340, 130, 16],
                [300, 290, 120, 16],
                [480, 235, 120, 16],
                [660, 290, 130, 16],
                [840, 300, 26, 90],
                [920, 245, 130, 16],
                [1110, 290, 120, 16],
                [1280, 235, 110, 16],
                [1450, 290, 140, 16],
                [1660, 310, 26, 80],
                [1740, 250, 130, 16],
                [1930, 300, 120, 16],
                [2110, 245, 120, 16],
                [2290, 300, 210, 16]
            ],
            enemigos: [
                ['spear', 360, 290], ['spikes', 725, 290], ['thrower', 1150, 390], ['dart', 1170, 290, { dir: -1 }],
                ['spear', 1335, 235], ['spikes', 1520, 290], ['jumper', 1805, 250], ['thrower', 2065, 390],
                ['dart', 2210, 390, { dir: -1 }]
            ],
            trampas: [
                ['estalactita', 540, 34], ['estalactita', 990, 34], ['estalactita', 1350, 34],
                ['estalactita', 1990, 34], ['estalactita', 2170, 34],
                ['piedra', 350, 34], ['piedra', 1780, 34]
            ],
            pinchos: [[780, 390, 0.3], [1240, 390, 1.2], [1800, 390, 0.8]],
            rodillos: [[530, 390, 440, 620, 1], [1570, 390, 1500, 1640, -1]],
            charcos: [[980, 390], [1420, 390], [2360, 390]]
        }
    ];
    let nivelIdx = 0;
    let nivel = NIVELES[0];
    let SOLIDOS = nivel.solidos, MAP_W = nivel.ancho, SPAWN = nivel.spawn, META = nivel.meta;
    window.__nj = () => ({ x: p.x, y: p.y, onGround: p.onGround, coyote: p.coyote, vy: p.vy, cam: cam.x, nivel: nivelIdx + 1, ganado });
    window.__njIr = (x, y) => { p = createPlayer(x, y); p.onGround = false; p.coyote = 0; };
    // salta directo a un nivel (útil para probar mapas desde la consola): __njNivel(2)
    window.__njNivel = (i) => cargarNivel(Math.max(0, Math.min(NIVELES.length - 1, i - 1)));

    // borde superior exclusivo: los pies en y = sy pisan la plataforma sin bloquear el movimiento horizontal
    const solidAt = (x, y) => SOLIDOS.some(([sx, sy, sw, sh]) =>
        x >= sx && x <= sx + sw && y > sy && y <= sy + sh);
    const indicePlataforma = (x, y) => SOLIDOS.findIndex(([sx, sy, sw, sh]) =>
        x >= sx && x <= sx + sw && y >= sy - 1 && y <= sy + sh);

    // Bloques estilo Minecraft: 0 cesped, 1 tierra, 2 piedra, 3 madera, 4 tronco, 5 hojas
    const bloquesImg = new Image();
    bloquesImg.src = 'bloques.png';
    // Slime protagonista: 10 paletas (filas) x 9 frames de 48x48 (columnas: idle 0-1, correr 2-5, salto 6, caída 7, dash 8)
    const slimeImg = new Image();
    slimeImg.src = 'slime.png';
    // Mismo orden que las filas de slime.png (ver generar_slime.py)
    const PALETAS = [
        { nombre: 'Verde', principal: 'rgb(127,201,74)', trail: '126,220,138' },
        { nombre: 'Azul', principal: 'rgb(74,166,224)', trail: '126,196,240' },
        { nombre: 'Rosa', principal: 'rgb(235,120,170)', trail: '245,150,190' },
        { nombre: 'Naranja', principal: 'rgb(245,145,52)', trail: '255,180,90' },
        { nombre: 'Morado', principal: 'rgb(164,112,224)', trail: '190,140,240' },
        { nombre: 'Rojo', principal: 'rgb(232,78,72)', trail: '240,110,100' },
        { nombre: 'Amarillo', principal: 'rgb(240,208,64)', trail: '250,225,110' },
        { nombre: 'Turquesa', principal: 'rgb(64,204,190)', trail: '100,230,215' },
        { nombre: 'Blanco', principal: 'rgb(232,236,244)', trail: '240,242,250' },
        { nombre: 'Negro', principal: 'rgb(62,66,82)', trail: '110,116,140' }
    ];
    let paletaIdx = 0;
    try {
        const guardada = localStorage.getItem('slime-color');
        const i = PALETAS.findIndex((p) => p.nombre === guardada);
        if (i >= 0) paletaIdx = i;
    } catch (e) { /* sin localStorage */ }
    const botonesColor = [];
    function marcarBotonColor() {
        botonesColor.forEach((b, j) => {
            b.classList.toggle('activo', j === paletaIdx);
            b.setAttribute('aria-pressed', j === paletaIdx ? 'true' : 'false');
        });
    }
    function elegirPaleta(i) {
        paletaIdx = (i + PALETAS.length) % PALETAS.length;
        try { localStorage.setItem('slime-color', PALETAS[paletaIdx].nombre); } catch (e) { /* sin localStorage */ }
        marcarBotonColor();
        Sonido.checkpoint();
    }
    const contColores = document.getElementById('colores');
    if (contColores) {
        const etiqueta = document.createElement('span');
        etiqueta.textContent = 'Color:';
        contColores.appendChild(etiqueta);
        PALETAS.forEach((pal, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.title = pal.nombre;
            b.setAttribute('aria-label', `Color ${pal.nombre}`);
            b.style.background = pal.principal;
            b.addEventListener('click', () => elegirPaleta(i));
            contColores.appendChild(b);
            botonesColor.push(b);
        });
        marcarBotonColor();
    }
    // Enemigos: 14 frames de 48x48 (ver generar_enemigos.py)
    const enemigosImg = new Image();
    enemigosImg.src = 'enemigos.png';
    const ENEMIGO_BASE = { spear: 0, spikes: 6, thrower: 8, jumper: 11, dart: 14 };
    // Trampas: hojas de 48x48 (ver generar_trampas.py)
    const trampasImg = new Image();
    trampasImg.src = 'trampas.png';
    const pinchosImg = new Image();
    pinchosImg.src = 'pinchos.png';
    const rodilloImg = new Image();
    rodilloImg.src = 'rodillo.png';
    const acidoImg = new Image();
    acidoImg.src = 'acido.png';
    // Decoración con props originales de la granja: [ruta, x, y, tamaño]
    const PROPS = [
        ['../props/arbol.png', 24, 326, 64],
        ['../props/barril.png', 200, 313, 32],
        ['../props/caja.png', 420, 253, 32],
        ['../props/pozo.png', 700, 326, 64]
    ].map(([src, x, y, size]) => { const img = new Image(); img.src = src; return { img, x, y, size }; });
    // Cueva pintada una vez como fondo del tramo final (se integra con cueva.js)
    const cuevaImg = document.createElement('canvas');
    cuevaImg.width = W; cuevaImg.height = H;
    if (window.dibujarCueva) window.dibujarCueva(cuevaImg.getContext('2d'), W, H);

    // El controlador usa (x, y) como pies del personaje.
    let p = createPlayer(SPAWN.x, SPAWN.y);
    let checkpoint = { ...SPAWN };
    const cam = { x: 0 };
    const keys = new Set();
    let dashFx = 0, dustFx = 0, shake = 0;
    const particles = [];
    const trail = [];
    let ganado = false, intentos = 1, tiempo = 0, finTimer = 0;
    // Enemigos y vidas
    function crearEnemigos() {
        return nivel.enemigos.map(([type, x, y, opts]) => createEnemy(type, x, y, opts));
    }
    function crearTrampas() {
        return nivel.trampas.map(([tipo, x, y]) => crearTrampa(x, y, tipo));
    }
    function crearPinchosSuelo() {
        return nivel.pinchos.map(([x, y, retraso]) => crearPinchos(x, y, retraso));
    }
    function crearRodillos() {
        return nivel.rodillos.map(([x, y, minX, maxX, dir]) => crearRodillo(x, y, { minX, maxX, dir }));
    }
    function crearCharcos() {
        return nivel.charcos.map(([x, y]) => crearCharco(x, y));
    }
    let enemies = crearEnemigos();
    let trampas = crearTrampas();
    let pinchosSuelo = crearPinchosSuelo();
    let rodillos = crearRodillos();
    let charcos = crearCharcos();
    let lives = 3, invuln = 0;
    let ultimaPlataforma = 0, pasoDist = 0, pasoAlt = false;
    // mejores tiempos guardados por nivel
    let records = {};
    try { records = JSON.parse(localStorage.getItem('slime-records') || '{}') || {}; } catch (e) { records = {}; }
    const guardarRecords = () => { try { localStorage.setItem('slime-records', JSON.stringify(records)); } catch (e) { /* sin localStorage */ } };
    // squash & stretch: resorte que siempre vuelve a (1, 1)
    let sqX = 1, sqY = 1, sqVX = 0, sqVY = 0;
    const estirar = (x, y) => { sqX = x; sqY = y; sqVX = 0; sqVY = 0; };

    // Carga completa de un nivel (al avanzar o volver al inicio).
    function cargarNivel(i) {
        nivelIdx = i;
        nivel = NIVELES[i];
        SOLIDOS = nivel.solidos; MAP_W = nivel.ancho; SPAWN = nivel.spawn; META = nivel.meta;
        checkpoint = { ...SPAWN };
        p = createPlayer(SPAWN.x, SPAWN.y);
        enemies = crearEnemigos();
        trampas = crearTrampas();
        pinchosSuelo = crearPinchosSuelo();
        rodillos = crearRodillos();
        charcos = crearCharcos();
        particles.length = 0; trail.length = 0;
        dashFx = 0; dustFx = 0; shake = 0; freeze = 0;
        sqX = sqY = 1; sqVX = sqVY = 0;
        pasoDist = 0; ultimaPlataforma = -1;
        lives = 3; invuln = 0; ganado = false; tiempo = 0; intentos = 1; finTimer = 0;
        cam.x = 0;
        Sonido.nivelNuevo();
    }

    function siguienteNivel() {
        if (nivelIdx + 1 < NIVELES.length) cargarNivel(nivelIdx + 1);
        else cargarNivel(0);
    }

    // completo = reinicio del nivel actual con R; si no, reaparece en el último punto pisado.
    function reaparecer(completo) {
        if (completo) {
            checkpoint = { ...SPAWN };
            ganado = false; tiempo = 0; lives = 3; invuln = 0; finTimer = 0;
            cam.x = 0;
        } else {
            invuln = 1;
        }
        p = createPlayer(checkpoint.x, checkpoint.y);
        enemies = crearEnemigos();
        trampas = crearTrampas();
        pinchosSuelo = crearPinchosSuelo();
        rodillos = crearRodillos();
        charcos = crearCharcos();
        particles.length = 0; trail.length = 0;
        dashFx = 0; dustFx = 0; shake = 0; freeze = 0;
        sqX = sqY = 1; sqVX = sqVY = 0;
        pasoDist = 0; ultimaPlataforma = -1;
        if (completo) Sonido.reiniciar(); else Sonido.slimeReaparece();
        if (!completo) cam.x = camaraX(p.x, W, MAP_W);
        intentos += 1;
    }

    const jumpKeys = ['Space', 'KeyZ', 'ArrowUp'];
    addEventListener('keydown', (e) => {
        if (e.code === 'KeyM') { if (!e.repeat) Sonido.alternarSilencio(); return; }
        if (e.code === 'KeyC') { if (!e.repeat) elegirPaleta(paletaIdx + 1); return; }
        if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (!e.repeat && ganado) siguienteNivel(); return; }
        if (jumpKeys.includes(e.code) || ['KeyX', 'KeyR'].includes(e.code)) e.preventDefault();
        if (e.repeat) return;
        if (e.code === 'KeyR') reaparecer(true);
        keys.add(e.code);
    });
    addEventListener('keyup', (e) => keys.delete(e.code));

    function update() {
        const input = {
            left: keys.has('ArrowLeft') || keys.has('KeyA'),
            right: keys.has('ArrowRight') || keys.has('KeyD'),
            up: keys.has('ArrowUp') || keys.has('KeyW'),
            down: keys.has('ArrowDown') || keys.has('KeyS'),
            jump: keys.has('Space') || keys.has('KeyZ'),
            dash: keys.has('KeyX')
        };
        const antesGround = p.onGround;
        const antesDash = p.dashTime;
        const vyAntes = p.vy;
        step(p, input, solidAt);
        const dt = C.DT;
        // último sitio seguro pisado (para reaparecer tras caer o perder las vidas)
        if (p.onGround) checkpoint = { x: p.x, y: p.y };

        // pasos del slime: cadencia y tono según camine o corra
        if (p.onGround && Math.abs(p.vx) > 12) {
            pasoDist += Math.abs(p.vx) * dt;
            const corriendo = Math.abs(p.vx) > 55;
            if (pasoDist >= (corriendo ? 34 : 24)) {
                pasoDist = 0; pasoAlt = !pasoAlt;
                Sonido.slimePaso(corriendo, pasoAlt);
            }
        } else if (p.onGround) pasoDist = 0;

        sqVX += ((1 - sqX) * 260 - sqVX * 18) * dt;
        sqVY += ((1 - sqY) * 260 - sqVY * 18) * dt;
        sqX += sqVX * dt; sqY += sqVY * dt;

        if (p.onGround && !antesGround) {
            dustFx = 0.25;
            shake = Math.min(7, 1.5 + Math.abs(vyAntes) / 30);
            const f = Math.min(1, Math.abs(vyAntes) / 170);
            estirar(1 + 0.35 * f, 1 - 0.3 * f);
            Sonido.slimeAterriza(f);
            // campanita suave al pisar una plataforma distinta (checkpoint nuevo)
            const idx = indicePlataforma(p.x, p.y);
            if (idx !== -1 && idx !== ultimaPlataforma) {
                if (ultimaPlataforma !== -1) Sonido.checkpoint();
                ultimaPlataforma = idx;
            }
            if (Math.abs(vyAntes) > 110) freeze = 2; // hit-stop en caída fuerte
        }
        if (p.dashTime > 0 && antesDash <= 0) {
            dashFx = 0.25;
            freeze = Math.max(freeze, 1); // micro pausa al arrancar el dash
            if (Math.abs(p.dashX) >= Math.abs(p.dashY)) estirar(1.35, 0.72);
            else estirar(0.75, 1.3);
            Sonido.slimeDash();
            for (let i = 0; i < 8; i++) particles.push({ x: p.x, y: p.y - 8, vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 120, life: 0.3 });
        } else if (p.vy <= -200 && vyAntes > -200) {
            estirar(0.8, 1.22); // salto
            if (p.vy > -225) Sonido.slimeSaltoPared(); else Sonido.slimeSalto();
        }
        for (const q of particles) { q.x += q.vx / 30; q.y += q.vy / 30; q.life -= 1 / 30; }
        while (particles.length && particles[particles.length - 1].life <= 0) particles.pop();
        dustFx = Math.max(0, dustFx - 1 / 30);
        if (p.dashTime > 0 || Math.abs(p.vx) > 70 || Math.abs(p.vy) > 120) {
            const color = p.dashTime > 0 ? '255,224,102' : p.onGround ? PALETAS[paletaIdx].trail : '143,199,232';
            trail.push({ x: p.x, y: p.y, life: 0.22, color });
        }
        for (const t of trail) t.life -= 1 / 30;
        while (trail.length && trail[0].life <= 0) trail.shift();
        dashFx = Math.max(0, dashFx - 1 / 30);
        // enemigos y dano
        if (invuln > 0) invuln -= 1 / 30;
        for (const en of enemies) {
            if (!en.alive) continue;
            const estadoAntes = en.state;
            const rocasAntes = en.rocks.slice();
            const dardosAntes = en.darts.slice();
            updateEnemy(en, p, C.DT, solidAt);
            // cada enemigo avisa con su propia voz lo que está a punto de hacer
            if (en.type === 'spear') {
                if (estadoAntes === 'patrol' && en.state === 'warn') Sonido.lanceroAviso();
                else if (estadoAntes === 'warn' && en.state === 'charge') Sonido.lanceroCarga();
                else if (estadoAntes === 'charge' && en.state === 'recover') {
                    Sonido.lanceroChoque(solidAt(en.x + en.dir * 14, en.y - 10));
                    Sonido.lanceroCansado();
                }
            } else if (en.type === 'thrower') {
                if (estadoAntes === 'idle' && en.state === 'aim') Sonido.rocaApuntar();
                else if (estadoAntes === 'aim' && en.state === 'reload') {
                    Sonido.rocaLanzar();
                    const ult = en.rocks[en.rocks.length - 1];
                    if (ult) Sonido.rocaVuelo(ult.T);
                }
            } else if (en.type === 'jumper') {
                if (estadoAntes === 'idle' && en.state === 'air') Sonido.saltarinSalto();
                else if (estadoAntes === 'air' && en.state === 'recover') Sonido.saltarinAterriza();
            } else if (en.type === 'dart') {
                if (estadoAntes === 'idle' && en.state === 'aim') Sonido.dardoAviso();
                else if (estadoAntes === 'aim' && en.state === 'shoot') Sonido.dardoDisparo();
            }
            // rocas que caen solas (las que golpean al jugador se marcan como golpeo)
            for (const r of rocasAntes) {
                if (!en.rocks.includes(r) && !r.golpeo) Sonido.rocaImpacto();
            }
            // dardos que chocan con paredes o plataformas dentro del mapa
            for (const d of dardosAntes) {
                if (!en.darts.includes(d) && !d.golpeo && d.x > 0 && d.x < MAP_W) Sonido.dardoImpacto();
            }
            // pasos de patrulla, solo si el enemigo está cerca del jugador
            if (en.state === 'patrol' && en.prevX !== undefined && Math.abs(en.x - p.x) < 560) {
                en._paso = (en._paso || 0) + Math.abs(en.x - en.prevX);
                if (en._paso >= 24) {
                    en._paso = 0; en._alt = !en._alt;
                    if (en.type === 'spear') Sonido.lanceroPaso(en._alt);
                    else if (en.type === 'spikes') Sonido.picosPaso(en._alt);
                }
            }
            en.prevX = en.x;
            const res = touchResult(en, p, vyAntes);
            if (res === 'dash') { en.alive = false; en.rocks.length = 0; en.darts.length = 0; Sonido.impactoDash(); Sonido.derrotaEnemigo(en.type); shake = Math.max(shake, 3); freeze = Math.max(freeze, 1); estirar(1.25, 0.8); }
            else if (res === 'stomp') { en.alive = false; en.rocks.length = 0; en.darts.length = 0; Sonido.impactoPisa(); Sonido.derrotaEnemigo(en.type); p.vy = -180; shake = Math.max(shake, 3); estirar(1.25, 0.78); }
            else if (res === 'damage' && invuln <= 0) {
                lives -= 1; invuln = 1; shake = 6; freeze = 3; p.vx = (en.x > p.x ? -1 : 1) * 150; p.vy = -140; estirar(1.3, 0.72);
                Sonido.slimeDano();
                if (en.type === 'spikes') Sonido.picosPincho();
            }
            for (const roca of en.rocks) {
                if (Math.abs(roca.x - p.x) < 14 && Math.abs(roca.y - (p.y - 12)) < 16 && invuln <= 0) {
                    roca.alive = false; roca.golpeo = true; lives -= 1; invuln = 1; shake = 6; freeze = 3; estirar(1.3, 0.72);
                    Sonido.rocaGolpe();
                    Sonido.slimeDano();
                }
            }
            for (const dardo of en.darts) {
                if (Math.abs(dardo.x - p.x) < 14 && Math.abs(dardo.y - (p.y - 14)) < 16 && invuln <= 0) {
                    dardo.alive = false; dardo.golpeo = true; lives -= 1; invuln = 1; shake = 6; freeze = 3; estirar(1.3, 0.72);
                    p.vx = (dardo.vx > 0 ? 1 : -1) * 120; p.vy = -120;
                    Sonido.slimeDano();
                    Sonido.dardoGolpe();
                }
            }
        }
        // trampas del techo: aviso temblando -> caída -> impacto -> rota -> reaparece
        for (const tr of trampas) {
            const estadoAntes = tr.state;
            const esPiedra = tr.tipo === 'piedra';
            actualizarTrampa(tr, p, dt, solidAt);
            if (estadoAntes === 'idle' && tr.state === 'shake') (esPiedra ? Sonido.piedraAviso : Sonido.trampaAviso)();
            else if (estadoAntes === 'shake' && tr.state === 'fall') (esPiedra ? Sonido.piedraCae : Sonido.trampaCae)();
            else if (estadoAntes === 'fall' && tr.state === 'impact') {
                (esPiedra ? Sonido.piedraImpacto : Sonido.trampaImpacto)();
                shake = Math.max(shake, esPiedra ? 5 : 4);
                for (let i = 0; i < 12; i++) {
                    particles.push({
                        x: tr.x + (Math.random() - 0.5) * 16, y: tr.y - 4,
                        vx: (Math.random() - 0.5) * 180, vy: -Math.random() * 150,
                        life: 0.4 + Math.random() * 0.2, color: esPiedra ? '196,202,212' : '176,186,204'
                    });
                }
            }
            if (tocaTrampa(tr, p) && invuln <= 0) {
                lives -= 1; invuln = 1; shake = 6; freeze = 3; p.vx = (p.x < tr.x ? -1 : 1) * 140; p.vy = -140; estirar(1.3, 0.72);
                Sonido.slimeDano();
                (esPiedra ? Sonido.piedraGolpe : Sonido.trampaGolpe)();
            }
        }
        // pinchos del suelo: ciclo oculto -> aviso -> activo -> recogiendo
        for (const pi of pinchosSuelo) {
            const estadoAntes = pi.state;
            actualizarPinchos(pi, dt);
            if (estadoAntes === 'oculto' && pi.state === 'aviso') Sonido.pinchosAviso();
            else if (estadoAntes === 'aviso' && pi.state === 'activo') Sonido.pinchosSalen();
            if (tocaPinchos(pi, p) && invuln <= 0) {
                lives -= 1; invuln = 1; shake = 6; freeze = 3; p.vx = (p.x < pi.x ? -1 : 1) * 130; p.vy = -170; estirar(1.3, 0.72);
                Sonido.slimeDano();
                Sonido.pinchosGolpe();
            }
        }
        // rodillos serrados: ruedan de un lado a otro de su plataforma
        for (const ro of rodillos) {
            const xAntes = ro.x;
            actualizarRodillo(ro, dt, solidAt);
            ro._paso = (ro._paso || 0) + Math.abs(ro.x - xAntes);
            if (ro._paso >= 32 && Math.abs(ro.x - p.x) < 520) { ro._paso = 0; Sonido.rodilloRodar(); }
            if (tocaRodillo(ro, p) && invuln <= 0) {
                lives -= 1; invuln = 1; shake = 6; freeze = 3; p.vx = ro.dir * 150; p.vy = -140; estirar(1.3, 0.72);
                Sonido.slimeDano();
                Sonido.rodilloGolpe();
            }
        }
        // charcos ácidos: dañan al tocarlos y burbujean
        for (const ch of charcos) {
            if (actualizarCharco(ch, dt) && Math.abs(ch.x - p.x) < 480) Sonido.acidoBurbuja();
            if (tocaCharco(ch, p) && invuln <= 0) {
                lives -= 1; invuln = 1; shake = 5; freeze = 2; p.vx = (p.x < ch.x ? -1 : 1) * 130; p.vy = -170; estirar(1.25, 0.78);
                Sonido.slimeDano();
                Sonido.acidoGolpe();
            }
        }
        if (lives <= 0) { Sonido.slimeMuerte(); reaparecer(false); }
        shake = Math.max(0, shake - 0.25);
        if (!ganado) {
            tiempo += dt;
            if (Math.hypot(p.x - META.x, p.y - META.y) < 28) {
                ganado = true; shake = 6; freeze = Math.max(freeze, 2); Sonido.metaGanada();
                const rec = records[nivelIdx];
                if (!rec || tiempo < rec) { records[nivelIdx] = +tiempo.toFixed(2); guardarRecords(); }
                finTimer = 2.0;
            }
        } else if (nivelIdx + 1 < NIVELES.length) {
            finTimer -= dt;
            if (finTimer <= 0) { siguienteNivel(); return; }
        }
        if (p.y > H + 80) reaparecer(false);
        cam.x = camaraX(p.x, W, MAP_W);
    }

    function draw() {
        const ox = shake ? (Math.random() - 0.5) * shake * 2 : 0;
        const oy = shake ? (Math.random() - 0.5) * shake * 2 : 0;

        // fondo en coordenadas de pantalla, con parallax y tema del nivel
        const colina = (cx, cy, rx, ry, color) => {
            ctx.fillStyle = color;
            ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, Math.PI * 2); ctx.fill();
        };
        const capa = (par, colinas) => {
            const off = -((cam.x * par) % W);
            for (const s of [off, off + W]) for (const [cx, cy, rx, ry, color] of colinas) colina(cx + s, cy, rx, ry, color);
        };
        const tema = nivel.tema;
        if (tema === 'cueva') {
            // la cueva procedural se repite como pared lejana con parallax suave
            ctx.fillStyle = '#05090c'; ctx.fillRect(0, 0, W, H);
            const off = -((cam.x * 0.35) % W);
            for (const s of [off, off + W]) ctx.drawImage(cuevaImg, s, 0);
            ctx.fillStyle = 'rgba(4, 10, 14, 0.18)'; ctx.fillRect(0, 0, W, H);
            Sonido.ambiente(1);
        } else if (tema === 'atardecer') {
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#3d2558'); g.addColorStop(0.45, '#b0475f'); g.addColorStop(0.78, '#ef8a4a'); g.addColorStop(1, '#f6c56b');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = 'rgba(255,225,160,0.25)';
            ctx.beginPath(); ctx.arc(640, 250, 86, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffe1a0';
            ctx.beginPath(); ctx.arc(640, 250, 58, 0, Math.PI * 2); ctx.fill();
            capa(0.15, [[220, 420, 380, 190, '#8a4f6e'], [620, 430, 330, 150, '#7b4566']]);
            capa(0.35, [[80, 440, 300, 130, '#5f3557'], [520, 450, 360, 120, '#5a3152'], [300, 460, 420, 100, '#472646']]);
            Sonido.ambiente(0);
        } else {
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#8fc7e8'); g.addColorStop(1, '#d9eef7');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            capa(0.15, [[220, 420, 380, 190, '#a8d5c8'], [620, 430, 330, 150, '#9bcdb8']]);
            capa(0.35, [[80, 440, 300, 130, '#8cc4a8'], [520, 450, 360, 120, '#8cc4a8'], [300, 460, 420, 100, '#79b58c']]);
            ctx.fillStyle = '#9fd0e6';
            ctx.beginPath(); ctx.arc(690, 90, 42, 0, Math.PI * 2); ctx.fill();
            // la cueva aparece como fondo del tramo final al acercarse la cámara al tope
            const alfaCueva = Math.max(0, Math.min(1, (cam.x - (MAP_W - W - 400)) / 400));
            Sonido.ambiente(alfaCueva);
            if (alfaCueva > 0) {
                ctx.save(); ctx.globalAlpha = alfaCueva; ctx.drawImage(cuevaImg, 0, 0); ctx.restore();
            }
        }

        // mundo: desplazado por la cámara y la sacudida
        ctx.save();
        ctx.translate(-Math.round(cam.x) + ox, oy);
        for (const [sx, sy, sw, sh] of SOLIDOS) {
            if (!sh) continue;
            if (bloquesImg.complete && bloquesImg.naturalWidth) {
                ctx.save();
                ctx.beginPath(); ctx.rect(sx, sy, sw, sh); ctx.clip();
                const esPilar = sw <= 32 && sh > 40;
                for (let ty = sy; ty < sy + sh; ty += 32) {
                    for (let tx = sx; tx < sx + sw; tx += 32) {
                        const esTapa = ty === sy;
                        const idx = tema === 'cueva' ? 2 : esPilar ? 2 : esTapa ? 0 : 1;
                        ctx.drawImage(bloquesImg, idx * 32, 0, 32, 32, tx, ty, 32, 32);
                    }
                }
                ctx.restore();
            } else {
                ctx.fillStyle = '#5b4636'; ctx.fillRect(sx, sy, sw, sh);
                ctx.fillStyle = '#6fbf5a'; ctx.fillRect(sx, sy, sw, 5);
                ctx.fillStyle = '#8ed673'; ctx.fillRect(sx, sy, sw, 2);
            }
        }
        const ahora = performance.now();
        // sombra de las trampas que están por caer sobre su punto de impacto
        for (const tr of trampas) {
            if (tr.state !== 'shake' && tr.state !== 'fall') continue;
            let sueloY = Math.ceil(tr.y);
            while (sueloY < H && !solidAt(tr.x, sueloY)) sueloY++;
            const prog = tr.state === 'fall' ? Math.max(0, Math.min(1, (tr.y - tr.homeY) / Math.max(1, sueloY - tr.homeY))) : 0;
            ctx.fillStyle = `rgba(20,30,40,${0.12 + 0.2 * prog})`;
            ctx.beginPath();
            ctx.ellipse(tr.x, sueloY - 1, 6 + 6 * prog, 2.5 + 2.5 * prog, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        // trampas del techo: frame y temblor según su tipo y estado
        for (const tr of trampas) {
            if (tr.state === 'broken') continue;
            let f, dxT = 0, dyT = 0;
            const base = tr.tipo === 'piedra' ? 6 : 0;
            if (tr.state === 'idle') f = base + (Math.floor(ahora / 420 + tr.x / 31) & 1);
            else if (tr.state === 'shake') { f = base + 2 + (Math.floor(ahora / 55) & 1); dxT = Math.round(Math.sin(ahora / 24) * 2); }
            else if (tr.state === 'fall') f = base + 4;
            else { f = base + 5; dyT = -10; }
            if (trampasImg.complete && trampasImg.naturalWidth) {
                ctx.drawImage(trampasImg, f * 48, 0, 48, 48, Math.round(tr.x) - 24 + dxT, Math.round(tr.y) - 34 + dyT, 48, 48);
            }
        }
        // pinchos del suelo, rodillos serrados y charcos ácidos
        for (const pi of pinchosSuelo) {
            let f, dxP = 0;
            if (pi.state === 'oculto') f = 0;
            else if (pi.state === 'aviso') { f = 1; dxP = Math.round(Math.sin(ahora / 24)); }
            else if (pi.state === 'activo') f = 2 + (Math.floor(ahora / 110) & 1);
            else f = 4;
            if (pinchosImg.complete && pinchosImg.naturalWidth) {
                ctx.drawImage(pinchosImg, f * 48, 0, 48, 48, Math.round(pi.x) - 24 + dxP, Math.round(pi.y) - 46, 48, 48);
            }
        }
        for (const ro of rodillos) {
            const f = Math.floor(ro.giro / 6) % 8;
            if (rodilloImg.complete && rodilloImg.naturalWidth) {
                ctx.drawImage(rodilloImg, f * 48, 0, 48, 48, Math.round(ro.x) - 24, Math.round(ro.y) - 42, 48, 48);
            }
        }
        for (const ch of charcos) {
            const f = Math.floor(ahora / 170 + ch.x / 37) % 4;
            if (acidoImg.complete && acidoImg.naturalWidth) {
                ctx.drawImage(acidoImg, f * 48, 0, 48, 48, Math.round(ch.x) - 24, Math.round(ch.y) - 44, 48, 48);
            }
            // burbujas que suben del charco
            for (let k = 0; k < 3; k++) {
                const ciclo = (ahora / 900 + k * 0.37 + ch.x * 0.01) % 1;
                const bx = ch.x - 9 + k * 9 + Math.sin(ahora / 260 + k * 2) * 2;
                const by = ch.y - 17 - ciclo * 15;
                ctx.fillStyle = `rgba(206,170,240,${(1 - ciclo) * 0.75})`;
                ctx.beginPath(); ctx.arc(bx, by, 1.5 + (k % 2) * 0.7, 0, Math.PI * 2); ctx.fill();
            }
        }
        // enemigos: frame según su estado
        for (const en of enemies) {
            if (!en.alive) continue;
            const ex = Math.round(en.x), ey = Math.round(en.y);
            let f, voltear = false;
            if (en.type === 'spear') {
                if (en.state === 'warn') f = 2;
                else if (en.state === 'charge') f = 3 + (Math.floor(ahora / 70) & 1);
                else if (en.state === 'recover') f = 5;
                else f = Math.floor(ahora / 260 + en.x / 17) & 1;
                voltear = en.dir < 0;
            } else if (en.type === 'spikes') {
                f = ENEMIGO_BASE.spikes + (Math.floor(ahora / 300 + en.x / 17) & 1);
                voltear = en.dir < 0;
            } else if (en.type === 'thrower') {
                f = en.state === 'aim' ? 9 : en.state === 'reload' ? 10 : 8;
            } else if (en.type === 'dart') {
                if (en.state === 'aim') f = ENEMIGO_BASE.dart + 2;
                else if (en.state === 'shoot') f = ENEMIGO_BASE.dart + 3;
                else if (en.state === 'reload') f = ENEMIGO_BASE.dart + 4;
                else f = ENEMIGO_BASE.dart + (Math.floor(ahora / 420 + en.x / 23) & 1);
                voltear = en.dir < 0;
            } else {
                f = en.state === 'air' ? 13 : ENEMIGO_BASE.jumper + (Math.floor(ahora / 480) & 1);
            }
            if (enemigosImg.complete && enemigosImg.naturalWidth) {
                ctx.save();
                ctx.translate(ex, ey);
                if (voltear) ctx.scale(-1, 1);
                ctx.drawImage(enemigosImg, f * 48, 0, 48, 48, -24, -46, 48, 48);
                ctx.restore();
            }
        }
        // sombra de cada roca en el suelo donde va a caer
        for (const en of enemies) {
            for (const r of en.rocks) {
                const prog = Math.max(0, Math.min(1, r.flight / r.T));
                ctx.fillStyle = `rgba(20,30,40,${0.15 + 0.25 * prog})`;
                ctx.beginPath();
                ctx.ellipse(r.targetX, r.targetY, 6 + 6 * prog, 2.5 + 2.5 * prog, 0, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        for (const en of enemies) {
            for (const r of en.rocks) {
                ctx.fillStyle = '#7f8c8d';
                ctx.beginPath(); ctx.arc(r.x, r.y, 5, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#aab7b8';
                ctx.fillRect(Math.round(r.x) - 2, Math.round(r.y) - 3, 2, 2);
            }
        }
        // dardos en vuelo (frame 19 de enemigos.png, se voltea según la dirección)
        for (const en of enemies) {
            for (const d of en.darts) {
                ctx.save();
                ctx.translate(Math.round(d.x), Math.round(d.y));
                if (d.vx < 0) ctx.scale(-1, 1);
                ctx.fillStyle = 'rgba(255,255,255,0.35)';
                ctx.fillRect(-34, -1, 12, 2);
                if (enemigosImg.complete && enemigosImg.naturalWidth) {
                    ctx.drawImage(enemigosImg, 19 * 48, 0, 48, 48, -24, -24, 48, 48);
                }
                ctx.restore();
            }
        }
        for (const t of trail) {
            ctx.fillStyle = `rgba(${t.color},${Math.max(0, t.life * 2.2)})`;
            ctx.fillRect(Math.round(t.x) - 5, Math.round(t.y) - 22, 10, 16);
        }
        if (tema === 'pradera') {
            for (const prop of PROPS) {
                if (prop.img.complete && prop.img.naturalWidth) ctx.drawImage(prop.img, prop.x, prop.y, prop.size, prop.size);
            }
        }
        for (const q of particles) { ctx.fillStyle = `rgba(${q.color || '255,214,80'},${Math.max(0, q.life * 3)})`; ctx.fillRect(q.x - 1, q.y - 1, 3, 3); }
        if (dustFx > 0) {
            ctx.fillStyle = `rgba(255,255,255,${dustFx * 2})`;
            ctx.fillRect(p.x - 10, p.y - 3, 20, 4);
        }
        // personaje con squash & stretch y parpadeo de invulnerabilidad
        const cx = Math.round(p.x), cy = Math.round(p.y);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(p.facing < 0 ? -sqX : sqX, sqY);
        if (invuln > 0 && Math.floor(invuln * 14) % 2 === 0) ctx.globalAlpha = 0.35;
        if (slimeImg.complete && slimeImg.naturalWidth) {
            let f = 0;
            if (p.dashTime > 0) f = 8;
            else if (!p.onGround) f = p.vy < 0 ? 6 : 7;
            else if (Math.abs(p.vx) > 12) f = 2 + (Math.floor(performance.now() / 90) % 4);
            else f = Math.floor(performance.now() / 480) % 2;
            ctx.drawImage(slimeImg, f * 48, paletaIdx * 48, 48, 48, -24, -46, 48, 48);
        } else {
            ctx.fillStyle = '#2a2f45'; ctx.fillRect(-6, -16, 12, 16);
            ctx.fillStyle = '#f2c9a0'; ctx.fillRect(-4, -15, 8, 6);
            ctx.fillStyle = '#e04f4f'; ctx.fillRect(-4, -18, 4, 14);
            ctx.fillStyle = dashFx > 0 ? '#ffe66b' : '#2a2f45';
            ctx.fillRect(-6, -6, 12, 5);
        }
        ctx.restore();
        // meta: estrella dorada al final del mapa
        const bob = Math.sin(performance.now() / 260) * 3;
        ctx.fillStyle = ganado ? '#ffe066' : '#f2a93b';
        ctx.beginPath();
        ctx.moveTo(META.x, META.y - 13 + bob);
        ctx.lineTo(META.x + 10, META.y + bob);
        ctx.lineTo(META.x, META.y + 13 + bob);
        ctx.lineTo(META.x - 10, META.y + bob);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff3b0';
        ctx.fillRect(META.x - 2, META.y - 5 + bob, 4, 5);
        ctx.restore();

        // HUD en coordenadas de pantalla (no se mueve con la cámara)
        const bw = 220, bh = 6, bx = (W - bw) / 2, by = H - 18;
        ctx.fillStyle = 'rgba(34,48,74,0.3)'; ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = '#22304a'; ctx.fillRect(bx, by, bw * Math.max(0, Math.min(1, p.x / META.x)), bh);
        ctx.fillStyle = '#4fae6b'; ctx.fillRect(bx + bw * Math.max(0, Math.min(1, checkpoint.x / META.x)) - 1, by - 2, 2, bh + 4);
        if (ganado) {
            const esUltimo = nivelIdx === NIVELES.length - 1;
            const base = esUltimo ? '¡Juego completado!' : `¡Nivel ${nivelIdx + 1} superado!`;
            const rec = records[nivelIdx];
            const titulo = `${base} en ${tiempo.toFixed(1)} s · ${intentos} intentos${rec !== undefined ? ` · récord ${rec.toFixed(1)} s` : ''}`;
            const pie = esUltimo ? 'Enter: volver al inicio · R: repetir nivel' : `Siguiente: ${NIVELES[nivelIdx + 1].nombre} · Enter para saltar`;
            ctx.font = 'bold 18px system-ui';
            const wt = ctx.measureText(titulo).width;
            ctx.font = 'bold 13px system-ui';
            const wp = ctx.measureText(pie).width;
            const ancho = Math.max(wt, wp) + 36, bx = (W - ancho) / 2, by = 56;
            ctx.fillStyle = 'rgba(20,32,28,0.88)'; ctx.fillRect(bx, by, ancho, 64);
            ctx.fillStyle = '#ffe066'; ctx.font = 'bold 18px system-ui';
            ctx.fillText(titulo, (W - wt) / 2, by + 26);
            ctx.fillStyle = '#dfe9e2'; ctx.font = 'bold 13px system-ui';
            ctx.fillText(pie, (W - wp) / 2, by + 48);
        }
        const estado = `nivel ${nivelIdx + 1}/${NIVELES.length} ${nivel.nombre}   dashes: ${p.dashes}   vy: ${Math.round(p.vy)}   coyote: ${p.coyote.toFixed(2)}   ${p.onGround ? 'suelo' : 'aire'}   intentos: ${intentos}   t: ${tiempo.toFixed(1)} s   vidas: ${'♥'.repeat(Math.max(0, lives))}${'♡'.repeat(Math.max(0, 3 - lives))}${Sonido.silenciado() ? '   mudo (M)' : ''}`;
        // barra de estado abajo para no tapar las trampas que cuelgan del techo
        ctx.font = 'bold 13px system-ui';
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(6, H - 52, ctx.measureText(estado).width + 14, 24);
        ctx.fillStyle = '#22304a';
        ctx.fillText(estado, 12, H - 34);
    }

    let acc = 0, last = performance.now(), freeze = 0;
    function loop(now) {
        acc += Math.min(0.1, (now - last) / 1000);
        last = now;
        while (acc >= C.DT) {
            acc -= C.DT;
            if (freeze > 0) { freeze -= 1; continue; } // hit-stop: congela la simulación
            update();
        }
        draw();
        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
})();
