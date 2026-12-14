// Escena de prueba del controlador: plataformas, suelo y un muro.
(() => {
    'use strict';
    const { C, createPlayer, step } = window.Controlador;
    const canvas = document.getElementById('lienzo');
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const W = canvas.width, H = canvas.height;

    // Plataformas sólidas [x, y, ancho, alto]
    const SOLIDOS = [
        [0, 390, 800, 60],
        [120, 345, 140, 16],
        [320, 285, 120, 16],
        [510, 215, 150, 16],
        [640, 320, 20, 70]
    ];
    window.__nj = () => ({ x: p.x, y: p.y, onGround: p.onGround, coyote: p.coyote, vy: p.vy });
    window.__njIr = (x, y) => { p = createPlayer(x, y); p.onGround = false; p.coyote = 0; };

    const solidAt = (x, y) => SOLIDOS.some(([sx, sy, sw, sh]) =>
        x >= sx && x <= sx + sw && y >= sy && y <= sy + sh);

    // Bloques estilo Minecraft: 0 cesped, 1 tierra, 2 piedra, 3 madera, 4 tronco, 5 hojas
    const bloquesImg = new Image();
    bloquesImg.src = 'bloques.png';
    // Slime protagonista: hoja de 9 frames de 32x32 (idle 0-1, correr 2-5, salto 6, caída 7, dash 8)
    const slimeImg = new Image();
    slimeImg.src = 'slime.png';
    // Decoración con props originales de la granja: [ruta, x, y, tamaño]
    const PROPS = [
        ['../props/arbol.png', 24, 326, 64],
        ['../props/barril.png', 200, 313, 32],
        ['../props/caja.png', 420, 253, 32],
        ['../props/pozo.png', 700, 326, 64]
    ].map(([src, x, y, size]) => { const img = new Image(); img.src = src; return { img, x, y, size }; });
    // El controlador usa (x, y) como pies del personaje.
    const spawn = () => createPlayer(60, 390);
    let p = spawn();
    const keys = new Set();
    const pressed = { jump: false, dash: false };
    let coyoteFx = 0, dashFx = 0, dustFx = 0, shake = 0, wasGround = true;
    const particles = [];
    // objetivo: llegar a la estrella de la plataforma más alta
    const META = { x: 585, y: 202 };
    let ganado = false, intentos = 1, tiempo = 0;
    const trail = [];

    const jumpKeys = ['Space', 'KeyZ', 'ArrowUp'];
    addEventListener('keydown', (e) => {
        if (jumpKeys.includes(e.code) || ['KeyX', 'KeyR'].includes(e.code)) e.preventDefault();
        if (e.repeat) return;
        if (jumpKeys.includes(e.code)) pressed.jump = true;
        if (e.code === 'KeyX') pressed.dash = true;
        if (e.code === 'KeyR') { p = spawn(); particles.length = 0; ganado = false; tiempo = 0; intentos += 1; }
        keys.add(e.code);
    });
    addEventListener('keyup', (e) => keys.delete(e.code));

    function leerEntrada() {
        const jump = jumpKeys.some((k) => keys.has(k));
        const dash = keys.has('KeyX');
        const input = {
            left: keys.has('ArrowLeft') || keys.has('KeyA'),
            right: keys.has('ArrowRight') || keys.has('KeyD'),
            up: keys.has('ArrowUp') || keys.has('KeyW'),
            down: keys.has('ArrowDown') || keys.has('KeyS'),
            jump, dash
        };
        return input;
    }
    // El controlador detecta flancos con prevJump/prevDash; las teclas mantenidas bastan.
    function update() {
        const input = leerEntrada();
        // flechas arriba/abajo solo como dirección de dash: no deben hacer saltar
        input.jump = keys.has('Space') || keys.has('KeyZ');
        const antesGround = p.onGround;
        const antesDash = p.dashTime;
        const vyAntes = p.vy;
        step(p, input, solidAt);
        if (p.onGround && !antesGround) {
            dustFx = 0.25;
            shake = Math.min(7, 1.5 + Math.abs(vyAntes) / 30);
            if (Math.abs(vyAntes) > 110) freeze = 2; // hit-stop en caída fuerte
        }
        if (p.dashTime > 0 && antesDash <= 0) {
            dashFx = 0.25;
            freeze = Math.max(freeze, 1); // micro pausa al arrancar el dash
            for (let i = 0; i < 8; i++) particles.push({ x: p.x, y: p.y - 8, vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 120, life: 0.3 });
        }
        for (const q of particles) { q.x += q.vx / 30; q.y += q.vy / 30; q.life -= 1 / 30; }
        while (particles.length && particles[particles.length - 1].life <= 0) particles.pop();
        dustFx = Math.max(0, dustFx - 1 / 30);
        if (p.dashTime > 0 || Math.abs(p.vx) > 70 || Math.abs(p.vy) > 120) trail.push({ x: p.x, y: p.y, life: 0.22 });
        for (const t of trail) t.life -= 1 / 30;
        while (trail.length && trail[0].life <= 0) trail.shift();
        dashFx = Math.max(0, dashFx - 1 / 30);
        shake = Math.max(0, shake - 0.25);
        if (!ganado) {
            tiempo += 1 / 30;
            if (Math.hypot(p.x - META.x, p.y - META.y) < 28) { ganado = true; shake = 6; freeze = Math.max(freeze, 2); }
        }
        if (p.y > H + 80) { p = spawn(); intentos += 1; }
    }

    function draw() {
        const ox = shake ? (Math.random() - 0.5) * shake * 2 : 0;
        const oy = shake ? (Math.random() - 0.5) * shake * 2 : 0;
        ctx.save();
        ctx.translate(ox, oy);
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#8fc7e8'); g.addColorStop(1, '#d9eef7');
        ctx.fillStyle = g; ctx.fillRect(-10, -10, W + 20, H + 20);
        // colinas del fondo, de atrás hacia delante
        const colina = (cx, cy, rx, ry, color) => {
            ctx.fillStyle = color;
            ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, Math.PI * 2); ctx.fill();
        };
        colina(220, 420, 380, 190, '#a8d5c8');
        colina(620, 430, 330, 150, '#9bcdb8');
        colina(80, 440, 300, 130, '#8cc4a8');
        colina(520, 450, 360, 120, '#8cc4a8');
        colina(300, 460, 420, 100, '#79b58c');
        ctx.fillStyle = '#9fd0e6';
        ctx.beginPath(); ctx.arc(690, 90, 42, 0, Math.PI * 2); ctx.fill();
        for (const [sx, sy, sw, sh] of SOLIDOS) {
            if (!sh) continue;
            if (bloquesImg.complete && bloquesImg.naturalWidth) {
                ctx.save();
                ctx.beginPath(); ctx.rect(sx, sy, sw, sh); ctx.clip();
                const esPilar = sx === 640;
                for (let ty = sy; ty < sy + sh; ty += 32) {
                    for (let tx = sx; tx < sx + sw; tx += 32) {
                        const esTapa = ty === sy;
                        const idx = esPilar ? 2 : esTapa ? 0 : 1;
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
        for (const t of trail) {
            ctx.fillStyle = `rgba(143,199,232,${Math.max(0, t.life * 2.2)})`;
            ctx.fillRect(Math.round(t.x) - 5, Math.round(t.y) - 22, 10, 16);
        }
        for (const prop of PROPS) {
            if (prop.img.complete && prop.img.naturalWidth) ctx.drawImage(prop.img, prop.x, prop.y, prop.size, prop.size);
        }
        for (const q of particles) { ctx.fillStyle = `rgba(255,214,80,${Math.max(0, q.life * 3)})`; ctx.fillRect(q.x - 1, q.y - 1, 3, 3); }
        if (dustFx > 0) {
            ctx.fillStyle = `rgba(255,255,255,${dustFx * 2})`;
            ctx.fillRect(p.x - 10, p.y - 3, 20, 4);
        }
        // personaje: 12x16 con los pies en (p.x, p.y)
        const cx = Math.round(p.x), cy = Math.round(p.y);
        const squash = dustFx > 0 ? 1 : 0;
        if (slimeImg.complete && slimeImg.naturalWidth) {
            let f = 0;
            if (p.dashTime > 0) f = 8;
            else if (!p.onGround) f = p.vy < 0 ? 6 : 7;
            else if (Math.abs(p.vx) > 12) f = 2 + (Math.floor(performance.now() / 90) % 4);
            else f = Math.floor(performance.now() / 480) % 2;
            ctx.save();
            if (p.facing < 0) { ctx.translate(cx, 0); ctx.scale(-1, 1); ctx.translate(-cx, 0); }
            ctx.drawImage(slimeImg, f * 32, 0, 32, 32, cx - 16, cy - 32 + squash * 2, 32, 32);
            ctx.restore();
        } else {
            ctx.fillStyle = '#2a2f45';
            ctx.fillRect(cx - 6, cy - 16 + squash * 2, 12, 16 - squash * 2);
            ctx.fillStyle = '#f2c9a0';
            ctx.fillRect(cx - 4, cy - 15 + squash * 2, 8, 6);
            ctx.fillStyle = '#e04f4f';
            ctx.fillRect(cx - 6 + (p.facing > 0 ? 2 : -2), cy - 18 + squash * 2, 4, 14);
            ctx.fillStyle = dashFx > 0 ? '#ffe66b' : '#2a2f45';
            ctx.fillRect(cx - 6, cy - 6, 12, 5);
        }
        ctx.restore();
        // meta: estrella dorada sobre la plataforma más alta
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
        if (ganado) {
            ctx.fillStyle = '#1d2b1f';
            ctx.fillRect(W - 250, 60, 236, 34);
            ctx.fillStyle = '#ffe066';
            ctx.font = 'bold 18px system-ui';
            ctx.fillText(`¡Meta! en ${tiempo.toFixed(1)} s · ${intentos} intentos`, W - 242, 83);
        }
        ctx.fillStyle = '#22304a';
        ctx.font = 'bold 13px system-ui';
        ctx.fillText(`dashes: ${p.dashes}   vy: ${Math.round(p.vy)}   coyote: ${p.coyote.toFixed(2)}   ${p.onGround ? 'suelo' : 'aire'}   intentos: ${intentos}   t: ${tiempo.toFixed(1)} s`, 12, 22);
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
