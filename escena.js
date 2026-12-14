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

    // El controlador usa (x, y) como pies del personaje.
    const spawn = () => createPlayer(60, 390);
    let p = spawn();
    const keys = new Set();
    const pressed = { jump: false, dash: false };
    let coyoteFx = 0, dashFx = 0, dustFx = 0, shake = 0, wasGround = true;
    const particles = [];

    const jumpKeys = ['Space', 'KeyZ', 'ArrowUp'];
    addEventListener('keydown', (e) => {
        if (jumpKeys.includes(e.code) || ['KeyX', 'KeyR'].includes(e.code)) e.preventDefault();
        if (e.repeat) return;
        if (jumpKeys.includes(e.code)) pressed.jump = true;
        if (e.code === 'KeyX') pressed.dash = true;
        if (e.code === 'KeyR') { p = spawn(); particles.length = 0; }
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
        dashFx = Math.max(0, dashFx - 1 / 30);
        shake = Math.max(0, shake - 0.25);
        if (p.y > H + 80) { p = spawn(); }
    }

    function draw() {
        const ox = shake ? (Math.random() - 0.5) * shake * 2 : 0;
        const oy = shake ? (Math.random() - 0.5) * shake * 2 : 0;
        ctx.save();
        ctx.translate(ox, oy);
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#8fc7e8'); g.addColorStop(1, '#d9eef7');
        ctx.fillStyle = g; ctx.fillRect(-10, -10, W + 20, H + 20);
        ctx.fillStyle = '#9fd0e6';
        ctx.beginPath(); ctx.arc(690, 90, 42, 0, Math.PI * 2); ctx.fill();
        for (const [sx, sy, sw, sh] of SOLIDOS) {
            if (!sh) continue;
            ctx.fillStyle = '#5b4636'; ctx.fillRect(sx, sy, sw, sh);
            ctx.fillStyle = '#6fbf5a'; ctx.fillRect(sx, sy, sw, 5);
            ctx.fillStyle = '#8ed673'; ctx.fillRect(sx, sy, sw, 2);
        }
        for (const q of particles) { ctx.fillStyle = `rgba(255,255,255,${Math.max(0, q.life * 3)})`; ctx.fillRect(q.x - 1, q.y - 1, 3, 3); }
        if (dustFx > 0) {
            ctx.fillStyle = `rgba(255,255,255,${dustFx * 2})`;
            ctx.fillRect(p.x - 10, p.y - 3, 20, 4);
        }
        // personaje: 12x16 con los pies en (p.x, p.y)
        const cx = Math.round(p.x), cy = Math.round(p.y);
        const squash = dustFx > 0 ? 1 : 0;
        ctx.fillStyle = '#2a2f45';
        ctx.fillRect(cx - 6, cy - 16 + squash * 2, 12, 16 - squash * 2);
        ctx.fillStyle = '#f2c9a0';
        ctx.fillRect(cx - 4, cy - 15 + squash * 2, 8, 6);
        ctx.fillStyle = '#e04f4f';
        ctx.fillRect(cx - 6 + (p.facing > 0 ? 2 : -2), cy - 18 + squash * 2, 4, 14);
        ctx.fillStyle = dashFx > 0 ? '#ffe66b' : '#2a2f45';
        ctx.fillRect(cx - 6, cy - 6, 12, 5);
        ctx.restore();
        ctx.fillStyle = '#22304a';
        ctx.font = 'bold 13px system-ui';
        ctx.fillText(`dashes: ${p.dashes}   vy: ${Math.round(p.vy)}   coyote: ${p.coyote.toFixed(2)}   ${p.onGround ? 'suelo' : 'aire'}`, 12, 22);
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
