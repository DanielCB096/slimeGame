"""Arte propio del Jefe 2: La Madre Lanzarrocas (T2-07) + roca gigante, pilares y moño.

Diseño propio en estilo cartoon con contorno oscuro (como el Rey Lancero):
  - jefe_lanzarrocas.png : 4 columnas x 6 filas de cuadros de 112x112.
        filas: 0 reposo, 1 apunta (roca en alto), 2 lanza (empuje), 3 recupera,
               4 enojo (ojos rojos + vapor), 5 derrota (cae entre polvo).
        ancla en los pies: (56, 106). Sin moño.
  - roca_gigante.png     : 8 cuadros de 64x64 (roca rodando, con brillo y grietas).
  - pilar.png            : 5 cuadros de 32x252 (0..3 grietas crecientes, 4 escombros).
  - _preview_madre.png   : lámina de contacto.
"""
from PIL import Image, ImageDraw, ImageFont
import os, math

BASE = os.path.dirname(os.path.abspath(__file__))
S = 3   # supermuestreo
F = 112

OUT = (42, 44, 48, 255)
ST_L = (188, 200, 182, 255)
ST_M = (146, 160, 146, 255)
ST_D = (104, 118, 108, 255)
ST_DD = (72, 84, 78, 255)
ST_HI = (224, 234, 216, 255)
MOSS = (112, 176, 86, 255)
MOSS_D = (68, 124, 58, 255)
MOSS_L = (164, 214, 126, 255)
EYE_W = (250, 246, 236, 255)
PUPIL = (36, 28, 36, 255)
EYE_R = (240, 70, 70, 255)
BOW = (228, 96, 124, 255)
BOW_D = (176, 58, 88, 255)
BOW_L = (250, 158, 178, 255)
ROCK_L = (178, 190, 174, 255)
ROCK_M = (132, 146, 136, 255)
ROCK_D = (88, 100, 94, 255)
MOSS_ROCK = (122, 172, 94, 255)
STEAM = (238, 242, 248, 235)
STEAM_OUT = (150, 156, 170, 235)
DUST = (196, 190, 180, 190)


def sc(pts):
    return [(x * S, y * S) for x, y in pts]


def rr(d, box, r, fill, outline=None, w=0):
    x0, y0, x1, y1 = box
    d.rounded_rectangle([x0 * S, y0 * S, x1 * S, y1 * S], radius=r * S, fill=fill,
                        outline=outline, width=int(round(w * S)) if outline else 0)


def el(d, box, fill, outline=None, w=0):
    x0, y0, x1, y1 = box
    d.ellipse([x0 * S, y0 * S, x1 * S, y1 * S], fill=fill, outline=outline,
              width=int(round(w * S)) if outline else 0)


def pg(d, pts, fill, outline=None, w=0):
    d.polygon(sc(pts), fill=fill)
    if outline:
        d.line(sc(pts + [pts[0]]), fill=outline, width=int(round(w * S)), joint='curve')


def ln(d, pts, fill, w=2.5):
    wpx = int(round(w * S))
    P = sc(pts)
    d.line(P, fill=fill, width=wpx, joint='curve')
    r = wpx / 2.0
    for x, y in P:
        d.ellipse([x - r, y - r, x + r, y + r], fill=fill)


def miembro(d, a, b, w, col, out=OUT):
    """Brazo/pierna de piedra con contorno: línea gruesa con borde oscuro."""
    ln(d, [a, b], out, w + 3.2)
    ln(d, [a, b], col, w)


def roca(d, cx, cy, rx, ry, luz=0.0):
    el(d, (cx - rx, cy - ry, cx + rx, cy + ry), ROCK_M, OUT, 3)
    el(d, (cx - rx * 0.72, cy - ry * 0.78, cx + rx * 0.42, cy + ry * 0.18), ROCK_L)
    el(d, (cx - rx * 0.35, cy - ry * 0.5, cx + rx * 0.1, cy - ry * 0.16), ST_HI)
    ln(d, [(cx + rx * 0.15, cy - ry * 0.1), (cx + rx * 0.45, cy + ry * 0.25), (cx + rx * 0.25, cy + ry * 0.6)], ROCK_D, 2)
    ln(d, [(cx - rx * 0.5, cy + ry * 0.35), (cx - rx * 0.2, cy + ry * 0.5)], ROCK_D, 1.8)


def corona_madre(d, dx=0, dy=0):
    """Corona pequeña de piedra con musgo, como en el diseño de la Madre."""
    pts = [(43 + dx, 23 + dy), (42 + dx, 10 + dy), (49 + dx, 16 + dy), (56 + dx, 7 + dy),
           (63 + dx, 16 + dy), (70 + dx, 10 + dy), (69 + dx, 23 + dy)]
    pg(d, pts, ST_L, OUT, 2.6)
    ln(d, [(46 + dx, 20 + dy), (66 + dx, 20 + dy)], ST_D, 2.0)
    el(d, (54 + dx, 14 + dy, 58 + dx, 18 + dy), MOSS, MOSS_D, 1.4)
    el(d, (44 + dx, 12 + dy, 47 + dx, 15 + dy), ST_HI)
    el(d, (66 + dx, 12 + dy, 69 + dx, 15 + dy), ST_HI)


def vapor(d, x, y, r):
    for ox, oy, rr2 in [(0, 0, 1.0), (-0.8, 0.25, 0.68), (0.8, 0.28, 0.7), (0.05, -0.55, 0.6)]:
        el(d, (x + ox * r - r * rr2 - 2.2, y + oy * r - r * rr2 - 2.2, x + ox * r + r * rr2 + 2.2, y + oy * r + r * rr2 + 2.2), STEAM_OUT)
    for ox, oy, rr2 in [(0, 0, 1.0), (-0.8, 0.25, 0.68), (0.8, 0.28, 0.7), (0.05, -0.55, 0.6)]:
        el(d, (x + ox * r - r * rr2, y + oy * r - r * rr2, x + ox * r + r * rr2, y + oy * r + r * rr2), STEAM)
    el(d, (x - r * 0.35, y - r * 0.45, x + r * 0.25, y + r * 0.05), (252, 253, 255, 220))


def golem(row, col):
    im = Image.new("RGBA", (F * S, F * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if row == 5:
        return golem_derrota(im, d, col)

    # parámetros por fila/columna
    bob = [0, -1, 0, -1][col] if row == 0 else 0
    squat = 0
    dx = 0
    if row == 1:
        squat = [2, 4, 5, 4][col]
    elif row == 2:
        dx = [1, 4, 3, 2][col]
    elif row == 3:
        bob = [0, 1, 0, 1][col]
    elif row == 4:
        dx = [0, 1.5, -1.5, 1][col]
        bob = [0, -1, 0, -1][col]
    dy = bob + squat

    def T(box):
        return (box[0] + dx, box[1] + dy, box[2] + dx, box[3] + dy)

    # pies (fijos, sin bob)
    rr(d, (25, 95, 47, 107), 5, ST_D, OUT, 3)
    rr(d, (65, 95, 87, 107), 5, ST_D, OUT, 3)
    el(d, (29, 96, 43, 100), ST_M)

    # brazos (detrás del torso en reposo/enojo)
    if row in (0, 3, 4):
        wob = 0 if row != 4 else [0, -2, 2, -1][col]
        rr(d, (T((8, 62 - wob, 25, 96 - wob))), 8, ST_D, OUT, 3)
        rr(d, (T((87, 62 + wob, 104, 96 + wob))), 8, ST_D, OUT, 3)
        el(d, T((11, 88 - wob, 23, 99 - wob)), ST_M, OUT, 2.2)
        el(d, T((89, 88 + wob, 101, 99 + wob)), ST_M, OUT, 2.2)

    # torso (boulder)
    rr(d, T((24, 52, 88, 100)), 14, ST_M, OUT, 3.4)
    rr(d, T((29, 55, 83, 76)), 10, ST_L)
    rr(d, T((30, 84, 82, 97)), 7, ST_D)
    ln(d, [(36 + dx, 64 + dy), (42 + dx, 70 + dy), (38 + dx, 76 + dy)], ST_DD, 2)
    ln(d, [(74 + dx, 58 + dy), (69 + dx, 66 + dy), (75 + dx, 71 + dy)], ST_DD, 1.8)

    # musgo en hombros y manchas de musgo en el cuerpo
    el(d, T((15, 49, 39, 64)), MOSS, MOSS_D, 2.4)
    el(d, T((73, 49, 97, 64)), MOSS, MOSS_D, 2.4)
    el(d, T((20, 50, 30, 56)), MOSS_L)
    el(d, T((80, 50, 90, 56)), MOSS_L)
    el(d, T((27, 78, 41, 88)), MOSS, MOSS_D, 2.0)
    el(d, T((70, 80, 82, 88)), MOSS_D)
    el(d, T((29, 79, 36, 84)), MOSS_L)
    el(d, T((28, 95, 40, 101)), MOSS_D)

    # cabeza con corona de piedra
    rr(d, T((36, 22, 76, 57)), 11, ST_L, OUT, 3.4)
    rr(d, T((39, 48, 73, 55)), 4, ST_M)
    el(d, T((63, 22, 75, 30)), MOSS, MOSS_D, 2.0)   # musgo en un lado de la cabeza
    corona_madre(d, dx, dy)

    # ojos y cejas
    ex1, ex2, ey = 48 + dx, 64 + dx, 38 + dy
    if row == 4:
        col_ojo = EYE_R
    else:
        col_ojo = EYE_W
    for ex in (ex1, ex2):
        el(d, (ex - 4.6, ey - 4.6, ex + 4.6, ey + 4.6), col_ojo, OUT, 2.4)
    mirando = 1.2 if row in (1, 2) else (0 if row == 0 else (-0.8 if row == 3 else 0))
    my = -0.8 if row in (1, 2) else (1.1 if row == 205 else (1.2 if row == 3 else 0))
    for ex in (ex1, ex2):
        el(d, (ex + mirando - 2.1, ey + my - 2.1, ex + mirando + 2.1, ey + my + 2.1), PUPIL)
    # cejas
    ceja = 3.2 if row == 4 else 2.8
    ln(d, [(ex1 - 7, ey - 8.5), (ex1 + 4, ey - 4.5)], OUT, ceja)
    ln(d, [(ex2 + 7, ey - 8.5), (ex2 - 4, ey - 4.5)], OUT, ceja)

    # boca
    mx, my2 = 56 + dx, 47 + dy
    if row == 4:
        rr(d, (mx - 8, my2 - 1, mx + 8, my2 + 6), 3, (70, 16, 26, 255), OUT, 2.2)
        rr(d, (mx - 5, my2 + 0.2, mx + 5, my2 + 2.6), 1, EYE_W)
    elif row == 2:
        el(d, (mx - 3.4, my2 - 2.2, mx + 3.4, my2 + 3.4), (70, 16, 26, 255), OUT, 2)
    elif row == 1:
        ln(d, [(mx - 6, my2 + 2), (mx - 2, my2 - 0.5), (mx + 2, my2 - 0.5), (mx + 6, my2 + 2)], OUT, 2.4)
    else:
        ln(d, [(mx - 6, my2 + 1), (mx - 2, my2 + 2.6), (mx + 2, my2 + 2.6), (mx + 6, my2 + 1)], OUT, 2.4)

    # brazo/moñó según fila
    if row == 1:
        rcy = [27, 24, 21, 18][col]
        # brazos levantados hacia la roca gigante
        miembro(d, (22 + dx, 60 + dy), (36 + dx, rcy + 9), 8, ST_D)
        miembro(d, (90 + dx, 60 + dy), (78 + dx, rcy + 9), 8, ST_D)
        roca(d, 57 + dx, rcy, 26, 16)
        # musgo sobre la roca
        el(d, (43 + dx, rcy - 15, 59 + dx, rcy - 8), MOSS_ROCK, MOSS_D, 2.0)
        el(d, (61 + dx, rcy - 16, 71 + dx, rcy - 11), MOSS, MOSS_D, 1.8)
        el(d, (47 + dx, rcy - 14, 53 + dx, rcy - 11), MOSS_L)
        el(d, (29 + dx, rcy + 5, 41 + dx, rcy + 17), ST_M, OUT, 2.4)
        el(d, (73 + dx, rcy + 5, 85 + dx, rcy + 17), ST_M, OUT, 2.4)
        # gotitas de esfuerzo
        for k, (gx, gy) in enumerate([(24, 30), (92, 34)]):
            if (col + k) % 2 == 0:
                el(d, (gx - 2, gy - 3, gx + 2, gy + 3), (140, 212, 246, 255), (60, 118, 160, 255), 1.4)
    elif row == 2:
        miembro(d, (30 + dx, 64 + dy), (98 + dx, 50 + dy), 8, ST_M)
        miembro(d, (84 + dx, 66 + dy), (104 + dx, 62 + dy), 8, ST_D)
        el(d, (94 + dx, 45 + dy, 108 + dx, 59 + dy), ST_M, OUT, 2.4)
        el(d, (100 + dx, 56 + dy, 112 + dx, 68 + dy), ST_M, OUT, 2.4)
        # líneas de impulso
        for k in range(3):
            yy = 34 + dy + k * 9
            ln(d, [(dx - 2, yy), (dx - 12 - k * 2, yy + 1)], (240, 246, 252, 190), 2)
    elif row == 3:
        # sacude las manos con polvillo
        for k, (px, py) in enumerate([(12, 96), (99, 98)]):
            if (col + k) % 2 == 0:
                el(d, (px - 5, py - 5, px + 5, py + 5), DUST)
                el(d, (px + 3, py - 10, px + 8, py - 5), (220, 214, 204, 170))
    elif row == 4:
        for k in range(3):
            t = ((col / 4.0) + k * 0.33) % 1.0
            lado = -1 if k % 2 == 0 else 1
            vapor(d, 56 + lado * (34 + 10 * t), 26 - t * 16, 7 + t * 4)

    return im.resize((F, F), Image.LANCZOS)


def golem_derrota(im, d, col):
    if col == 3:
        # solo polvo y pedruscos donde estaba
        for ox, oy, r in [(-20, 94, 11), (0, 98, 14), (20, 94, 12), (-8, 104, 10), (12, 104, 9)]:
            el(d, (56 + ox - r - 2, oy - r - 2, 56 + ox + r + 2, oy + r + 2), STEAM_OUT)
        for ox, oy, r in [(-20, 94, 11), (0, 98, 14), (20, 94, 12), (-8, 104, 10), (12, 104, 9)]:
            el(d, (56 + ox - r, oy - r, 56 + ox + r, oy + r), DUST)
        for (rx, ry, rr2) in [(38, 96, 5), (70, 102, 6), (56, 88, 4)]:
            roca(d, rx, ry, rr2 + 2, rr2)
        return im.resize((F, F), Image.LANCZOS)
    dxs = [0, 4, 9][col]
    dys = [0, 4, 11][col]
    dx, dy = dxs, dys
    # pies
    rr(d, (25, 95, 47, 107), 5, ST_D, OUT, 3)
    rr(d, (65, 95, 87, 107), 5, ST_D, OUT, 3)
    # brazos caídos
    miembro(d, (24 + dx, 62 + dy), (10 + dx + col * 2, 92 + dy), 8, ST_D)
    miembro(d, (88 + dx, 62 + dy), (100 + dx - col * 2, 92 + dy), 8, ST_D)
    # torso y cabeza inclinados
    rr(d, (24 + dx, 52 + dy, 88 + dx, 100 + dy), 14, ST_M, OUT, 3.4)
    rr(d, (29 + dx, 55 + dy, 83 + dx, 76 + dy), 10, ST_L)
    rr(d, (30 + dx, 84 + dy, 82 + dx, 97 + dy), 7, ST_D)
    el(d, (15 + dx, 49 + dy, 39 + dx, 64 + dy), MOSS, MOSS_D, 2.4)
    el(d, (73 + dx, 49 + dy, 97 + dx, 64 + dy), MOSS, MOSS_D, 2.4)
    rr(d, (36 + dx, 22 + dy, 76 + dx, 57 + dy), 11, ST_L, OUT, 3.4)
    # ojos en X
    for ex in (48 + dx, 64 + dx):
        ey = 38 + dy
        ln(d, [(ex - 3.6, ey - 3.6), (ex + 3.6, ey + 3.6)], PUPIL, 2.6)
        ln(d, [(ex - 3.6, ey + 3.6), (ex + 3.6, ey - 3.6)], PUPIL, 2.6)
    # boca ondulada
    pts = [(50 + dx + k * 3, 47 + dy + (2 if k % 2 == 0 else -1.5)) for k in range(5)]
    ln(d, pts, OUT, 2.2)
    # polvillo
    for (px, py) in [(22, 98), (88, 100), (30, 88)]:
        if (col + int(px)) % 2 == 0:
            el(d, (px - 4, py - 4, px + 4, py + 4), (220, 214, 204, 170))
    return im.resize((F, F), Image.LANCZOS)


# ---------------- roca gigante (8 frames 64x64) ----------------
def roca_frame(i):
    W = 64
    im = Image.new("RGBA", (W * S, W * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy = 32, 33
    r = 24
    ang = i * math.pi / 4
    # base rocosa irregular (misma silueta en todos los frames)
    el(d, (cx - r, cy - r + 1, cx + r, cy + r + 1), ROCK_D, OUT, 3)
    el(d, (cx - r + 2, cy - r, cx + r - 2, cy + r - 2), ROCK_M, OUT, 3)
    el(d, (cx - r + 5, cy - r + 3, cx + r - 11, cy + r - 14), ROCK_L)
    # motas y grietas que giran con la roca
    for k, (rad, sz, col) in enumerate([(13, 4.2, ROCK_D), (8, 3.0, ROCK_L), (17, 2.6, ST_D)]):
        a = ang + k * 2.1
        px, py = cx + math.cos(a) * rad, cy + math.sin(a) * rad
        el(d, (px - sz, py - sz * 0.8, px + sz, py + sz * 0.8), col)
    a1 = ang + 0.6
    p1 = (cx + math.cos(a1) * 10, cy + math.sin(a1) * 10)
    p2 = (cx + math.cos(a1 + 0.5) * 18, cy + math.sin(a1 + 0.5) * 18)
    ln(d, [p1, p2], ROCK_D, 2.2)
    p3 = (cx + math.cos(a1 - 0.6) * 14, cy + math.sin(a1 - 0.6) * 14)
    ln(d, [p1, p3], ROCK_D, 1.8)
    # brillo fijo arriba
    el(d, (cx - 12, cy - 16, cx - 4, cy - 9), (238, 232, 220, 200))
    return im.resize((W, W), Image.LANCZOS)


# ---------------- pilar (5 frames 32x252) ----------------
def pilar_frame(idx):
    W, H = 32, 252
    im = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if idx < 4:
        # fuste
        rr(d, (5, 14, 27, 246), 3, ST_M, OUT, 2.6)
        rr(d, (8, 18, 16, 242), 2, ST_L)
        rr(d, (20, 18, 25, 242), 2, ST_D)
        # tambores (juntas horizontales)
        for y in range(44, 240, 34):
            ln(d, [(6, y), (26, y)], ST_D, 1.8)
            ln(d, [(8, y + 2), (16, y + 2)], ST_L, 1.4)
        # capitel y basa
        rr(d, (2, 2, 30, 16), 3, ST_L, OUT, 2.6)
        rr(d, (3, 14, 29, 19), 2, ST_D, OUT, 2.2)
        rr(d, (2, 240, 30, 251), 3, ST_D, OUT, 2.6)
        # musgo
        el(d, (6, 18, 15, 30), MOSS, MOSS_D, 1.8)
        el(d, (0, 196, 8, 210), MOSS, MOSS_D, 1.8)
        # grietas crecientes
        if idx >= 1:
            ln(d, [(17, 48), (11, 72), (19, 96)], OUT, 2.2)
            ln(d, [(19, 96), (15, 108)], OUT, 1.6)
        if idx >= 2:
            ln(d, [(9, 126), (22, 152), (13, 182)], OUT, 2.6)
            ln(d, [(22, 152), (25, 160)], OUT, 1.6)
            ln(d, [(16, 60), (23, 84)], OUT, 1.6)
        if idx >= 3:
            ln(d, [(21, 88), (12, 116), (23, 148), (10, 186), (20, 222)], OUT, 2.8)
            ln(d, [(8, 204), (16, 214), (9, 232)], OUT, 2.2)
            for (px, py) in [(14, 84), (19, 170), (12, 214)]:
                el(d, (px - 2, py - 2, px + 2, py + 2), ST_HI)
    else:
        # escombros en la base
        for (x0, y0, x1, y1, col) in [(1, 232, 16, 250, ST_D), (10, 224, 27, 250, ST_M), (4, 210, 15, 236, ST_L),
                                      (16, 238, 31, 251, ST_D), (12, 204, 23, 224, ST_M), (2, 242, 30, 252, ST_DD)]:
            rr(d, (x0, y0, x1, y1), 4, col, OUT, 2.2)
        el(d, (5, 206, 11, 213), ST_HI)
    return im.resize((W, H), Image.LANCZOS)


# ---------------- generación ----------------
sheet = Image.new("RGBA", (F * 4, F * 6), (0, 0, 0, 0))
for r in range(6):
    for c in range(4):
        sheet.paste(golem(r, c), (c * F, r * F))
sheet.save(os.path.join(BASE, "jefe_lanzarrocas.png"))

hoja_roca = Image.new("RGBA", (64 * 8, 64), (0, 0, 0, 0))
for i in range(8):
    hoja_roca.paste(roca_frame(i), (i * 64, 0))
hoja_roca.save(os.path.join(BASE, "roca_gigante.png"))

hoja_pilar = Image.new("RGBA", (32 * 5, 252), (0, 0, 0, 0))
for i in range(5):
    hoja_pilar.paste(pilar_frame(i), (i * 32, 0))
hoja_pilar.save(os.path.join(BASE, "pilar.png"))


# ---------------- lámina de contacto ----------------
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
    esc = 1.25
    fw = int(F * esc)
    W, H = 1130, 1000
    pv = Image.new("RGB", (W, H), (36, 42, 60))
    d = ImageDraw.Draw(pv)
    fT = fuente(30); fL = fuente(16); fS = fuente(13, False)
    t1 = "MADRE LANZARROCAS — HOJA DE ANIMACIONES"
    d.text(((W - d.textlength(t1, font=fT)) / 2, 14), t1, font=fT, fill=(255, 224, 120))
    etiquetas = ["reposo", "apunta", "lanza", "recupera", "enojo", "derrota"]
    x0, y0 = 24, 70
    for r in range(6):
        d.text((x0, y0 + r * (fw + 12) + fw // 2), etiquetas[r], font=fL, fill=(220, 228, 244))
        for c in range(4):
            cell = sheet.crop((c * F, r * F, c * F + F, r * F + F)).resize((fw, fw), Image.LANCZOS)
            px = x0 + 110 + c * (fw + 8)
            py = y0 + r * (fw + 12)
            pv.paste(cell, (px, py), cell)
            d.rectangle([px - 1, py - 1, px + fw, py + fw], outline=(72, 84, 112))
    # columna derecha: moños, roca y pilares
    rx = x0 + 110 + 4 * (fw + 8) + 26
    d.text((rx, 70), "roca gigante (8 frames)", font=fL, fill=(255, 224, 120))
    for i in range(8):
        rc = hoja_roca.crop((i * 64, 0, i * 64 + 64, 64))
        pv.paste(rc, (rx + (i % 4) * 66, 96 + (i // 4) * 70), rc)
        d.rectangle([rx + (i % 4) * 66, 96 + (i // 4) * 70, rx + (i % 4) * 66 + 64, 96 + (i // 4) * 70 + 64], outline=(72, 84, 112))
    d.text((rx, 248), "pilar (0..3 grietas + escombros)", font=fL, fill=(255, 224, 120))
    for i in range(5):
        pl = hoja_pilar.crop((i * 32, 0, i * 32 + 32, 252))
        pl = pl.resize((46, 360), Image.LANCZOS)
        pv.paste(pl, (rx + i * 56, 282), pl)
    d.text((rx, 668), "jefe_lanzarrocas.png 448x672", font=fS, fill=(190, 200, 220))
    d.text((rx, 686), "roca_gigante.png 512x64", font=fS, fill=(190, 200, 220))
    d.text((rx, 704), "pilar.png 160x252", font=fS, fill=(190, 200, 220))
    pv.save(os.path.join(BASE, "_preview_madre.png"))


preview()
print("Madre Lanzarrocas: jefe_lanzarrocas.png 448x672 | roca_gigante.png 512x64 | pilar.png 160x252 | _preview_madre.png")
