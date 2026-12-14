// Reproducción procedural de una cueva frondosa estilo Minecraft (referencia visual).
(() => {
    'use strict';
    const cv = document.getElementById('cueva');
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    let seed = 20261214;
    const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const pick = (a) => a[(rnd() * a.length) | 0];

    const bloque = (x, y, s, pal) => {
        ctx.fillStyle = pick(pal);
        ctx.fillRect(x, y, s, s);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(x, y, s, 2);
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(x, y + s - 3, s, 3);
    };
    const halo = (x, y, r, rgb, a) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${rgb},${a})`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };

    // 1. fondo de cueva profunda
    let g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0c1518'); g.addColorStop(0.5, '#16231f'); g.addColorStop(1, '#0d1a16');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // 2. pared lejana de roca (bloques de 38 px con huecos)
    const roca = ['#4c3f2c', '#5a4a32', '#3e3a2a', '#63523a', '#464030'];
    for (let y = 20; y < 320; y += 38) {
        for (let x = -10; x < 620; x += 38) {
            const enArco = x > 240 && x < 400 && y > 70 && y < 290;
            if (enArco) continue;
            if (x > 560 && rnd() < 0.5) continue;
            if (y < 60 && rnd() < 0.35) continue;
            bloque(x, y, 38, roca);
        }
    }
    // arco interior: roca iluminada por la luz naranja a la izquierda y sombra al fondo
    for (let y = 70; y < 296; y += 34) {
        for (let x = 242; x < 402; x += 34) {
            const t = (x - 242) / 160;
            ctx.fillStyle = t < 0.42 ? pick(['#c98a2e', '#e0a43a', '#a86a24']) : pick(['#4a3a26', '#3c3020', '#57452c']);
            ctx.globalAlpha = 0.95 - t * 0.25;
            ctx.fillRect(x, y, 34, 34);
        }
    }
    ctx.globalAlpha = 1;

    // 3. columna de luz naranja a la izquierda del arco
    for (let y = 64; y < 300; y += 22) {
        ctx.fillStyle = pick(['#ffb52e', '#ffc94d', '#f39a1f', '#ffd76a']);
        ctx.fillRect(196 + (rnd() < 0.3 ? 6 : 0), y, 40, 22);
    }

    // 4. cascada azul en el centro y cristales morados
    for (let y = 60; y < 300; y += 6) {
        ctx.fillStyle = pick(['#2f6fe0', '#4a8df2', '#2257b8', '#69a6ff']);
        ctx.globalAlpha = 0.9;
        ctx.fillRect(430 + (rnd() < 0.25 ? 4 : 0), y, 42, 6);
    }
    ctx.globalAlpha = 1;
    for (let y = 190; y < 280; y += 18) {
        for (let x = 474; x < 540; x += 18) {
            if (rnd() < 0.25) continue;
            ctx.fillStyle = pick(['#8a4fd6', '#a86bf0', '#6a3bb0', '#c79bff']);
            ctx.fillRect(x, y, 18, 18);
        }
    }

    // 5. suelo de hierba en repisa y agua
    const verde = ['#3f7a34', '#4c8f3c', '#356b2e', '#5a9e44'];
    for (let x = 0; x < W; x += 38) {
        for (let y = 292; y < 330; y += 38) bloque(x, y, 38, verde);
    }
    g = ctx.createLinearGradient(0, 330, 0, H);
    g.addColorStop(0, '#2b7fd6'); g.addColorStop(0.5, '#1f66b8'); g.addColorStop(1, '#164a92');
    ctx.fillStyle = g; ctx.fillRect(0, 330, W, H - 330);
    // escalones y reflejos del agua
    for (let i = 0; i < 9; i++) {
        const x = 40 + rnd() * 700, y = 336 + rnd() * 90, w = 30 + rnd() * 80;
        ctx.fillStyle = `rgba(160,215,255,${0.10 + rnd() * 0.18})`;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - 18, y + 7); ctx.lineTo(x - 18, y + 7); ctx.closePath(); ctx.fill();
    }
    for (let x = 0; x < W; x += 44) {
        ctx.fillStyle = pick(['#3b93e6', '#2a74c4', '#58aaf2']);
        ctx.fillRect(x, 330, 44, 10);
    }
    // borde escalonado de piedra sobre el agua
    for (let x = 80; x < 560; x += 60) {
        ctx.fillStyle = pick(['#8a8f86', '#a3a89c', '#6f746c']);
        ctx.fillRect(x, 322 - (x % 120 === 80 ? 8 : 0), 58, 10);
    }

    // 6. enredaderas colgantes con bayas luminosas
    const enredadera = (x, largo) => {
        for (let y = 0; y < largo; y += 14) {
            for (let dx = -14; dx <= 14; dx += 14) {
                if (rnd() < 0.3) continue;
                ctx.fillStyle = pick(['#2f5a2c', '#3a6e33', '#244a26', '#4a8240']);
                ctx.fillRect(x + dx, y, 14, 14);
            }
            if (y % 28 === 0) {
                ctx.fillStyle = '#ffd84a';
                ctx.fillRect(x - 3 + (rnd() * 9 | 0), y + 5, 4, 4);
            }
        }
    };
    [70, 150, 330, 520, 590, 660, 730, 780].forEach((x) => enredadera(x - (x % 7), 40 + rnd() * 70));

    // 7. primer plano oscuro: hojas, flores moradas y hierba alta
    const oscuro = ['#14261a', '#1b3320', '#0f1d14', '#223d24'];
    for (let x = 0; x < 210; x += 30) for (let y = 330 + rnd() * 40; y < H; y += 30) bloque(x, y, 30, oscuro);
    for (let x = 620; x < W; x += 30) for (let y = 320 + rnd() * 50; y < H; y += 30) bloque(x, y, 30, oscuro);
    for (let i = 0; i < 16; i++) {
        const x = i < 8 ? 10 + rnd() * 190 : 610 + rnd() * 180, y = 330 + rnd() * 90;
        ctx.fillStyle = pick(['#7a3fb8', '#9a5ad8', '#5e2f94']);
        ctx.fillRect(x, y, 6, 6); ctx.fillRect(x + 6, y + 6, 6, 6); ctx.fillRect(x - 6, y + 6, 6, 6);
    }
    ctx.strokeStyle = '#3f7a3a'; ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
        const x = rnd() * W, h = 8 + rnd() * 22, base = 330 + rnd() * 30;
        ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x + (rnd() * 6 - 3), base - h); ctx.stroke();
    }

    // 8. iluminación: halos cálidos y fríos + viñeta
    ctx.globalCompositeOperation = 'lighter';
    halo(214, 170, 190, '255,150,40', 0.32);
    halo(300, 250, 120, '255,170,60', 0.16);
    [70, 150, 330, 520, 590, 660, 730, 780].forEach((x) => halo(x, 26 + (x % 30), 46, '255,214,90', 0.3));
    halo(452, 200, 110, '80,140,255', 0.22);
    halo(506, 250, 70, '160,90,255', 0.25);
    ctx.globalCompositeOperation = 'source-over';
    g = ctx.createRadialGradient(W / 2, H / 2, 160, W / 2, H / 2, 520);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.62)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // 9. esporas flotantes y destellos
    for (let i = 0; i < 70; i++) {
        const x = rnd() * W, y = 60 + rnd() * 330, r = rnd() < 0.85 ? 1 : 2;
        ctx.fillStyle = rnd() < 0.6 ? 'rgba(255,224,120,0.75)' : 'rgba(190,230,255,0.55)';
        ctx.fillRect(x, y, r, r);
    }
})();
