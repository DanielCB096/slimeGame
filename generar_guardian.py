"""Arte propio del Jefe 4: El Guardián del Ácido (T4-07) + válvula de piedra.

  - jefe_guardian.png : 4 columnas x 5 filas de 144x144 (ancla pies (72, 138)).
        filas: 0 amenaza (4), 1 sube_acid (2), 2 debilitado_1 (2),
               3 debilitado_2 (2), 4 derrota (5).
  - valvula.png       : 4 cuadros de 48x48 (cerrada, aviso, prensada con vapor, abierta/drenando).
  - _preview_guardian.png
"""
from PIL import Image, ImageDraw, ImageFont
import os, math

BASE = os.path.dirname(os.path.abspath(__file__))
S = 3
F = 144

OUT = (40, 20, 64, 255)
PUR_D = (54, 30, 96, 255)
PUR = (88, 54, 144, 255)
PUR_L = (122, 84, 190, 255)
PUR_LL = (160, 124, 222, 255)
BELLY = (116, 80, 176, 255)
SLIME = (122, 216, 120, 255)
SLIME_D = (64, 152, 86, 255)
SLIME_L = (204, 250, 170, 255)
EYE_W = (252, 248, 236, 255)
PUPIL = (32, 20, 40, 255)
IRIS = (255, 214, 96, 255)
MOUTH = (56, 24, 70, 255)
TONGUE = (232, 112, 150, 255)
BUBBLE = (190, 244, 150, 235)
BUBBLE_OUT = (86, 164, 96, 235)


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


def ln(d, pts, fill, w=2.5):
    wpx = int(round(w * S))
    P = sc(pts)
    d.line(P, fill=fill, width=wpx, joint='curve')
    r = wpx / 2.0
    for x, y in P:
        d.ellipse([x - r, y - r, x + r, y + r], fill=fill)


def burbuja(d, x, y, r):
    el(d, (x - r, y - r, x + r, y + r), BUBBLE, BUBBLE_OUT, 1.6)
    el(d, (x - r * 0.5, y - r * 0.55, x - r * 0.05, y - r * 0.1), (255, 255, 255, 220))


def gota(d, x, y, r, col=SLIME):
    pg(d, [(x, y - r * 1.6), (x + r, y + r * 0.3), (x, y + r * 1.2), (x - r, y + r * 0.3)], col, SLIME_D, 1.4)


def calavera(d, x, y, r):
    """Burbuja verde con calavera flotando alrededor del Guardián."""
    el(d, (x - r - 2, y - r - 2, x + r + 2, y + r + 2), (190, 244, 150, 150))
    el(d, (x - r, y - r, x + r, y + r), SLIME, SLIME_D, 1.8)
    el(d, (x - r * 0.58, y - r * 0.28, x - r * 0.12, y + r * 0.14), OUT)
    el(d, (x + r * 0.12, y - r * 0.28, x + r * 0.58, y + r * 0.14), OUT)
    pg(d, [(x - 1.5, y + r * 0.12), (x + 1.5, y + r * 0.12), (x, y + r * 0.4)], OUT)
    for i in range(3):
        tx = x - r * 0.36 + i * r * 0.3
        ln(d, [(tx, y + r * 0.55), (tx, y + r * 0.8)], OUT, 1.2)
    el(d, (x - r * 0.65, y - r * 0.7, x - r * 0.25, y - r * 0.35), (255, 255, 255, 210))


def brazo(d, sx, sy, hx, hy, lado, garra=1):
    """Brazo de baba morada con garra verde."""
    # hombro -> mano gruesa
    ln(d, [(sx, sy), ((sx + hx) / 2 + lado * 6, (sy + hy) / 2 - 6), (hx, hy)], OUT, 17)
    ln(d, [(sx, sy), ((sx + hx) / 2 + lado * 6, (sy + hy) / 2 - 6), (hx, hy)], PUR, 12)
    ln(d, [(sx - lado * 2, sy + 2), ((sx + hx) / 2 + lado * 4, (sy + hy) / 2 - 6)], PUR_LL, 4)
    # garra verde
    for i in (-1, 0, 1):
        gx = hx + lado * 8 + i * 2
        gy = hy - 6 + i * 7
        pg(d, [(hx, hy + i * 5 - 2), (gx + lado * 6, gy - 3), (hx + lado * 2, hy + i * 5 + 4)], SLIME, SLIME_D, 1.6)
    el(d, (hx - 8, hy - 8, hx + 8, hy + 8), PUR_L, OUT, 2.0)


def guardian(row, col):
    im = Image.new("RGBA", (F * S, F * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx = 72
    # valores por fila
    if row == 0:  # amenaza
        base = 132; rx, ry = 44, 40; cy = base - ry + 4
        sway = math.sin(col / 4.0 * math.tau) * 2.5
        ojo = 'furioso'; boca = 'dientes'; brazos = 'arriba'
        debil = 0; puddle = 0
    elif row == 1:  # sube_acid (risa)
        base = 132; rx, ry = 45, 42; cy = base - ry + (1 if col else 0) - 2
        sway = 2 if col else -2
        ojo = 'brillante'; boca = 'risa'; brazos = 'agita'
        debil = 0; puddle = 0
    elif row == 2:  # debilitado_1
        base = 132; rx, ry = 37, 33; cy = base - ry + 4
        sway = math.sin(col * math.pi) * 1.6
        ojo = 'triste'; boca = 'floja'; brazos = 'caidos'
        debil = 1; puddle = 1
    elif row == 3:  # debilitado_2 (derritiéndose)
        base = 132; rx, ry = 38, 27; cy = base - ry + 4
        sway = math.sin(col * math.pi) * 2.0
        ojo = 'guino'; boca = 'baba'; brazos = 'flojos'
        debil = 2; puddle = 2
    else:  # derrota (col 0..4)
        k = col / 4.0
        base = 136
        rx = 42 + 20 * k
        ry = 34 * (1 - 0.82 * k)
        cy = base - ry
        sway = 0
        ojo = 'charco' if col >= 3 else 'cerrado'; boca = 'charco' if col >= 3 else 'floja'
        brazos = 'none' if col >= 2 else 'flojos'
        debil = 3; puddle = 3

    # burbujas y calaveras verdes alrededor (las de la amenaza y la risa)
    if row in (0, 1) and debil == 0:
        bob = math.sin(col * 1.3) * 3
        burbuja(d, 22 + col * 2, 52 + bob, 6)
        burbuja(d, 118 - col, 42 - bob, 5)
        burbuja(d, 126, 86 + bob, 4)
        if row == 0:
            calavera(d, 25 + col * 1.5, 28 + bob, 9)
            calavera(d, 120 - col, 25 - bob, 8)
        else:
            calavera(d, 24, 31 - col * 2, 8)
            calavera(d, 120, 28 + (col % 2) * 4, 9)

    # charco/base de baba
    el(d, (cx - rx - 8 - puddle * 6, base - 9, cx + rx + 8 + puddle * 6, base + 6), SLIME_D)
    el(d, (cx - rx - 4 - puddle * 5, base - 8, cx + rx + 4 + puddle * 5, base + 2), SLIME)

    # brazos (detrás del cuerpo)
    if brazos != 'none':
        if brazos == 'arriba':
            hy = cy - ry - 8 + sway
            brazo(d, cx - rx + 6, cy - 6, cx - rx - 14, hy, -1)
            brazo(d, cx + rx - 6, cy - 6, cx + rx + 14, hy + 4, 1)
        elif brazos == 'agita':
            hy = cy - ry - 16 + (6 if col else -2)
            brazo(d, cx - rx + 6, cy - 8, cx - rx - 12, hy, -1)
            brazo(d, cx + rx - 6, cy - 8, cx + rx + 12, cy - ry - 4 - sway, 1)
        elif brazos == 'caidos':
            brazo(d, cx - rx + 5, cy, cx - rx - 8, cy + ry - 2, -1)
            brazo(d, cx + rx - 5, cy, cx + rx + 8, cy + ry - 2, 1)
        else:
            brazo(d, cx - rx + 4, cy + 4, cx - rx - 6, base - 12, -1)
            brazo(d, cx + rx - 4, cy + 4, cx + rx + 6, base - 12, 1)

    # cuerpo principal (blob morado) con textura de baba
    el(d, (cx - rx, cy - ry, cx + rx, cy + ry), PUR, OUT, 3.4)
    # sombra inferior y brillo
    d.chord([(cx - rx + 2) * S, (cy - ry + 2) * S, (cx + rx - 2) * S, (cy + ry - 2) * S], 18 * S, 162 * S, fill=PUR_D)
    el(d, (cx - rx * 0.62, cy - ry * 0.08, cx + rx * 0.62, cy + ry * 0.82), BELLY)
    el(d, (cx - rx * 0.62, cy - ry * 0.78, cx - rx * 0.14, cy - ry * 0.34), PUR_LL)
    d.ellipse([(cx - rx) * S, (cy - ry) * S, (cx + rx) * S, (cy + ry) * S], outline=OUT, width=int(3.4 * S))
    # goterones de baba verde escurriendo por el cuerpo
    for i, (ox, oy) in enumerate([(-rx * 0.62, -ry * 0.2), (rx * 0.5, -ry * 0.45), (rx * 0.3, ry * 0.1)]):
        if debil == 3 and col >= 3:
            continue
        x0 = cx + ox
        y0 = cy + oy
        ln(d, [(x0, y0), (x0 + 1.5 * (i - 1), y0 + 14 + debil * 6)], SLIME_D, 7)
        ln(d, [(x0, y0), (x0 + 1.5 * (i - 1), y0 + 13 + debil * 6)], SLIME, 4)

    # ojos
    oy = cy - ry * 0.24
    sep = rx * 0.38
    if ojo == 'furioso':
        for s in (-1, 1):
            ex = cx + s * sep
            er = rx * 0.26
            el(d, (ex - er, oy - er, ex + er, oy + er), EYE_W, OUT, 2.2)
            el(d, (ex - er * 0.55 + s * 1.5, oy - er * 0.5, ex + er * 0.55 + s * 1.5, oy + er * 0.6), IRIS, OUT, 1.4)
            el(d, (ex - er * 0.24 + s * 1.5, oy - er * 0.2, ex + er * 0.24 + s * 1.5, oy + er * 0.36), PUPIL)
            el(d, (ex - er * 0.42 + s * 1.5, oy - er * 0.42, ex - er * 0.12 + s * 1.5, oy - er * 0.1), (255, 255, 255, 255))
            # ceja furiosa
            ln(d, [(ex - s * er * 1.1, oy - er * 1.35), (ex + s * er * 1.0, oy - er * 0.85)], OUT, 5)
    elif ojo == 'brillante':
        for s in (-1, 1):
            ex = cx + s * sep
            er = rx * 0.25
            el(d, (ex - er, oy - er, ex + er, oy + er), IRIS, OUT, 2.2)
            el(d, (ex - er * 0.35, oy - er * 0.4, ex + er * 0.35, oy + er * 0.4), PUPIL)
            el(d, (ex - er * 0.5, oy - er * 0.6, ex - er * 0.15, oy - er * 0.2), (255, 255, 255, 255))
            ln(d, [(ex - s * er, oy - er * 1.3), (ex + s * er, oy - er * 1.15)], OUT, 4)
    elif ojo == 'triste':
        for s in (-1, 1):
            ex = cx + s * sep
            er = rx * 0.25
            el(d, (ex - er, oy - er, ex + er, oy + er), EYE_W, OUT, 2.0)
            el(d, (ex - er * 0.45, oy - er * 0.1, ex + er * 0.45, oy + er * 0.75), PUPIL)
            el(d, (ex - er * 0.4, oy + er * 0.0, ex - er * 0.1, oy + er * 0.3), (255, 255, 255, 255))
            # ceja caída
            ln(d, [(ex - s * er * 1.1, oy - er * 1.1), (ex + s * er * 0.9, oy - er * 1.5)], OUT, 4)
        # gotas de sudor verde
        gota(d, cx - rx * 0.86, cy - ry * 0.55, 4 + col)
        gota(d, cx + rx * 0.9, cy - ry * 0.3 + col * 2, 3.4)
    elif ojo == 'guino':
        ex1 = cx - sep
        el(d, (ex1 - rx * 0.24, oy - rx * 0.24, ex1 + rx * 0.24, oy + rx * 0.24), EYE_W, OUT, 2.0)
        el(d, (ex1 - rx * 0.4, oy - rx * 0.1, ex1 + rx * 0.4, oy + rx * 0.5), PUPIL)
        ex2 = cx + sep
        ln(d, [(ex2 - rx * 0.26, oy), (ex2 + rx * 0.24, oy + 1)], OUT, 4)
        ln(d, [(ex2 - rx * 0.22, oy - 4), (ex2 + rx * 0.2, oy - 4)], OUT, 2)
    elif ojo == 'cerrado':
        for s in (-1, 1):
            ex = cx + s * sep
            ln(d, [(ex - rx * 0.26, oy), (ex + rx * 0.26, oy), ], OUT, 3.6)
    elif ojo == 'charco':
        for s in (-1, 1):
            ex = cx + s * 9
            el(d, (ex - 4, base - 24, ex + 4, base - 16), EYE_W, OUT, 1.6)
            el(d, (ex - 2, base - 22, ex + 2, base - 18), PUPIL)

    # boca
    my = cy + ry * 0.2
    if boca == 'dientes':
        pg(d, [(cx - rx * 0.42, my - 4), (cx + rx * 0.42, my - 4), (cx + rx * 0.3, my + 14), (cx - rx * 0.3, my + 14)], MOUTH, OUT, 2.2)
        for i in range(4):
            tx = cx - rx * 0.34 + i * rx * 0.22
            pg(d, [(tx, my - 4), (tx + rx * 0.09, my + 3), (tx + rx * 0.18, my - 4)], (250, 246, 232, 255), OUT, 1.2)
        # baba verde cayendo
        gota(d, cx - rx * 0.1, my + 14, 3.6)
    elif boca == 'risa':
        el(d, (cx - rx * 0.4, my - 6, cx + rx * 0.4, my + 22), MOUTH, OUT, 2.2)
        el(d, (cx - rx * 0.2, my + 8, cx + rx * 0.22, my + 21), TONGUE)
        for i in range(3):
            tx = cx - rx * 0.3 + i * rx * 0.24
            pg(d, [(tx, my - 6), (tx + rx * 0.08, my + 1), (tx + rx * 0.16, my - 6)], (250, 246, 232, 255), OUT, 1.1)
    elif boca == 'floja':
        ln(d, [(cx - rx * 0.24, my), (cx - rx * 0.1, my + 5), (cx + rx * 0.12, my + 5), (cx + rx * 0.24, my - 1)], OUT, 2.6)
    elif boca == 'baba':
        ln(d, [(cx - rx * 0.24, my), (cx + rx * 0.2, my + 2)], OUT, 2.6)
        for i, ox in enumerate([-rx * 0.16, rx * 0.04, rx * 0.2]):
            y0 = my + 3
            ln(d, [(cx + ox, y0), (cx + ox + (1 if i % 2 else -1), y0 + 20 + i * 4)], SLIME_D, 6)
            ln(d, [(cx + ox, y0), (cx + ox + (1 if i % 2 else -1), y0 + 19 + i * 4)], SLIME, 3.4)
    else:  # charco
        if col >= 3:
            # última burbuja sobre el charco
            burbuja(d, cx + 6, base - ry - 12 - (col - 3) * 4, 5 + (col - 3))

    # en la derrota, el cuerpo se derrite sobre el charco
    if debil == 3:
        el(d, (cx - rx - 6, base - ry * 0.7 - 4, cx + rx + 6, base + 4), SLIME, SLIME_D, 2.4)
        el(d, (cx - rx * 0.5, base - ry * 0.5, cx + rx * 0.1, base - ry * 0.1), SLIME_L)
        if col <= 1:
            # se le escapan los ojitos cerrados
            for s in (-1, 1):
                ln(d, [(cx + s * 10 - 5, base - ry * 0.45), (cx + s * 10 + 5, base - ry * 0.45)], OUT, 3)
        elif col == 2:
            for s in (-1, 1):
                el(d, (cx + s * 9 - 3, base - ry * 0.5 - 3, cx + s * 9 + 3, base - ry * 0.5 + 3), EYE_W, OUT, 1.4)
                el(d, (cx + s * 9 - 1.4, base - ry * 0.5 - 1.4, cx + s * 9 + 1.4, base - ry * 0.5 + 1.4), PUPIL)
        elif col >= 3:
            for s in (-1, 1):
                el(d, (cx + s * 9 - 4, base - 18, cx + s * 9 + 4, base - 10), EYE_W, OUT, 1.6)
                el(d, (cx + s * 9 - 2, base - 16, cx + s * 9 + 2, base - 12), PUPIL)
    return im.resize((F, F), Image.LANCZOS)


# ---------------- generar hoja ----------------
sheet = Image.new("RGBA", (F * 4, F * 5), (0, 0, 0, 0))
FRAMES = [4, 2, 2, 2, 5]
for r in range(5):
    for c in range(FRAMES[r]):
        sheet.paste(guardian(r, c), (c * F, r * F))
sheet.save(os.path.join(BASE, "jefe_guardian.png"))


def valvula_frame(idx):
    W = H = 48
    im = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    stone_l = (176, 166, 200, 255); stone_m = (126, 116, 156, 255); stone_d = (78, 70, 106, 255)
    yv = 18 if idx != 2 else 26  # prensada baja
    # base de piedra
    d.rounded_rectangle([3 * S, 36 * S, 45 * S, 46 * S], radius=3 * S, fill=stone_d, outline=(36, 30, 56, 255), width=int(2.2 * S))
    d.rounded_rectangle([6 * S, 35 * S, 42 * S, 39 * S], radius=2 * S, fill=stone_m)
    # cuerpo
    h = 16 if idx != 2 else 9
    d.rounded_rectangle([10 * S, yv * S, 38 * S, (yv + h) * S], radius=4 * S, fill=stone_m, outline=(36, 30, 56, 255), width=int(2.4 * S))
    d.rectangle([13 * S, yv * S, 35 * S, (yv + 4) * S], fill=stone_l)
    d.rectangle([13 * S, (yv + h - 3) * S, 35 * S, (yv + h) * S], fill=stone_d)
    # volante / rueda arriba
    cy = yv - 2 if idx != 2 else yv - 4
    r = 9 if idx != 2 else 8
    d.ellipse([(24 - r) * S, (cy - r) * S, (24 + r) * S, (cy + r) * S], outline=(210, 196, 236, 255), width=int(3.4 * S))
    d.ellipse([(24 - r) * S, (cy - r) * S, (24 + r) * S, (cy + r) * S], outline=(60, 50, 86, 255), width=int(1.2 * S))
    for k in range(3):
        a = k * math.pi / 3 + 0.3
        ln(d, [(24 - math.cos(a) * (r - 1), cy - math.sin(a) * (r - 1)), (24 + math.cos(a) * (r - 1), cy + math.sin(a) * (r - 1))], (160, 146, 196, 255), 2.2)
    el(d, (24 - 3, cy - 3, 24 + 3, cy + 3), (255, 224, 138, 255) if idx != 2 else (120, 140, 110, 255), (40, 30, 60, 255), 1.2)
    if idx == 1:
        # aviso: destello
        for (sx, sy, sr) in [(24, 4, 2.6), (38, 8, 1.8), (10, 8, 1.8)]:
            el(d, (sx - sr, sy - sr, sx + sr, sy + sr), (255, 240, 170, 255))
        ln(d, [(24, 0), (24, 6)], (255, 232, 150, 255), 2.0)
    elif idx == 2:
        # vapor verde al prensar
        for j, (px, py, pr) in enumerate([(14, 22, 5), (24, 17, 6), (35, 21, 5), (20, 11, 4)]):
            el(d, (px - pr, py - pr, px + pr, py + pr), (186, 242, 176, 235), (88, 160, 104, 235), 1.4)
    elif idx == 3:
        # abierta / drenando: chorro morado
        pg(d, [(16, yv + h), (32, yv + h), (38, 46), (10, 46)], (170, 110, 236, 236), (70, 36, 120, 236), 1.6)
        el(d, (21, 38, 27, 44), (226, 194, 255, 240))
    return im.resize((W, H), Image.LANCZOS)


hoja_v = Image.new("RGBA", (48 * 4, 48), (0, 0, 0, 0))
for i in range(4):
    hoja_v.paste(valvula_frame(i), (i * 48, 0))
hoja_v.save(os.path.join(BASE, "valvula.png"))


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
    esc = 1.0
    fw = int(F * esc)
    W, H = 1400, 860
    pv = Image.new("RGB", (W, H), (34, 38, 58))
    d = ImageDraw.Draw(pv)
    fT = fuente(28); fL = fuente(15)
    t1 = "GUARDIÁN DEL ÁCIDO - HOJA DE ANIMACIONES"
    d.text(((W - d.textlength(t1, font=fT)) / 2, 12), t1, font=fT, fill=(255, 224, 120))
    et = ["amenaza", "sube_acid", "debilitado_1", "debilitado_2", "derrota"]
    x0, y0 = 20, 60
    for r in range(5):
        d.text((x0, y0 + r * (fw + 10) + fw // 2), et[r], font=fL, fill=(220, 228, 244))
        for c in range(FRAMES[r]):
            cell = sheet.crop((c * F, r * F, c * F + F, r * F + F)).resize((fw, fw), Image.LANCZOS)
            px = x0 + 104 + c * (fw + 6)
            py = y0 + r * (fw + 10)
            d.rectangle([px, py, px + fw, py + fw], fill=(44, 48, 74), outline=(74, 82, 112))
            pv.paste(cell, (px, py), cell)
    rx = x0 + 104 + 4 * (fw + 6) + 26
    if rx + 420 < W:
        d.text((rx, 70), "valvula.png (4 frames de 48x48)", font=fL, fill=(255, 224, 120))
        for i in range(4):
            vc = hoja_v.crop((i * 48, 0, i * 48 + 48, 48)).resize((96, 96), Image.LANCZOS)
            pv.paste(vc, (rx + i * 104, 100), vc)
            d.rectangle([rx + i * 104, 100, rx + i * 104 + 96, 196], outline=(74, 82, 112))
        d.text((rx, 220), "jefe_guardian.png 576x720 (4x5 de 144x144)", font=fL, fill=(190, 200, 220))
        d.text((rx, 242), "ancla pies (72, 138)", font=fL, fill=(190, 200, 220))
    pv.save(os.path.join(BASE, "_preview_guardian.png"))


preview()
print("Guardián: jefe_guardian.png 576x720 | valvula.png 192x48 | _preview_guardian.png")
