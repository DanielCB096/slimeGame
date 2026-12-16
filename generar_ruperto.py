"""Arte propio de Ruperto, la rana de lengua-gancho (protagonista del Mundo 2).

  - ruperto.png : 12 cuadros de 48x48 en una fila (ancla en los pies: (24, 44)).
        frames 0-1 idle (respira, lengua rosada enroscada, parpadeo),
        2-5 correr (saltitos, lengua recogida), 6 salto (estirado, boca abierta),
        7 caída (patas abiertas), 8 lengua lista (agachado, boca abierta),
        9 lengua lanzada (gancho largo hacia la derecha),
        10 dash (impulso con estelas), 11 triste/atrapado (ojos llorosos).
  - _preview_ruperto.png : lámina de contacto.
"""
from PIL import Image, ImageDraw, ImageFont
import os, math

BASE = os.path.dirname(os.path.abspath(__file__))
S = 4
F = 48

OUT = (24, 58, 64, 255)
BODY = (73, 179, 166, 255)
BODY_D = (46, 136, 130, 255)
BODY_L = (124, 216, 203, 255)
BELLY = (185, 236, 214, 255)
BELLY_L = (224, 250, 238, 255)
EYE_W = (252, 250, 242, 255)
PUPIL = (26, 32, 44, 255)
CHEEK = (240, 138, 150, 190)
TONGUE = (240, 128, 144, 255)
TONGUE_D = (190, 84, 110, 255)
TONGUE_L = (255, 178, 186, 255)
SPOT = (54, 144, 136, 150)
TEAR = (140, 210, 246, 255)


def sc(pts):
    return [(x * S, y * S) for x, y in pts]


def el(d, box, fill, outline=None, w=0):
    x0, y0, x1, y1 = box
    d.ellipse([x0 * S, y0 * S, x1 * S, y1 * S], fill=fill, outline=outline,
              width=int(round(w * S)) if outline else 0)


def pg(d, pts, fill, outline=None, w=0):
    d.polygon(sc(pts), fill=fill)
    if outline:
        d.line(sc(pts + [pts[0]]), fill=outline, width=int(round(w * S)), joint='curve')


def ln(d, pts, fill, w=2.0):
    wpx = max(1, int(round(w * S)))
    P = sc(pts)
    d.line(P, fill=fill, width=wpx, joint='curve')
    r = wpx / 2.0
    for x, y in P:
        d.ellipse([x - r, y - r, x + r, y + r], fill=fill)


def lengua(d, pts, w=3.4):
    ln(d, pts, OUT, w + 2.2)
    ln(d, pts, TONGUE, w)
    # brillo superior
    hi = [(x, y - w * 0.24) for x, y in pts]
    ln(d, hi, TONGUE_L, w * 0.32)


def ojo(d, cx, cy, r, lookx=1.1, looky=0.2, modo='normal'):
    if modo == 'feliz':
        el(d, (cx - r, cy - r, cx + r, cy + r), EYE_W, OUT, 1.4)
        el(d, (cx - r * 0.5, cy - r * 0.1, cx + r * 0.5, cy + r * 0.7), PUPIL)
        el(d, (cx - r * 0.32, cy - r * 0.02, cx - r * 0.05, cy + r * 0.28), (255, 255, 255, 255))
    elif modo == 'cerrado':
        ln(d, [(cx - r * 0.85, cy + 0.2), (cx, cy + r * 0.45), (cx + r * 0.85, cy + 0.2)], OUT, 1.8)
    elif modo == 'triste':
        el(d, (cx - r, cy - r, cx + r, cy + r), EYE_W, OUT, 1.5)
        el(d, (cx - r * 0.52 + lookx, cy - r * 0.05 + looky, cx + r * 0.52 + lookx, cy + r * 0.85 + looky), PUPIL)
        el(d, (cx - r * 0.5 + lookx, cy - r * 0.05 + looky, cx - r * 0.15 + lookx, cy + r * 0.3 + looky), (255, 255, 255, 255))
        # cejita caída
        ln(d, [(cx - r * 1.0, cy - r * 1.05), (cx + r * 0.55, cy - r * 1.35)], OUT, 1.4)
    elif modo == 'decidido':
        el(d, (cx - r, cy - r, cx + r, cy + r), EYE_W, OUT, 1.4)
        el(d, (cx - r * 0.55 + lookx, cy - r * 0.55, cx + r * 0.55 + lookx, cy + r * 0.55), PUPIL)
        el(d, (cx - r * 0.35 + lookx, cy - r * 0.35, cx - r * 0.05 + lookx, cy - r * 0.05), (255, 255, 255, 255))
    else:
        el(d, (cx - r, cy - r, cx + r, cy + r), EYE_W, OUT, 1.5)
        el(d, (cx - r * 0.5 + lookx, cy - r * 0.55 + looky, cx + r * 0.5 + lookx, cy + r * 0.55 + looky), PUPIL)
        el(d, (cx - r * 0.32 + lookx, cy - r * 0.36 + looky, cx - r * 0.02 + lookx, cy - r * 0.06 + looky), (255, 255, 255, 255))


def ruperto_frame(idx):
    im = Image.new("RGBA", (F * S, F * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx = 24
    bob = 0.0
    ojo_modo = 'normal'
    ojo_y = -2.6
    boca = 'sonrisa'
    lengua_modo = 'enroscada'
    pie_izq = 0.0
    pie_der = 0.0
    cuerpo_rx, cuerpo_ry = 13.0, 14.0
    desvio = 0.0

    if idx in (0, 1):
        bob = 0.8 if idx == 1 else 0.0
        if idx == 1:
            boca = 'sonrisa'
    elif 2 <= idx <= 5:
        k = idx - 2
        bob = [-0.8, -2.0, -1.0, -1.8][k]
        pie_izq = [-1.2, 0.0, 1.0, 0.0][k]
        pie_der = [1.0, 0.0, -1.2, 0.0][k]
        lengua_modo = 'fuera'
        boca = 'abierta'
    elif idx == 6:
        bob = -3.0
        cuerpo_rx, cuerpo_ry = 11.5, 15.0
        boca = 'o'
        lengua_modo = 'ninguna'
        pie_izq = 1.2; pie_der = -1.2
    elif idx == 7:
        bob = -1.0
        cuerpo_rx, cuerpo_ry = 14.5, 13.0
        boca = 'o'
        lengua_modo = 'ninguna'
        pie_izq = 1.8; pie_der = -1.8
    elif idx == 8:
        bob = 2.0
        cuerpo_rx, cuerpo_ry = 14.0, 12.0
        boca = 'abierta'
        lengua_modo = 'ninguna'
        ojo_modo = 'decidido'
    elif idx == 9:
        bob = 1.0
        desvio = -1.5
        boca = 'abierta'
        lengua_modo = 'lanzada'
        ojo_modo = 'decidido'
    elif idx == 10:
        bob = 0.5
        desvio = 2.0
        cuerpo_rx, cuerpo_ry = 13.5, 13.0
        boca = 'abierta'
        lengua_modo = 'fuera'
        ojo_modo = 'decidido'
    else:  # 11 triste
        bob = 1.8
        cuerpo_rx, cuerpo_ry = 12.5, 13.0
        boca = 'triste'
        lengua_modo = 'caida'
        ojo_modo = 'triste'

    cy = 29 + bob
    cy += 0 if idx != 0 else -0.5

    # patas traseras
    for s, dy in ((-1, pie_izq), (1, pie_der)):
        fx = cx + s * 8.5 + (desvio * 0.5)
        el(d, (fx - 4.2, 39.4 + dy + bob * 0.2, fx + 4.2, 44.2 + dy + bob * 0.2), BODY_D, OUT, 1.4)
        ln(d, [(fx - 2.2, 42.8 + dy), (fx - 2.2, 44.0 + dy)], OUT, 0.8)
        ln(d, [(fx + 0.2, 43.0 + dy), (fx + 0.2, 44.2 + dy)], OUT, 0.8)

    # cuerpo
    bx = cx + desvio
    el(d, (bx - cuerpo_rx, cy - cuerpo_ry, bx + cuerpo_rx, cy + cuerpo_ry), BODY, OUT, 2.2)
    # barriga clara
    el(d, (bx - 8.4, cy - 3.0, bx + 8.4, cy + cuerpo_ry - 1.6), BELLY)
    el(d, (bx - 4.6, cy + 1.0, bx + 1.6, cy + 8.0), BELLY_L)
    # brillo y manchitas
    el(d, (bx - 10.2, cy - 10.0, bx - 4.6, cy - 5.2), BODY_L)
    el(d, (bx - 10.8, cy + 2.6, bx - 7.6, cy + 5.8), SPOT)
    el(d, (bx + 8.2, cy + 0.4, bx + 11.0, cy + 3.2), SPOT)
    el(d, (bx + 4.0, cy - 10.4, bx + 6.2, cy - 8.2), SPOT)

    # mejillas
    el(d, (bx - 13.2, cy - 0.6, bx - 9.0, cy + 2.6), CHEEK)
    el(d, (bx + 9.0, cy - 0.6, bx + 13.2, cy + 2.6), CHEEK)

    # ojos saltones arriba
    for s in (-1, 1):
        ex = bx + s * 7.0
        ey = cy - 12.4 + ojo_y * 0.0
        el(d, (ex - 6.4, ey - 5.6, ex + 6.4, ey + 6.4), BODY, OUT, 1.8)
        ojo(d, ex, ey + 0.4, 4.5, lookx=1.1 if idx != 10 else 1.5, looky=0.3, modo=ojo_modo)
    if idx == 11:
        el(d, (bx - 13.0, cy - 8.8, bx - 10.4, cy - 5.6), TEAR, OUT, 0.8)

    # boca
    mx, my = bx, cy + 4.2
    if boca == 'sonrisa':
        pts = [(mx - 5.6 + 11.2 * i / 8.0, my + 2.2 * math.sin(i / 8.0 * math.pi)) for i in range(9)]
        ln(d, pts, OUT, 1.8)
        # comisuras
        ln(d, [(mx - 6.4, my - 0.6), (mx - 5.6, my + 0.8)], OUT, 1.4)
        ln(d, [(mx + 6.4, my - 0.6), (mx + 5.6, my + 0.8)], OUT, 1.4)
    elif boca == 'abierta':
        el(d, (mx - 4.6, my - 2.2, mx + 4.6, my + 4.8), (62, 30, 46, 255), OUT, 1.6)
        el(d, (mx - 2.6, my + 1.0, mx + 2.6, my + 4.2), TONGUE)
    elif boca == 'o':
        el(d, (mx - 2.8, my - 1.8, mx + 2.8, my + 4.2), (62, 30, 46, 255), OUT, 1.6)
        el(d, (mx - 1.4, my + 1.4, mx + 1.4, my + 3.8), TONGUE)
    else:  # triste
        pts = [(mx - 4.6 + 9.2 * i / 6.0, my + 2.0 - 1.6 * math.sin(i / 6.0 * math.pi)) for i in range(7)]
        ln(d, pts, OUT, 1.7)

    # lengua
    if lengua_modo == 'enroscada':
        wig = 0.8 if idx == 1 else 0.0
        pts = [(mx + 2.0, my + 0.6), (mx + 8.0, my + 2.2), (mx + 12.4, my - 0.6 - wig),
               (mx + 11.4, my - 4.4 - wig), (mx + 8.2, my - 3.4 - wig), (mx + 9.2, my - 0.8 - wig)]
        lengua(d, pts, 3.0)
    elif lengua_modo == 'fuera':
        pts = [(mx + 2.0, my + 0.2), (mx + 7.2, my + 1.6), (mx + 9.6, my + 0.2)]
        lengua(d, pts, 2.8)
    elif lengua_modo == 'lanzada':
        yy = my - 1.6
        pts = [(mx + 2.5, my - 0.2), (mx + 7.5, yy - 0.2), (mx + 13.5, yy), (mx + 19.0, yy - 0.8),
               (mx + 22.2, yy - 3.4), (mx + 20.2, yy - 5.0)]
        lengua(d, pts, 3.4)
        # punta enganchada
        el(d, (mx + 18.4, yy - 5.6, mx + 22.8, yy - 0.8), TONGUE, OUT, 1.2)
        el(d, (mx + 19.0, yy - 4.8, mx + 21.0, yy - 2.8), TONGUE_L)
    elif lengua_modo == 'caida':
        pts = [(mx + 1.2, my + 0.4), (mx + 4.6, my + 2.6), (mx + 5.2, my + 5.4)]
        lengua(d, pts, 2.6)

    if idx == 10:
        # estelas de dash hacia la izquierda
        for k, (yy, l) in enumerate([(cy - 6, 7), (cy - 1, 10), (cy + 4, 6)]):
            ln(d, [(3.0, yy), (3.0 + l, yy)], (236, 246, 250, 210), 1.5)
    return im.resize((F, F), Image.LANCZOS)


frames = [ruperto_frame(i) for i in range(12)]
hoja = Image.new("RGBA", (F * len(frames), F), (0, 0, 0, 0))
for i, fr in enumerate(frames):
    hoja.paste(fr, (i * F, 0))
hoja.save(os.path.join(BASE, "ruperto.png"))


def fuente(size, bold=True):
    for n in (["arialbd.ttf", "ARIALBD.TTF"] if bold else ["arial.ttf", "ARIAL.TTF"]):
        p = os.path.join("C:/Windows/Fonts", n)
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def preview():
    esc = 3
    fw = F * esc
    etiquetas = ["idle 0", "idle 1", "correr 0", "correr 1", "correr 2", "correr 3",
                 "salto", "caída", "lengua lista", "lengua lanzada", "dash", "triste"]
    W, H = 20 + len(frames) * (fw + 8) + 20, 70 + fw + 56
    pv = Image.new("RGB", (W, H), (36, 42, 60))
    d = ImageDraw.Draw(pv)
    fT = fuente(26); fL = fuente(13)
    t1 = "RUPERTO (RANA) - HOJA DE ANIMACIONES"
    d.text(((W - d.textlength(t1, font=fT)) / 2, 12), t1, font=fT, fill=(140, 236, 214))
    for i, fr in enumerate(frames):
        big = fr.resize((fw, fw), Image.LANCZOS)
        px = 20 + i * (fw + 8)
        py = 58
        d.rectangle([px, py, px + fw, py + fw], fill=(52, 60, 92), outline=(86, 98, 132))
        pv.paste(big, (px, py), big)
        d.text((px + (fw - d.textlength(etiquetas[i], font=fL)) / 2, py + fw + 8), etiquetas[i], font=fL, fill=(220, 228, 244))
    d.text((20, H - 22), "ruperto.png 576x48 (12 cuadros de 48x48, ancla pies (24, 44))", font=fL, fill=(190, 200, 220))
    pv.save(os.path.join(BASE, "_preview_ruperto.png"))


preview()
print("Ruperto: ruperto.png 576x48 | _preview_ruperto.png")
