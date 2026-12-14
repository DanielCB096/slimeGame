// Cueva frondosa estilo Minecraft — ronda 2: bloques con bisel, perspectiva y luz.
(() => {
    'use strict';
    const cv = document.getElementById('cueva');
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    let seed = 777;
    const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const pick = (a) => a[(rnd() * a.length) | 0];

    const bloque = (x, y, s, pal) => {
        ctx.fillStyle = pick(pal);
        ctx.fillRect(x, y, s, s);
        ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(x, y, s, 2); ctx.fillRect(x, y, 2, s);
        ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(x, y + s - 3, s, 3); ctx.fillRect(x + s - 3, y, 3, s);
        ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x + 4 + (rnd() * (s - 12) | 0), y + 4 + (rnd() * (s - 12) | 0), 5, 4);
    };
    const halo = (x, y, r, rgb, a) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };

    // 1. fondo
    let g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#070d10'); g.addColorStop(0.5, '#0e1a17'); g.addColorStop(1, '#08120f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // 2. pared de roca con arco
    const roca = ['#3a3226', '#463c2c', '#2e2a20', '#524634', '#383428'];
    const dentroArco = (x, y) => {
        if (x < 250 || x > 404 || y > 296) return false;
        const cx = 327, r = 77;
        return y > 96 || Math.hypot(x + 19 - cx, y + 19 - 96) < r;
    };
    for (let y = 18; y < 320; y += 38) {
        for (let x = -12; x < 640; x += 38) {
            if (dentroArco(x, y)) continue;
            if (x > 560 && rnd() < 0.55) continue;
            if (y < 56 && rnd() < 0.4) continue;
            bloque(x, y, 38, roca);
        }
    }
    // interior del arco: roca caliente a la izquierda, sombra profunda a la derecha
    for (let y = 60; y < 296; y += 36) {
        for (let x = 252; x < 404; x += 36) {
            if (!dentroArco(x, y)) continue;
            const t = (x - 252) / 140;
            const pal = t < 0.45 ? ['#e0a030', '#c9872a', '#f2b84a', '#a86a24'] : t < 0.72 ? ['#5a4526', '#6b522c', '#4a3820'] : ['#231c14', '#2c2318', '#1a150f'];
            bloque(x, y, 36, pal);
        }
    }
    // 3. columna de luz naranja
    for (let y = 70; y < 300; y += 20) {
        ctx.fillStyle = pick(['#ffb52e', '#ffc94d', '#f39a1f', '#ffd76a']);
        ctx.fillRect(198, y, 40, 20);
    }

    // 4. cascada y cristales
    for (let y = 62; y < 300; y += 5) {
        ctx.fillStyle = pick(['#2f6fe0', '#4a8df2', '#2257b8', '#69a6ff']);
        ctx.fillRect(432 + (rnd() < 0.2 ? 6 : 0), y, 38, 5);
    }
    for (let y = 196; y < 280; y += 16) for (let x = 476; x < 538; x += 16) {
        if (rnd() < 0.3) continue;
        ctx.fillStyle = pick(['#8a4fd6', '#a86bf0', '#6a3bb0', '#c79bff']); ctx.fillRect(x, y, 16, 16);
    }

    // 5. suelo de hierba
    const verde = ['#2f6428', '#3a7a32', '#275420', '#468a38'];
    for (let y = 292; y < 332; y += 40) for (let x = -10; x < W; x += 40) bloque(x, y, 40, verde);

    // 6. agua con perspectiva: bandas que se ensanchan hacia el espectador
    g = ctx.createLinearGradient(0, 330, 0, H);
    g.addColorStop(0, '#1d5ea8'); g.addColorStop(0.45, '#2373c9'); g.addColorStop(1, '#144a8e');
    ctx.fillStyle = g; ctx.fillRect(0, 330, W, H - 330);
    const bandas = [[330, 26, 180, 620], [356, 34, 130, 690], [390, 44, 80, 750], [434, 56, 40, 800]];
    for (const [y, h, x0, x1] of bandas) {
        ctx.fillStyle = 'rgba(140,205,255,0.10)';
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.lineTo(x1 + 30, y + h); ctx.lineTo(x0 - 30, y + h); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(170,225,255,0.16)';
    for (let i = 0; i < 7; i++) { const x = 120 + rnd() * 520, y = 350 + rnd() * 80, w = 40 + rnd() * 70; ctx.fillRect(x, y, w, 4); }
    // piedras del borde del agua
    [[110, 318], [190, 322], [300, 318], [390, 322], [470, 318]].forEach(([x, y]) => {
        ctx.fillStyle = '#8b9087'; ctx.fillRect(x, y, 58, 12); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x, y, 58, 2);
    });

    // 7. techo oscuro con enredaderas y bayas
    for (let x = -10; x < W; x += 34) {
        const h = 14 + rnd() * 26 + (x < 60 || x > 700 ? 30 : 0);
        for (let y = 0; y < h; y += 34) bloque(x, y, 34, ['#0d1712', '#12201a', '#0a120e', '#182a1e']);
    }
    const enredadera = (x, largo, luz) => {
        for (let y = 0; y < largo; y += 12) {
            for (let dx = -12; dx <= 12; dx += 12) {
                if (rnd() < 0.3) continue;
                ctx.fillStyle = pick(['#1d3a20', '#255028', '#16301a', '#2f5f2f']); ctx.fillRect(x + dx, y, 12, 12);
            }
            if (y % 24 === 0) { ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 3 + (rnd() * 9 | 0), y + 4, 4, 4); }
        }
        if (luz) halo(x, largo * 0.5, 46, '255,214,90', 0.26);
    };
    [64, 150, 330, 512, 588, 660, 728, 778].forEach((x) => enredadera(x - (x % 5), 44 + rnd() * 66, true));

    // 8. primer plano: hojas grandes oscuras y flores moradas
    const hojaOsc = ['#0a1510', '#0f2018', '#08120d', '#142a1c'];
    for (let x = 0; x < 200; x += 26) for (let y = 320 + rnd() * 50; y < H; y += 26) bloque(x, y, 26, hojaOsc);
    for (let x = 630; x < W; x += 26) for (let y = 310 + rnd() * 50; y < H; y += 26) bloque(x, y, 26, hojaOsc);
    for (let i = 0; i < 16; i++) {
        const x = i < 8 ? 8 + rnd() * 180 : 620 + rnd() * 170, y = 325 + rnd() * 95;
        ctx.fillStyle = pick(['#6a34a8', '#8a4fd0', '#4e2584']);
        ctx.fillRect(x, y, 5, 5); ctx.fillRect(x + 5, y + 5, 5, 5); ctx.fillRect(x - 5, y + 5, 5, 5);
    }
    ctx.strokeStyle = '#2f6a30'; ctx.lineWidth = 2;
    for (let i = 0; i < 60; i++) { const x = rnd() * W, h = 8 + rnd() * 24, b = 330 + rnd() * 28; ctx.beginPath(); ctx.moveTo(x, b); ctx.lineTo(x + rnd() * 6 - 3, b - h); ctx.stroke(); }

    // 9. luz: cálida en la columna, fría en cascada, bayas y viñeta fuerte
    ctx.globalCompositeOperation = 'lighter';
    halo(216, 176, 200, '255,150,40', 0.34);
    halo(300, 250, 120, '255,170,60', 0.14);
    halo(452, 190, 100, '80,140,255', 0.2);
    halo(506, 244, 66, '160,90,255', 0.22);
    ctx.globalCompositeOperation = 'source-over';
    g = ctx.createRadialGradient(W / 2, H / 2, 130, W / 2, H / 2, 520);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // 10. esporas
    for (let i = 0; i < 80; i++) {
        const x = rnd() * W, y = 50 + rnd() * 360;
        ctx.fillStyle = rnd() < 0.6 ? 'rgba(255,224,120,0.75)' : 'rgba(190,230,255,0.5)';
        ctx.fillRect(x, y, rnd() < 0.85 ? 1 : 2, rnd() < 0.85 ? 1 : 2);
    }
})();
