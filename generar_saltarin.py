"""Arte propio del Jefe 3: El Saltarín Mayor (T3-06) + techo con pinchos.

Diseño propio en estilo cartoon con contorno oscuro (como el Rey Lancero y la Madre):
  - jefe_saltarin.png : 6 columnas x 7 filas de cuadros de 96x96.
        filas: 0 sigue (4), 1 salta (2), 2 cae (2), 3 aterriza (3),
               4 pinchado (4), 5 aturdido (2), 6 derrota (6).
        ancla en los pies: (48, 90).
  - techo_pinchos.png : 2 cuadros de 48x48 (viga de piedra con pinchos metálicos
        colgando; el cuadro 1 tiene un brillo que recorre las puntas).
  - _preview_saltarin.png : lámina de contacto.
"""
from PIL import Image, ImageDraw, ImageFont
import os, math

BASE = os.path.dirname(os.path.abspath(__file__))
S = 3   # supermuestreo
F = 96

OUT = (66, 30, 16, 255)
OR_L = (255, 178, 72, 255)
OR_M = (244, 132, 40, 255)
OR_D = (206, 96, 26, 255)
OR_DD = (156, 66, 20, 255)
BELLY = (255, 212, 132, 255)
BELLY_D = (236, 172, 92, 255)
EYE_W = (252, 248, 236, 255)
PUPIL = (44, 26, 22, 255)
MOUTH = (120, 34, 30, 255)
TONGUE = (238, 96, 112, 255)
STEEL_L = (238, 242, 250, 255)
STEEL_M = (176, 186, 204, 255)
STEEL_D = (108, 118, 142, 255)
SWEAT = (150, 214, 244, 255)
DUST = (214, 190, 168, 210)
STAR = (255, 222, 86, 255)
STAR_OUT = (132, 78, 22, 255)
PINCHO = (196, 204, 222, 255)
PINCHO_D = (110, 120, 146, 255)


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


def resorte(d, a, b, vueltas=3, amp=3.2, w=2.2):
    """Resorte metálico en zigzag de a a b con contorno oscuro."""
    ax, ay = a
    bx, by = b
    dx, dy = bx - ax, by - ay
    L = math.hypot(dx, dy) or 1
    nx, ny = -dy / L, dx / L
    pts = [(ax, ay)]
    n = vueltas * 2
    for i in range(1, n):
        t = i / n
        s = 1 if i % 2 else -1
        pts.append((ax + dx * t + nx * amp * s, ay + dy * t + ny * amp * s))
    pts.append((bx, by))
    ln(d, pts, OUT, w + 1.8)
    ln(d, pts, STEEL_M, w)
    ln(d, pts[:-1], STEEL_L, w * 0.42)


def resorte_recto(d, a, b, w=2.4):
    ln(d, [a, b], OUT, w + 1.8)
    ln(d, [a, b], STEEL_D, w)
    ln(d, [(a[0] - 0.6, a[1]), (b[0] - 0.6, b[1])], STEEL_L, w * 0.4)


def estrella(d, x, y, r, giro=0.0):
    pts = []
    for k in range(10):
        ang = giro + k * math.pi / 5 - math.pi / 2
        rad = r if k % 2 == 0 else r * 0.45
        pts.append((x + math.cos(ang) * rad, y + math.sin(ang) * rad))
    pg(d, pts, STAR, STAR_OUT, 1.4)


def spriral_eye(d, cx, cy, r):
    el(d, (cx - r, cy - r, cx + r, cy + r), EYE_W, OUT, 1.8)
    pts = []
    for i in range(26):
        t = i / 25
        ang = t * math.pi * 3.2
        rad = r * 0.78 * t
        pts.append((cx + math.cos(ang) * rad, cy + math.sin(ang) * rad))
    ln(d, pts, PUPIL, 1.6)


def cara(d, tipo, cx, cy, rx, ry, col=0):
    """Ojos y boca del slime según expresión."""
    oy = cy - ry * 0.02
    sep = rx * 0.34
    ey = ry * 0.30
    er = rx * 0.24
    if tipo in ('sigue', 'salta', 'cae', 'aterriza'):
        ilusion = tipo == 'salta'
        r = er * (1.12 if ilusion else 1.0)
        for s in (-1, 1):
            ex = cx + s * sep
            el(d, (ex - r, oy - ey - r, ex + r, oy - ey + r), EYE_W, OUT, 2.0)
            pr = r * (0.42 if not ilusion else 0.5)
            px = ex + s * r * 0.08
            py = oy - ey - (r * 0.12 if tipo != 'cae' else -r * 0.1)
            el(d, (px - pr, py - pr, px + pr, py + pr), PUPIL)
            el(d, (px - pr * 0.55, py - pr * 0.6, px - pr * 0.05, py - pr * 0.1), (255, 255, 255, 255))
        if tipo == 'salta':
            el(d, (cx - rx * 0.16, oy + ry * 0.18, cx + rx * 0.16, oy + ry * 0.56), MOUTH, OUT, 2.0)
            el(d, (cx - rx * 0.08, oy + ry * 0.40, cx + rx * 0.08, oy + ry * 0.54), TONGUE)
        elif tipo == 'cae':
            # mejillas hinchadas
            for s in (-1, 1):
                el(d, (cx + s * rx * 0.66 - 5, oy + ry * 0.02, cx + s * rx * 0.66 + 5, oy + ry * 0.02 + 9), BELLY, OR_D, 1.4)
            el(d, (cx - rx * 0.1, oy + ry * 0.2, cx + rx * 0.1, oy + ry * 0.34), MOUTH, OUT, 1.8)
        elif tipo == 'aterriza':
            for s in (-1, 1):
                ex = cx + s * sep
                ln(d, [(ex - r * 0.7, oy - ey - r * 0.5), (ex + r * 0.7, oy - ey + r * 0.5)], OUT, 2.0)
                ln(d, [(ex + r * 0.7, oy - ey - r * 0.5), (ex - r * 0.7, oy - ey + r * 0.5)], OUT, 2.0)
            ln(d, [(cx - rx * 0.16, oy + ry * 0.24), (cx + rx * 0.16, oy + ry * 0.24)], OUT, 2.0)
        else:
            # sonrisa
            pts = [(cx + rx * 0.28 * math.cos(a), oy + ry * 0.14 + rx * 0.24 * math.sin(a))
                   for a in [math.pi * (0.15 + 0.7 * i / 8) for i in range(9)]]
            ln(d, pts, OUT, 2.2)
    elif tipo == 'pinchado':
        for s in (-1, 1):
            ex = cx + s * sep
            cxx, cyy = ex, oy - ey
            ln(d, [(cxx - er * 0.6, cyy - er * 0.6), (cxx + er * 0.6, cyy + er * 0.6)], OUT, 2.4)
            ln(d, [(cxx + er * 0.6, cyy - er * 0.6), (cxx - er * 0.6, cyy + er * 0.6)], OUT, 2.4)
        # lengua fuera
        el(d, (cx - rx * 0.12, oy + ry * 0.1, cx + rx * 0.12, oy + ry * 0.36), MOUTH, OUT, 1.8)
        el(d, (cx - rx * 0.08, oy + ry * 0.24, cx + rx * 0.08, oy + ry * 0.48 + col * 0.6), TONGUE, OUT, 1.6)
    elif tipo == 'aturdido':
        for s in (-1, 1):
            spriral_eye(d, cx + s * sep, oy - ey, er * 1.05)
        el(d, (cx - rx * 0.12, oy + ry * 0.2, cx + rx * 0.12, oy + ry * 0.38 + (col % 2) * 1.5), MOUTH, OUT, 1.8)


def limon(d, x, y, r, gir=0.0):
    """Estrella fugaz/confeti de la derrota."""
    estrella(d, x, y, r, gir)


def slime(d, cx, cy, rx, ry, springs=None, spring_extra=0, corona=None, boca=True):
    """Cuerpo de slime naranja con brillo y contorno. springs: lista de puntos de anclaje libres."""
    el(d, (cx - rx, cy - ry, cx + rx, cy + ry), OR_M, OUT, 3.0)
    # sombra inferior
    d.chord([(cx - rx + 1) * S, (cy - ry + 1) * S, (cx + rx - 1) * S, (cy + ry - 1) * S],
            20 * S, 160 * S, fill=OR_D)
    # barriga clara
    el(d, (cx - rx * 0.62, cy + ry * 0.02, cx + rx * 0.62, cy + ry * 0.88), BELLY)
    el(d, (cx - rx * 0.42, cy + ry * 0.2, cx + rx * 0.2, cy + ry * 0.72), (255, 232, 176, 255))
    # brillo superior
    el(d, (cx - rx * 0.62, cy - ry * 0.78, cx - rx * 0.12, cy - ry * 0.42), OR_L)
    el(d, (cx - rx * 0.52, cy - ry * 0.7, cx - rx * 0.3, cy - ry * 0.56), (255, 230, 176, 255))
    # contorno de nuevo para limpiar el chord
    d.ellipse([(cx - rx) * S, (cy - ry) * S, (cx + rx) * S, (cy + ry) * S], outline=OUT, width=int(3.0 * S))


def springs_normal(d, cx, cy, rx, ry, fase, ext=1.0):
    """6 resortes: 2 brazos, 2 laterales y 2 pies. fase controla el rebote."""
    b = math.sin(fase * math.tau) * 2.0
    # pies
    for s in (-1, 1):
        fx = cx + s * rx * 0.46
        resorte(d, (fx, cy + ry - 3), (fx, 90 - max(0.0, 2.2 - ext * 1.2) + s * 0.0), 2, 2.8, 2.2)
    # laterales
    for s in (-1, 1):
        resorte(d, (cx + s * rx * 0.94, cy - ry * 0.1), (cx + s * (rx + 11 + b * ext), cy - ry * 0.36), 3, 2.4, 2.0)
    # brazos
    for s in (-1, 1):
        resorte(d, (cx + s * rx * 0.72, cy - ry * 0.34), (cx + s * (rx + 12 + b * ext * 0.6), cy - ry * 0.84 - b * 0.7), 3, 2.4, 2.0)


def sigue(col):
    im = Image.new("RGBA", (F * S, F * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    fase = col / 4.0
    b = math.sin(fase * math.tau)
    cx, cy, rx, ry = 48, 58 - b * 1.5, 25, 23
    springs_normal(d, cx, cy, rx, ry, fase)
    slime(d, cx, cy, rx, ry)
    cara(d, 'sigue', cx, cy, rx, ry)
    return im.resize((F, F), Image.LANCZOS)


def salta(col):
    im = Image.new("RGBA", (F * S, F * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy, rx, ry = 48, 50 + col * 1.2, 23, 28
    # resortes extendidos al máximo
    for s in (-1, 1):
        resorte(d, (cx + s * rx * 0.72, cy + ry * 0.5), (cx + s * (rx + 13), 90), 4, 2.0, 2.0)
    for s in (-1, 1):
        resorte(d, (cx + s * rx * 0.92, cy - ry * 0.1), (cx + s * (rx + 14), cy + ry * 0.4 + col * 2), 3, 2.2, 2.0)
    for s in (-1, 1):
        resorte(d, (cx + s * rx * 0.66, cy - ry * 0.42), (cx + s * (rx + 12), cy - ry * 1.05), 3, 2.2, 2.0)
    slime(d, cx, cy, rx, ry)
    cara(d, 'salta', cx, cy, rx, ry)
    # gotitas de sudor
    for i, (sx, sy) in enumerate([(16 + col * 2, 28 + col), (79 - col, 24 + col * 2), (12, 44 - col)]):
        el(d, (sx - 2.4, sy - 3.6, sx + 2.4, sy + 3.6), SWEAT, (60, 120, 170, 255), 1.2)
    return im.resize((F, F), Image.LANCZOS)


def cae(col):
    im = Image.new("RGBA", (F * S, F * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy, rx, ry = 48, 60, 29, 20
    # resortes colgando hacia abajo
    for s in (-1, 1):
        resorte(d, (cx + s * rx * 0.5, cy + ry - 3), (cx + s * rx * 0.62 + col * 1.5, 91), 2, 2.4, 2.0)
    for s in (-1, 1):
        resorte(d, (cx + s * rx * 0.95, cy), (cx + s * (rx + 10), cy + 12 + col * 2), 2, 2.2, 2.0)
    for s in (-1, 1):
        resorte(d, (cx + s * rx * 0.74, cy - ry * 0.5), (cx + s * (rx + 12), cy - ry * 0.2), 2, 2.2, 2.0)
    slime(d, cx, cy, rx, ry)
    cara(d, 'cae', cx, cy, rx, ry)
    # líneas de velocidad arriba
    for i, (lx, ly) in enumerate([(24, 12), (40, 7 + col * 2), (56, 11), (72, 8 - col * 2)]):
        ln(d, [(lx, ly), (lx, ly + 10)], (240, 244, 252, 220), 2.0)
    return im.resize((F, F), Image.LANCZOS)


def aterriza(col):
    im = Image.new("RGBA", (F * S, F * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # panqueque: más ancho y bajo según avanza
    k = col / 2.0
    rx, ry, cy = 32 + col * 1.5, 14 - col * 1.4, 90 - (14 - col * 1.4)
    # resortes comprimidos hacia los lados
    for s in (-1, 1):
        resorte(d, (cx := 48 + s * rx * 0.6, cy + 2), (48 + s * (rx + 9 + col), 88), 2, 2.4, 2.2)
    for s in (-1, 1):
        resorte(d, (48 + s * rx * 0.96, cy - 2), (48 + s * (rx + 12), cy - 1), 2, 2.0, 2.0)
    slime(d, 48, cy, rx, ry)
    cara(d, 'aterriza', 48, cy, rx, ry)
    # polvo en la base
    for i, s in enumerate((-1, 1)):
        for j in range(2):
            px = 48 + s * (rx + 8 + j * 9 + col * 3)
            py = 88 - j * 3
            el(d, (px - 4.5, py - 3.2, px + 4.5, py + 3.2), DUST)
    return im.resize((F, F), Image.LANCZOS)


def pinchado(col):
    im = Image.new("RGBA", (F * S, F * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # colgado del techo (los pinchos entran por arriba); col 0..3: se retuerce y se suelta
    cx, cy, rx, ry = 48, 8 + 33 + (col % 2) * 1.2, 24, 22 + (col // 2) * 1.5
    # pinchos clavados en la cabeza
    for i, px in enumerate((32, 44, 56, 66)):
        pg(d, [(px - 4, 2), (px, 16 + (i % 2) * 4), (px + 4, 2)], PINCHO, PINCHO_D, 1.4)
    # resortes enredados (chafados hacia arriba/abajo)
    for s in (-1, 1):
        resorte(d, (cx + s * rx * 0.52, cy + ry - 3), (cx + s * (rx + 8), cy + ry + 9 + col * 2), 2, 2.6, 2.0)
    for s in (-1, 1):
        resorte(d, (cx + s * rx * 0.95, cy), (cx + s * (rx + 11), cy + 5 - col * 2), 2, 2.4, 2.0)
    for s in (-1, 1):
        resorte(d, (cx + s * rx * 0.68, cy - ry * 0.5), (cx + s * (rx + 9), cy - ry * 0.9 + col * 2), 2, 2.2, 2.0)
    slime(d, cx, cy, rx, ry)
    cara(d, 'pinchado', cx, cy, rx, ry, col)
    # estrellas girando alrededor
    for i in range(3):
        ang = col * 0.9 + i * math.tau / 3
        sx = cx + math.cos(ang) * 35
        sy = cy + 4 + math.sin(ang) * 9
        estrella(d, sx, sy, 4.6 - i * 0.5, col * 0.4 + i)
    return im.resize((F, F), Image.LANCZOS)


def aturdido(col):
    im = Image.new("RGBA", (F * S, F * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy, rx, ry = 48 - (col * 2 - 1) * 1.5, 64, 27, 24
    # resortes flojos y caídos
    for s in (-1, 1):
        resorte(d, (cx + s * rx * 0.5, cy + ry - 3), (cx + s * (rx + 8), 90), 1, 2.2, 2.0)
    for s in (-1, 1):
        resorte(d, (cx + s * rx * 0.95, cy + 2), (cx + s * (rx + 11), 86 - col * 2), 2, 2.0, 2.0)
    for s in (-1, 1):
        resorte(d, (cx + s * rx * 0.7, cy - ry * 0.45), (cx + s * (rx + 10), cy + ry * 0.8), 2, 2.2, 2.0)
    slime(d, cx, cy, rx, ry)
    cara(d, 'aturdido', cx, cy, rx, ry, col)
    # estrellas del mareo
    for i in range(2):
        ang = col * 1.2 + i * math.pi
        estrella(d, cx + math.cos(ang) * 24, cy - ry - 10 + math.sin(ang) * 4, 4.0, col + i)
    return im.resize((F, F), Image.LANCZOS)


def derrota(col):
    im = Image.new("RGBA", (F * S, F * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    k = col / 5.0
    # el slime se desinfla arrugándose hasta un charquito
    rx = 25 * (1 - 0.5 * k)
    ry = 23 * (1 - 0.74 * k)
    cy = 90 - ry
    cx = 48
    # resortes salen disparados en arco
    for i, s in enumerate((-1, 1, -1, 1, -1, 1)):
        ang = -0.9 + (i % 3) * 0.55 + (0.15 if s > 0 else 0.0)
        dist = 18 + col * 8 + (i % 3) * 4
        bx = cx + s * (rx + dist * 0.55 * math.cos(ang) + 6)
        by = max(6, cy - 6 + dist * 0.42 * math.sin(-0.4 - ang) - col * 1.2 + (i % 2) * 6)
        resorte(d, (cx + s * (rx * 0.8), cy - ry * 0.2), (bx, by), 1, 2.0 + col * 0.3, 2.0)
        if col >= 2:
            el(d, (bx - 2, by - 2, bx + 2, by + 2), STEEL_L, STEEL_D, 1.0)
    slime(d, cx, cy, rx, ry)
    # ojos en X y boca chueca
    for s in (-1, 1):
        ex = cx + s * rx * 0.34
        ey = cy - ry * 0.05
        er = max(2.0, rx * 0.22)
        ln(d, [(ex - er * 0.7, ey - er * 0.7), (ex + er * 0.7, ey + er * 0.7)], OUT, 2.2)
        ln(d, [(ex + er * 0.7, ey - er * 0.7), (ex - er * 0.7, ey + er * 0.7)], OUT, 2.2)
    if rx > 10:
        ln(d, [(cx - rx * 0.22, cy + ry * 0.3), (cx + rx * 0.22, cy + ry * 0.26)], OUT, 2.0)
    # arrugas al final
    if col >= 3:
        for i in range(3):
            wx = cx - rx * 0.6 + i * rx * 0.6
            ln(d, [(wx, cy - ry * 0.3), (wx + 3, cy), (wx, cy + ry * 0.3)], OR_DD, 1.8)
    # estrellas y confeti
    for i in range(5):
        ang = i * math.tau / 5 + col * 0.45
        rad = 20 + col * 7.5
        sx = cx + math.cos(ang) * rad * 1.35
        sy = 40 + math.sin(ang * 1.1) * rad * 0.62 - col * 2.5
        if 2 < sx < 94 and 2 < sy < 94:
            if i % 2 == 0:
                estrella(d, sx, sy, 5.2 - col * 0.5, col * 0.3 + i)
            else:
                el(d, (sx - 2.6, sy - 2.6, sx + 2.6, sy + 2.6), STAR, STAR_OUT, 1.2)
    return im.resize((F, F), Image.LANCZOS)


# ---------------- generación ----------------
FUNCIONES = [sigue, salta, cae, aterriza, pinchado, aturdido, derrota]
FRAMES = [4, 2, 2, 3, 4, 2, 6]
COLS = 6

sheet = Image.new("RGBA", (F * COLS, F * 7), (0, 0, 0, 0))
for r, (fn, n) in enumerate(zip(FUNCIONES, FRAMES)):
    for c in range(n):
        sheet.paste(fn(c), (c * F, r * F))
sheet.save(os.path.join(BASE, "jefe_saltarin.png"))


def techo_frame(frame):
    """Cuadro 48x48: viga de piedra arriba (0..34) y pinchos metálicos colgando (34..48)."""
    W, H = 48, 48
    im = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    stone_l = (158, 150, 176, 255)
    stone_m = (118, 110, 138, 255)
    stone_d = (74, 66, 96, 255)
    rr(d, (0, 0, 48, 35), 2, stone_m, (40, 32, 58, 255), 2.2)
    rr(d, (0, 0, 48, 9), 2, stone_l)
    for lx in (12, 30):
        ln(d, [(lx, 0), (lx, 35)], stone_d, 1.6)
    rr(d, (2, 10, 10, 14), 1.5, stone_l)
    rr(d, (20, 22, 28, 26), 1.5, stone_l)
    # pinchos metálicos apuntando hacia abajo
    for i, sx in enumerate((6, 18, 30, 42)):
        tip_x = sx
        base_y = 34
        largo = 14 if i % 2 == 0 else 11
        pg(d, [(sx - 5, base_y), (tip_x, base_y + largo), (sx + 5, base_y)], PINCHO, OUT, 2.0)
        pg(d, [(sx - 2.6, base_y + 1), (tip_x, base_y + largo - 3), (sx - 0.4, base_y + 1)], (245, 248, 255, 255))
        if frame == 1 and i == 1:
            el(d, (tip_x - 2.6, base_y + largo - 5, tip_x + 2.6, base_y + largo + 0.2), (255, 250, 200, 255), PINCHO_D, 1.0)
        if frame == 1 and i == 3:
            el(d, (tip_x - 2.0, base_y + largo - 4, tip_x + 2.0, base_y + largo), (255, 250, 200, 255), PINCHO_D, 1.0)
    return im.resize((W, H), Image.LANCZOS)


hoja_techo = Image.new("RGBA", (48 * 2, 48), (0, 0, 0, 0))
for i in range(2):
    hoja_techo.paste(techo_frame(i), (i * 48, 0))
hoja_techo.save(os.path.join(BASE, "techo_pinchos.png"))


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
    esc = 1.1
    fw = int(F * esc)
    W, H = 1180, 900
    pv = Image.new("RGB", (W, H), (36, 42, 60))
    d = ImageDraw.Draw(pv)
    fT = fuente(30); fL = fuente(16); fS = fuente(13, False)
    t1 = "SALTARÍN MAYOR - HOJA DE ANIMACIONES"
    d.text(((W - d.textlength(t1, font=fT)) / 2, 14), t1, font=fT, fill=(255, 224, 120))
    etiquetas = ["sigue", "salta", "cae", "aterriza", "pinchado", "aturdido", "derrota"]
    x0, y0 = 24, 70
    for r in range(7):
        d.text((x0, y0 + r * (fw + 10) + fw // 2), etiquetas[r], font=fL, fill=(220, 228, 244))
        for c in range(FRAMES[r]):
            cell = sheet.crop((c * F, r * F, c * F + F, r * F + F)).resize((fw, fw), Image.LANCZOS)
            px = x0 + 100 + c * (fw + 6)
            py = y0 + r * (fw + 10)
            pv.paste(cell, (px, py), cell)
            d.rectangle([px - 1, py - 1, px + fw, py + fw], outline=(72, 84, 112))
    rx = x0 + 100 + 6 * (fw + 6) + 26
    d.text((rx, 70), "techo con pinchos (2 frames)", font=fL, fill=(255, 224, 120))
    for i in range(2):
        tc = hoja_techo.crop((i * 48, 0, i * 48 + 48, 48)).resize((96, 96), Image.LANCZOS)
        pv.paste(tc, (rx + i * 104, 100), tc)
        d.rectangle([rx + i * 104, 100, rx + i * 104 + 96, 196], outline=(72, 84, 112))
    d.text((rx, 222), "jefe_saltarin.png 576x672 (6x7 de 96x96)", font=fS, fill=(190, 200, 220))
    d.text((rx, 242), "techo_pinchos.png 96x48 (2 frames de 48x48)", font=fS, fill=(190, 200, 220))
    d.text((rx, 262), "ancla pies (48, 90)", font=fS, fill=(190, 200, 220))
    pv.save(os.path.join(BASE, "_preview_saltarin.png"))


preview()
print("Saltarín Mayor: jefe_saltarin.png 576x672 | techo_pinchos.png 96x48 | _preview_saltarin.png")
