// Cueva frondosa estilo Minecraft — ronda 3: textura por bloque, racimos y profundidad.
(() => {
    'use strict';
    // Se puede pintar en cualquier canvas (la vista previa o un fondo del nivel).
    function dibujarCueva(ctx, W, H) {
    let seed = 4242;
    const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const pick = (a) => a[(rnd() * a.length) | 0];
    const rect = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    const halo = (x, y, r, rgb, a) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };

    // bloque de roca con textura: base, bisel, grietas y musgo opcional
    const roca = (x, y, s, pal, musgo) => {
        rect(pick(pal), x, y, s, s);
        for (let i = 0; i < 4; i++) rect('rgba(0,0,0,0.16)', x + 3 + (rnd() * (s - 8) | 0), y + 3 + (rnd() * (s - 8) | 0), 2 + rnd() * 5, 2);
        if (rnd() < 0.5) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; const cx = x + 6 + rnd() * (s - 16), cy = y + 4; ctx.fillRect(cx, cy, 1, s * 0.4); ctx.fillRect(cx + 1, cy + s * 0.4, 1, s * 0.3); }
        rect('rgba(255,240,210,0.10)', x, y, s, 2); rect('rgba(255,240,210,0.06)', x, y, 2, s);
        rect('rgba(0,0,0,0.34)', x, y + s - 3, s, 3); rect('rgba(0,0,0,0.26)', x + s - 3, y, 3, s);
        if (musgo) for (let i = 0; i < 6; i++) rect(pick(['#3a6a2c', '#4a7c34', '#2c5524']), x + (rnd() * s | 0), y + (rnd() * 6 | 0), 3 + rnd() * 5, 3);
    };

    // 1. fondo
    let g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#05090c'); g.addColorStop(0.5, '#0c1714'); g.addColorStop(1, '#07100d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // 2. pared lejana (con niebla de profundidad) y arco
    const rocaLejos = ['#232a26', '#2a302a', '#1d2421', '#30362e'];
    const dentroArco = (x, y) => {
        if (x < 250 || x > 404 || y > 300) return false;
        return y > 100 || Math.hypot(x + 19 - 327, y + 19 - 100) < 77;
    };
    for (let y = 14; y < 330; y += 38) for (let x = 300; x < 660; x += 38) {
        if (dentroArco(x, y) || (x > 580 && rnd() < 0.6) || (y < 50 && rnd() < 0.4)) continue;
        roca(x, y, 38, rocaLejos, false);
    }
    rect('rgba(10,26,24,0.55)', 300, 0, 400, 330); // niebla sobre el fondo

    const palRoca = ['#3a3226', '#463c2c', '#2e2a20', '#524634'];
    for (let y = 18; y < 330; y += 38) for (let x = -12; x < 300; x += 38) {
        if (dentroArco(x, y) || (y < 48 && rnd() < 0.35)) continue;
        roca(x, y, 38, palRoca, y > 250 || rnd() < 0.18);
    }
    // interior del arco
    for (let y = 58; y < 300; y += 36) for (let x = 252; x < 404; x += 36) {
        if (!dentroArco(x, y)) continue;
        const t = (x - 252) / 140;
        const pal = t < 0.42 ? ['#e0a030', '#c9872a', '#f2b84a', '#a86a24'] : t < 0.7 ? ['#5a4526', '#6b522c', '#4a3820'] : ['#1c1610', '#25201a', '#141009'];
        roca(x, y, 36, pal, false);
    }
    for (let y = 70; y < 300; y += 20) rect(pick(['#ffb52e', '#ffc94d', '#f39a1f', '#ffd76a']), 198, y, 40, 20);

    // 3. cascada y cristales
    for (let y = 62; y < 300; y += 5) rect(pick(['#2f6fe0', '#4a8df2', '#2257b8', '#69a6ff']), 432 + (rnd() < 0.2 ? 6 : 0), y, 38, 5);
    for (let y = 196; y < 280; y += 16) for (let x = 476; x < 538; x += 16) if (rnd() > 0.3) rect(pick(['#8a4fd6', '#a86bf0', '#6a3bb0', '#c79bff']), x, y, 16, 16);

    // 4. repisa de hierba en ángulo y charco en perspectiva
    const verde = ['#2f6428', '#3a7a32', '#275420', '#468a38'];
    for (let x = -10; x < W; x += 40) {
        const y = 288 + Math.round(Math.sin(x / 90) * 8);
        roca(x, y, 40, verde, false);
        rect('rgba(120,190,80,0.35)', x, y, 40, 3);
    }
    // agua: filas que se ensanchan hacia el espectador
    const filas = [[330, 8, 60, 640, '#2a78cc'], [338, 14, 96, 660, '#2670c2'], [352, 20, 60, 700, '#2373c9'], [372, 28, 20, 760, '#1f66b8'], [400, 50, 0, 800, '#1a5aa4']];
    for (const [y, h, x0, x1, c] of filas) {
        rect(c, x0, y, x1 - x0, h);
        rect('rgba(255,255,255,0.12)', x0, y, x1 - x0, 2);
        for (let x = x0 + 10; x < x1 - 20; x += 46) rect('rgba(0,0,0,0.12)', x, y, 3, h);
    }
    for (let i = 0; i < 9; i++) { const x = 100 + rnd() * 520, y = 344 + rnd() * 70, w = 40 + rnd() * 70; rect('rgba(190,235,255,0.14)', x, y, w, 3); }
    [[110, 312], [190, 319], [300, 315], [392, 320], [470, 313]].forEach(([x, y]) => { rect('#8b9087', x, y, 58, 12); rect('#a9aea3', x, y, 58, 3); rect('rgba(0,0,0,0.3)', x, y + 10, 58, 2); });

    // 5. techo de bloques oscuros y racimos de hojas redondeados
    for (let x = -10; x < W; x += 34) { const h = 12 + rnd() * 22 + (x < 70 || x > 690 ? 34 : 0); for (let y = 0; y < h; y += 34) roca(x, y, 34, ['#0b1510', '#10201a', '#08110d', '#152a1e'], false); }
    const racimo = (cx, cy, r, pal) => {
        for (let dy = -r; dy <= r; dy += 9) for (let dx = -r; dx <= r; dx += 9) {
            if (Math.hypot(dx, dy) > r + rnd() * 6 - 3) continue;
            rect(pick(pal), cx + dx, cy + dy, 10, 10);
        }
    };
    const hoja = ['#1d3a20', '#255028', '#16301a', '#2f5f2f'];
    [[70, 60, 26], [150, 48, 22], [330, 70, 26], [470, 40, 20], [520, 62, 30], [590, 44, 22], [664, 70, 28], [736, 50, 24], [790, 66, 28]].forEach(([x, y, r]) => {
        rect('#1a3a1e', x - 2, 0, 4, y - r * 0.5);
        racimo(x, y, r, hoja);
        for (let i = 0; i < 5; i++) rect('#ffd84a', x - r * 0.6 + rnd() * r * 1.2, y - r * 0.4 + rnd() * r * 0.9, 4, 4);
        halo(x, y, 40, '255,214,90', 0.22);
    });

    // 6. primer plano oscuro
    const hojaOsc = ['#0a1510', '#0f2018', '#08120d', '#142a1c'];
    for (let x = 0; x < 200; x += 26) for (let y = 322 + rnd() * 50; y < H; y += 26) roca(x, y, 26, hojaOsc, false);
    for (let x = 640; x < W; x += 26) for (let y = 314 + rnd() * 50; y < H; y += 26) roca(x, y, 26, hojaOsc, false);
    for (let i = 0; i < 16; i++) { const x = i < 8 ? 8 + rnd() * 180 : 626 + rnd() * 164, y = 325 + rnd() * 95; ctx.fillStyle = pick(['#6a34a8', '#8a4fd0', '#4e2584']); ctx.fillRect(x, y, 5, 5); ctx.fillRect(x + 5, y + 5, 5, 5); ctx.fillRect(x - 5, y + 5, 5, 5); }
    ctx.strokeStyle = '#2f6a30'; ctx.lineWidth = 2;
    for (let i = 0; i < 60; i++) { const x = rnd() * W, h = 8 + rnd() * 24, b = 330 + rnd() * 28; ctx.beginPath(); ctx.moveTo(x, b); ctx.lineTo(x + rnd() * 6 - 3, b - h); ctx.stroke(); }

    // 6b. estalactitas y raíces colgando del techo
    let s2 = 99;
    const r2 = () => { s2 = (s2 * 16807) % 2147483647; return s2 / 2147483647; };
    for (let i = 0; i < 26; i++) {
        const x = 20 + r2() * 760, len = 14 + r2() * 46;
        for (let y = 0; y < len; y += 8) {
            const w = Math.max(4, 16 - y * 0.28);
            rect(i % 3 === 0 ? '#2a2a24' : '#1b2420', x + (16 - w) / 2, y, w, 8);
        }
    }
    ctx.strokeStyle = '#3b2a1c'; ctx.lineWidth = 2;
    for (let i = 0; i < 18; i++) {
        const x = r2() * W, len = 20 + r2() * 60;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + (r2() * 24 - 12), len * 0.6, x + (r2() * 18 - 9), len); ctx.stroke();
    }
    // 6c. espuma en la base de la cascada y sombra proyectada de la columna
    for (let i = 0; i < 14; i++) rect('rgba(210,240,255,0.35)', 428 + r2() * 48, 292 + r2() * 14, 6 + r2() * 10, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.moveTo(240, 74); ctx.lineTo(262, 74); ctx.lineTo(286, 300); ctx.lineTo(240, 300); ctx.closePath(); ctx.fill();

    // 7. luz y viñeta
    ctx.globalCompositeOperation = 'lighter';
    halo(216, 176, 210, '255,150,40', 0.36);
    halo(306, 250, 120, '255,170,60', 0.14);
    halo(452, 190, 100, '80,140,255', 0.22);
    halo(506, 244, 66, '160,90,255', 0.24);
    ctx.globalCompositeOperation = 'source-over';
    g = ctx.createRadialGradient(W / 2, H / 2, 130, W / 2, H / 2, 520);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 80; i++) rect(rnd() < 0.6 ? 'rgba(255,224,120,0.75)' : 'rgba(190,230,255,0.5)', rnd() * W, 50 + rnd() * 360, 1 + (rnd() < 0.15 ? 1 : 0), 1 + (rnd() < 0.15 ? 1 : 0));
    }

    window.dibujarCueva = dibujarCueva;
    const cv = document.getElementById('cueva');
    if (cv) dibujarCueva(cv.getContext('2d'), cv.width, cv.height);
})();
