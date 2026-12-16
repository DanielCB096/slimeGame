"""Arte propio de Tula, la tortuga del caparazón protector (protagonista del Mundo 3).

Versión más cute: cabeza grande, ojos enormes con dos brillos, mejillas rosadas,
concha cálida con un corazón dorado y patitas redondas.

  - tula.png : 13 cuadros de 48x48 en una fila (ancla en los pies: (24, 44)).
        frames 0-1 idle (respira / parpadea), 2-5 caminar (pasitos lentos),
        6 salto, 7 caída, 8 caparazón (metida), 9 caparazón rebotando (estrellas),
        10 caparazón girando/dash (estelas), 11 triste/atrapada, 12 feliz (rescate).
  - _preview_tula.png : lámina de contacto.
"""
from PIL import Image, ImageDraw, ImageFont
import os, math

BASE = os.path.dirname(os.path.abspath(__file__))
S = 4
F = 48

OUT = (58, 34, 22, 255)
SKIN = (214, 158, 104, 255)
SKIN_L = (240, 196, 142, 255)
SKIN_D = (172, 114, 70, 255)
BELLY = (246, 222, 186, 255)
SHELL = (146, 92, 54, 255)
SHELL_L = (194, 134, 84, 255)
SHELL_D = (98, 56, 34, 255)
RIM = (232, 182, 118, 255)
RIM_D = (182, 128, 74, 255)
EYE_W = (255, 252, 244, 255)
PUPIL = (48, 30, 24, 255)
CHEEK = (250, 146, 146, 200)
MOUTH = (96, 44, 38, 255)
TONGUE = (242, 134, 134, 255)
TEAR = (146, 216, 250, 255)
SPARK = (255, 244, 170, 245)
HEART = (238, 106, 120, 255)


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


def corazon(d, cx, cy, s, fill, outline=None, w=1.2):
    """Corazoncito centrado en (cx, cy) de tamaño s (ancho total ~2.2*s)."""
    r = s * 0.52
    lx, rx = cx - s * 0.48, cx + s * 0.48
    pg(d, [(cx - s, cy - s * 0.05), (cx, cy + s), (cx + s, cy - s * 0.05)], fill, outline, w)
    el(d, (lx - r, cy - r * 1.15, lx + r, cy + r * 0.7), fill, outline, w)
    el(d, (rx - r, cy - r * 1.15, rx + r, cy + r * 0.7), fill, outline, w)
    el(d, (cx - s * 0.75, cy - s * 0.55, cx - s * 0.5, cy - s * 0.3), (255, 250, 230, 235))


def destello(d, x, y, r, col=SPARK):
    ln(d, [(x - r, y), (x + r, y)], col, 1.1)
    ln(d, [(x, y - r), (x, y + r)], col, 1.1)
    el(d, (x - 0.6, y - 0.6, x + 0.6, y + 0.6), (255, 255, 255, 245))


def concha(cx, cy, esc=1.0, ang=0.0):
    """Devuelve una capa RGBA con la concha (con corazón dorado) centrada en (cx, cy)."""
    im = Image.new("RGBA", (F * S, F * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    def tx(x):
        return cx + (x - 24) * esc

    def ty(y):
        return cy + (y - 28) * esc

    def B(a, b, c, e):
        return (tx(a), ty(b), tx(c), ty(e))

    def P(x, y):
        return (tx(x), ty(y))

    # reborde inferior de la concha
    el(d, B(4.2, 31.3, 37.8, 41.6), RIM, OUT, 2.0)
    el(d, B(8, 36.8, 34, 40.3), RIM_D)
    # cúpula
    el(d, B(6, 14, 35.6, 38.4), SHELL, OUT, 2.3)
    # brillo superior izquierdo
    el(d, B(9.8, 16.6, 23, 21.2), SHELL_L)
    el(d, B(11.4, 17.4, 16.4, 19.0), (238, 196, 142, 255))
    # líneas de placas
    ln(d, [P(14.4, 15.6), P(11.4, 22), P(12.4, 29), P(16, 35)], SHELL_D, 1.3)
    ln(d, [P(28.6, 15.6), P(31.2, 22), P(30.2, 29), P(26.6, 35)], SHELL_D, 1.3)
    ln(d, [P(7.8, 29.8), P(14, 31.6), P(21, 30.4), P(28, 31.6), P(34, 29.8)], SHELL_D, 1.2)
    # corazón dorado en el centro de la concha
    corazon(d, 20.8, 24.3, 4.4, RIM, SHELL_D, 1.3)
    el(d, B(10.2, 18.0, 12.6, 19.4), (255, 248, 224, 230))
    if ang:
        im = im.rotate(ang, resample=Image.BICUBIC, center=(cx * S, cy * S))
    return im


def pata(d, cx, cy, ancho=4.4, alto=2.7, incl=0.0):
    el(d, (cx - ancho, cy - alto, cx + ancho, cy + alto), SKIN_L, OUT, 1.6)
    # deditos
    for k in (-1, 0, 1):
        x = cx + k * 1.7
        ln(d, [(x, cy + alto - 0.5), (x, cy + alto + 0.1)], OUT, 0.7)


def ojo_tula(d, cx, cy, r, modo='normal', lookx=0.6, looky=0.35):
    if modo == 'cerrado':
        pts = [(cx - r * 0.85, cy - 0.2), (cx - r * 0.4, cy + r * 0.55), (cx + r * 0.4, cy + r * 0.55), (cx + r * 0.85, cy - 0.2)]
        ln(d, pts, OUT, 1.8)
        ln(d, [(cx + r * 0.8, cy - 0.1), (cx + r * 1.15, cy - 0.8)], OUT, 1.1)
    elif modo == 'feliz':
        pts = [(cx - r * 0.85, cy + 0.2), (cx - r * 0.35, cy - r * 0.55), (cx + r * 0.35, cy - r * 0.55), (cx + r * 0.85, cy + 0.2)]
        ln(d, pts, OUT, 2.0)
    elif modo == 'triste':
        el(d, (cx - r, cy - r, cx + r, cy + r), EYE_W, OUT, 1.4)
        el(d, (cx - r * 0.55 + lookx, cy - r * 0.1 + looky, cx + r * 0.65 + lookx, cy + r * 0.95 + looky), PUPIL)
        el(d, (cx - r * 0.5 + lookx, cy - r * 0.02 + looky, cx - r * 0.1 + lookx, cy + r * 0.38 + looky), (255, 255, 255, 255))
        el(d, (cx + r * 0.25 + lookx, cy + r * 0.42 + looky, cx + r * 0.48 + lookx, cy + r * 0.68 + looky), (255, 255, 255, 235))
        ln(d, [(cx - r * 1.0, cy - r * 1.05), (cx + r * 0.45, cy - r * 1.45)], OUT, 1.3)
    else:
        el(d, (cx - r, cy - r, cx + r, cy + r), EYE_W, OUT, 1.4)
        pr = r * (0.64 if modo != 'grande' else 0.68)
        px, py = cx + lookx, cy + looky
        el(d, (px - pr, py - pr, px + pr, py + pr), PUPIL)
        el(d, (px - pr * 0.72, py - pr * 0.78, px - pr * 0.05, py - pr * 0.12), (255, 255, 255, 255))
        el(d, (px + pr * 0.22, py + pr * 0.22, px + pr * 0.56, py + pr * 0.56), (255, 255, 255, 225))
        if modo == 'grande':
            ln(d, [(cx - r * 0.75, cy - r * 0.95), (cx - r * 1.05, cy - r * 1.3)], OUT, 1.2)
            ln(d, [(cx - r * 0.15, cy - r * 1.05), (cx - r * 0.2, cy - r * 1.45)], OUT, 1.1)


def tula_frame(idx):
    im = Image.new("RGBA", (F * S, F * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    # ----- frames solo de caparazón (8, 9, 10) -----
    if idx == 8:
        el(d, (9, 41.5, 39, 45), (30, 20, 14, 70))
        im.alpha_composite(concha(24, 29.5, 1.08))
        destello(d, 36, 16, 2.6)
        el(d, (12, 20, 15.5, 22), (255, 248, 224, 220))
        return im.resize((F, F), Image.LANCZOS)
    if idx == 9:
        el(d, (8, 41.5, 40, 45), (30, 20, 14, 70))
        im.alpha_composite(concha(24, 29, 1.08, ang=8))
        # estrellitas de rebote
        for x, y, r in [(8, 16, 2.4), (40, 13, 2.0), (41, 26, 1.8), (6, 28, 1.6)]:
            destello(d, x, y, r)
        for x0, y0, x1, y1 in [(4, 42, 9, 39), (44, 41, 39, 38)]:
            ln(d, [(x0, y0), (x1, y1)], (255, 236, 190, 210), 1.4)
        return im.resize((F, F), Image.LANCZOS)
    if idx == 10:
        el(d, (11, 41.5, 41, 45), (30, 20, 14, 60))
        im.alpha_composite(concha(26, 29, 1.06, ang=-24))
        for yy, l in [(20, 8), (26, 11), (33, 7)]:
            ln(d, [(1.5, yy), (1.5 + l, yy)], (255, 246, 214, 215), 1.5)
        destello(d, 15, 18, 1.8)
        return im.resize((F, F), Image.LANCZOS)

    # ----- frames con cuerpo -----
    bob = 0.0
    head_dy = 0.0
    head_dx = 0.0
    ojo_modo = 'normal'
    boca = 'sonrisa'
    pie_izq = 0.0
    pie_der = 0.0
    pie_izq_x = 15.0
    pie_der_x = 34.0
    en_aire = False
    feliz = False
    triste = False

    if idx == 0:
        bob = 0.0
    elif idx == 1:
        bob = 0.7
        ojo_modo = 'cerrado'
    elif 2 <= idx <= 5:
        k = idx - 2
        bob = [-0.5, -1.3, -0.5, -1.3][k]
        pie_izq = [0.0, -1.3, 0.0, 0.7][k]
        pie_der = [-1.0, 0.0, -0.6, 0.0][k]
        pie_izq_x = 15.0 + [-0.8, 0.2, 0.8, 0.0][k]
        pie_der_x = 34.0 + [0.8, 0.0, -0.6, 0.0][k]
        head_dy = [-0.2, -0.6, -0.2, -0.5][k]
    elif idx == 6:
        bob = -2.6
        head_dy = -1.2
        pie_izq = 1.6; pie_der = 1.6
        pie_izq_x = 17.0; pie_der_x = 32.0
        ojo_modo = 'normal'
        boca = 'abierta'
        en_aire = True
    elif idx == 7:
        bob = -0.8
        head_dy = -0.2
        pie_izq = -1.4; pie_der = -1.4
        pie_izq_x = 13.5; pie_der_x = 35.5
        ojo_modo = 'normal'
        boca = 'o'
        en_aire = True
    elif idx == 11:
        bob = 1.0
        head_dy = 1.6
        head_dx = -0.6
        ojo_modo = 'triste'
        boca = 'triste'
        triste = True
    elif idx == 12:
        bob = -1.6
        head_dy = -1.0
        ojo_modo = 'grande'
        boca = 'abierta'
        feliz = True
        pie_izq = 0.8; pie_der = 0.8

    if not en_aire:
        el(d, (8, 41.6, 40.5, 45.3), (30, 20, 14, 65))
    else:
        el(d, (12, 42.2, 36.5, 45.2), (30, 20, 14, 40))

    # cola
    pg(d, [(6.6, 33.4 + bob), (2.6, 31.6 + bob), (4.4, 36.6 + bob)], SKIN, OUT, 1.7)
    # concha
    im.alpha_composite(concha(21.2, 28.2 + bob * 0.8, 1.0))
    # patitas
    pata(d, pie_izq_x, 42.0 + pie_izq + bob * 0.2, 4.0, 2.5)
    pata(d, pie_der_x, 42.2 + pie_der + bob * 0.2, 4.4, 2.7)

    # cabeza grande
    hx = 36.2 + head_dx
    hy = 22.4 + bob + head_dy
    el(d, (hx - 10.4, hy - 9.4, hx + 10.4, hy + 9.2), SKIN, OUT, 2.2)
    # brillo y manchitas
    el(d, (hx - 8.0, hy - 8.0, hx - 1.0, hy - 4.6), SKIN_L)
    el(d, (hx - 6.4, hy - 7.0, hx - 3.0, hy - 5.8), (255, 226, 188, 220))
    el(d, (hx + 5.0, hy - 8.4, hx + 7.4, hy - 6.4), SKIN_D)
    el(d, (hx + 7.0, hy - 4.2, hx + 8.4, hy - 2.8), SKIN_D)
    # mejillas
    el(d, (hx - 9.8, hy + 1.8, hx - 5.0, hy + 5.2), CHEEK)
    el(d, (hx + 5.4, hy + 1.8, hx + 10.0, hy + 5.2), CHEEK)

    # ojos enormes
    ey = hy - 2.0
    ex1, ex2 = hx - 4.2, hx + 3.8
    r_ojo = 3.7
    ojo_tula(d, ex1, ey, r_ojo, modo=ojo_modo, lookx=0.7, looky=0.5)
    ojo_tula(d, ex2, ey, r_ojo, modo=ojo_modo, lookx=0.7, looky=0.5)

    # boquita
    mx, my = hx + 0.4, hy + 5.0
    if boca == 'sonrisa':
        pts = [(mx - 2.6 + 5.2 * i / 6.0, my + 1.1 * math.sin(i / 6.0 * math.pi)) for i in range(7)]
        ln(d, pts, MOUTH, 1.6)
    elif boca == 'abierta':
        el(d, (mx - 2.8, my - 1.4, mx + 2.8, my + 3.4), (96, 44, 38, 255), OUT, 1.3)
        el(d, (mx - 1.5, my + 1.3, mx + 1.5, my + 3.1), TONGUE)
    elif boca == 'o':
        el(d, (mx - 2.0, my - 1.2, mx + 2.0, my + 2.8), (96, 44, 38, 255), OUT, 1.3)
        el(d, (mx - 1.0, my + 0.9, mx + 1.0, my + 2.5), TONGUE)
    else:  # triste
        pts = [(mx - 2.4 + 4.8 * i / 4.0, my + 1.2 - 1.2 * math.sin(i / 4.0 * math.pi)) for i in range(5)]
        ln(d, pts, MOUTH, 1.5)
    if triste:
        # lagrimita y gotita
        el(d, (ex1 - r_ojo - 1.6, ey - 0.8, ex1 - r_ojo + 0.8, ey + 2.4), TEAR, OUT, 0.8)
        el(d, (ex2 + r_ojo - 0.9, ey + 1.4, ex2 + r_ojo + 1.0, ey + 3.6), TEAR, OUT, 0.7)
    if feliz:
        # chispitas y corazoncitos
        for x, y, r in [(hx - 11.2, hy - 6.2, 2.2), (hx + 10.8, hy - 5.2, 2.0), (7.2, 15.6, 2.0), (41.5, 10.2, 1.7)]:
            destello(d, x, y, r)
        corazon(d, 8.0, 23.5, 2.2, HEART, OUT, 0.9)
        corazon(d, 42.0, 34.0, 1.8, HEART, OUT, 0.8)
    return im.resize((F, F), Image.LANCZOS)


frames = [tula_frame(i) for i in range(13)]
hoja = Image.new("RGBA", (F * len(frames), F), (0, 0, 0, 0))
for i, fr in enumerate(frames):
    hoja.paste(fr, (i * F, 0))
hoja.save(os.path.join(BASE, "tula.png"))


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
    etiquetas = ["idle 0", "idle 1", "caminar 0", "caminar 1", "caminar 2", "caminar 3",
                 "salto", "caída", "caparazón", "caparazón rebote", "caparazón giro", "triste", "feliz"]
    W, H = 20 + len(frames) * (fw + 8) + 20, 70 + fw + 56
    pv = Image.new("RGB", (W, H), (36, 42, 60))
    d = ImageDraw.Draw(pv)
    fT = fuente(26); fL = fuente(13)
    t1 = "TULA (TORTUGA) - HOJA DE ANIMACIONES"
    d.text(((W - d.textlength(t1, font=fT)) / 2, 12), t1, font=fT, fill=(255, 214, 150))
    for i, fr in enumerate(frames):
        big = fr.resize((fw, fw), Image.LANCZOS)
        px = 20 + i * (fw + 8)
        py = 58
        d.rectangle([px, py, px + fw, py + fw], fill=(52, 60, 92), outline=(86, 98, 132))
        pv.paste(big, (px, py), big)
        d.text((px + (fw - d.textlength(etiquetas[i], font=fL)) / 2, py + fw + 8), etiquetas[i], font=fL, fill=(220, 228, 244))
    d.text((20, H - 22), "tula.png 624x48 (13 cuadros de 48x48, ancla pies (24, 44))", font=fL, fill=(190, 200, 220))
    pv.save(os.path.join(BASE, "_preview_tula.png"))


preview()
print("Tula: tula.png 624x48 | _preview_tula.png")
