"""Arte de jefes (T0-06): hoja de animaciones completa del Rey Lancero.

Hoja jefe_lancero.png: 4 columnas x 6 filas, cuadros de 320x240 (1280x1440).
Filas: 0 patrulla, 1 aviso, 2 embestida, 3 estrellado, 4 enojo, 5 derrota.
Cada fila tiene 4 cuadros. El ancla es el centro de los pies en el suelo.

Salidas:
  jefe_lancero.png    hoja de cuadros
  jefe_lancero.json   metadatos de animaciones (fila, cuadros, fps, bucle)
  _preview_rey.png    lamina de contacto de los 6 estados
  arena_castillo.png  hoja de tiles de la arena (lote anterior)
"""
from PIL import Image, ImageDraw, ImageFont
import os, math, json, random

SS = 3
FW, FH = 320, 240
BASE = os.path.dirname(os.path.abspath(__file__))

# --- paleta ---------------------------------------------------------------
OUT = (74, 22, 32)
EYE_OUT = (70, 20, 30)
WHITE_C = (252, 250, 246)
PUPIL_C = (28, 22, 28)
B_TOP, B_MID, B_BOT = (248, 108, 98), (236, 76, 76), (208, 56, 64)
B_HI, B_SH = (255, 158, 144), (170, 42, 56)
D_TOP, D_MID, D_BOT = (214, 58, 64), (178, 36, 50), (136, 24, 40)
D_HI, D_SH = (240, 96, 92), (98, 18, 34)
CAPE_HI, CAPE, CAPE_D, CAPE_OUT = (255, 218, 120), (238, 170, 58), (186, 108, 34), (104, 54, 16)
GOLD_L, GOLD, GOLD_D, GOLD_OUT = (255, 228, 130), (246, 186, 60), (206, 140, 32), (108, 64, 16)
WOOD_L, WOOD, WOOD_D, WOOD_OUT = (206, 144, 78), (166, 104, 48), (116, 66, 30), (66, 34, 16)
FEET_L, FEET_M, FEET_D, FEET_OUT = (98, 96, 110), (62, 60, 72), (40, 38, 50), (28, 24, 36)
STEAM_OUT = (150, 156, 172)
STEAM = (236, 240, 246)


# --- geometria --------------------------------------------------------------
def qbez(p0, p1, p2, n=10):
    out = []
    for k in range(n + 1):
        t = k / n
        out.append((
            (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
            (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1],
        ))
    return out


def rot_pt(x, y, cx, cy, deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    dx, dy = x - cx, y - cy
    return (cx + dx * c - dy * s, cy + dx * s + dy * c)


def rrect_pts(cx, cy, w, h, r, angle=0.0):
    hw, hh = w / 2.0, h / 2.0
    r = max(0.0, min(r, hw, hh))
    pts = []
    corners = [(hw - r, -(hh - r), -90, 0), (hw - r, hh - r, 0, 90), (-(hw - r), hh - r, 90, 180), (-(hw - r), -(hh - r), 180, 270)]
    for (ox, oy, a0, a1) in corners:
        for k in range(7):
            a = math.radians(a0 + (a1 - a0) * k / 6.0)
            pts.append((ox + r * math.cos(a), oy + r * math.sin(a)))
    if angle:
        pts = [rot_pt(x, y, 0, 0, angle) for x, y in pts]
    return [(cx + x, cy + y) for x, y in pts]


def ell_pts(cx, cy, rx, ry, angle=0.0, n=36):
    pts = []
    for k in range(n):
        a = 2 * math.pi * k / n
        x, y = rx * math.cos(a), ry * math.sin(a)
        if angle:
            x, y = rot_pt(x, y, 0, 0, angle)
        pts.append((cx + x, cy + y))
    return pts


def star_pts(cx, cy, r, ang=0.0):
    pts = []
    for k in range(10):
        a = math.radians(ang + k * 36 - 90)
        rr = r if k % 2 == 0 else r * 0.46
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return pts


def col_at(stops, t):
    t = max(0.0, min(1.0, t))
    for i in range(len(stops) - 1):
        t0, c0 = stops[i]
        t1, c1 = stops[i + 1]
        if t <= t1:
            u = 0.0 if t1 == t0 else (t - t0) / (t1 - t0)
            return tuple(int(round(c0[k] + (c1[k] - c0[k]) * u)) for k in range(3))
    return stops[-1][1]


# --- transformaciones -------------------------------------------------------
class Xf:
    """Transforma coordenadas locales (rotacion + escala + traslacion)."""

    def __init__(self, cx, cy, ang=0.0, sx=1.0, sy=1.0):
        self.cx, self.cy, self.sx, self.sy = cx, cy, sx, sy
        a = math.radians(ang)
        self.c, self.s = math.cos(a), math.sin(a)

    def __call__(self, p):
        x, y = p[0] * self.sx, p[1] * self.sy
        return (self.cx + x * self.c - y * self.s, self.cy + x * self.s + y * self.c)


class ChildXf:
    """Transformacion hija en coordenadas locales del padre."""

    def __init__(self, parent, ox, oy, ang=0.0, sx=1.0):
        self.p, self.ox, self.oy, self.sx = parent, ox, oy, sx
        a = math.radians(ang)
        self.c, self.s = math.cos(a), math.sin(a)

    def __call__(self, p):
        x, y = p[0] * self.sx, p[1] * self.sx
        return self.p((self.ox + x * self.c - y * self.s, self.oy + x * self.s + y * self.c))


def unit(T):
    ax, ay = T((0, 0))
    bx, by = T((1, 0))
    return math.hypot(bx - ax, by - ay)


# --- lienzo -----------------------------------------------------------------
class Art:
    def __init__(self):
        self.img = Image.new('RGBA', (FW * SS, FH * SS), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.img)

    def s(self, pts):
        return [(x * SS, y * SS) for x, y in pts]

    def refresh(self):
        self.d = ImageDraw.Draw(self.img)

    def layer(self):
        lay = Image.new('RGBA', self.img.size, (0, 0, 0, 0))
        return lay, ImageDraw.Draw(lay)

    def commit(self, lay):
        self.img.alpha_composite(lay)
        self.refresh()

    def poly(self, pts, fill=None, outline=None, ow=0.0, alpha=255):
        if fill is not None:
            if alpha < 255:
                lay, d = self.layer()
                d.polygon(self.s(pts), fill=tuple(fill) + (alpha,))
                self.commit(lay)
            else:
                self.d.polygon(self.s(pts), fill=fill)
        if outline is not None and ow > 0:
            self.stroke(pts + [pts[0]], outline, ow)

    def stroke(self, pts, color, w, alpha=255):
        P = self.s(pts)
        wpx = max(1, int(round(w * SS)))
        r = wpx / 2.0
        if alpha < 255:
            lay, d = self.layer()
            col = tuple(color) + (alpha,)
            d.line(P, fill=col, width=wpx, joint='curve')
            for x, y in P:
                d.ellipse([x - r, y - r, x + r, y + r], fill=col)
            self.commit(lay)
        else:
            self.d.line(P, fill=color, width=wpx, joint='curve')
            for x, y in P:
                self.d.ellipse([x - r, y - r, x + r, y + r], fill=color)

    def ell(self, cx, cy, rx, ry, fill=None, outline=None, ow=0.0, angle=0.0, alpha=255):
        self.poly(ell_pts(cx, cy, rx, ry, angle), fill, outline, ow, alpha)

    def grad(self, pts, stops, y0, y1, outline=None, ow=0.0):
        P = self.s(pts)
        xs = [p[0] for p in P]
        ys = [p[1] for p in P]
        bx0 = int(math.floor(min(xs)))
        bx1 = int(math.ceil(max(xs))) + 1
        by0 = int(math.floor(min(ys)))
        by1 = int(math.ceil(max(ys))) + 1
        if bx1 > bx0 and by1 > by0:
            hgt = by1 - by0
            col = Image.new('RGB', (1, hgt))
            cp = col.load()
            span = (y1 - y0) if y1 != y0 else 1.0
            for j in range(hgt):
                t = ((by0 + j) / SS - y0) / span
                cp[0, j] = col_at(stops, t)
            grad = col.resize((bx1 - bx0, hgt), Image.NEAREST)
            mask = Image.new('L', (bx1 - bx0, hgt), 0)
            ImageDraw.Draw(mask).polygon([(x - bx0, y - by0) for x, y in P], fill=255)
            self.img.paste(grad, (bx0, by0), mask)
            self.refresh()
        if outline is not None and ow > 0:
            self.stroke(pts + [pts[0]], outline, ow)


# --- piezas -----------------------------------------------------------------
def draw_shadow(A, cx, cy, rx=72, ry=8, alpha=66):
    lay, d = A.layer()
    d.ellipse([(cx - rx) * SS, (cy - ry) * SS, (cx + rx) * SS, (cy + ry) * SS], fill=(10, 14, 24, alpha))
    A.commit(lay)


def draw_cape(A, BT, sw=0.0, sw2=0.0, stretch=0.0, floor=None):
    T1 = (-100 - 4 * sw - 0.35 * stretch, -16 - 5 * sw2 + 0.30 * stretch)
    N1 = (-80, 10 - 0.06 * stretch)
    T2 = (-124 - 5 * sw2 - 0.55 * stretch, 32 + 4 * sw + 0.10 * stretch)
    N2 = (-88, 44 - 0.10 * stretch)
    T3 = (-106 - 4 * sw - 0.45 * stretch, 78 + 4 * sw2 - 0.40 * stretch)
    P0, B = (-46, -28), (-42, 52)
    pts = [P0]
    pts += qbez(P0, (-84, -34), T1)[1:]
    pts += qbez(T1, (-92, 4), N1)[1:]
    pts += qbez(N1, (-104, 16), T2)[1:]
    pts += qbez(T2, (-104, 48), N2)[1:]
    pts += qbez(N2, (-100, 60), T3)[1:]
    pts += qbez(T3, (-74, 78), B)[1:]
    W = [BT(p) for p in pts]
    if floor is not None:
        W = [(x, min(y, floor)) for x, y in W]
    A.grad(W, [(0, CAPE_HI), (0.42, CAPE), (1, CAPE_D)], BT((0, -40))[1], BT((0, 88))[1], outline=CAPE_OUT, ow=3.2)
    folds = [
        qbez((-54, -10), (-76, -18), (T1[0] + 24, T1[1] + 8)),
        qbez((-54, 8), (-84, 22), (T2[0] + 22, T2[1] + 4)),
        qbez((-50, 30), (-74, 50), (T3[0] + 20, T3[1] - 3)),
    ]
    for f in folds:
        Wf = [BT(p) for p in f]
        if floor is not None:
            Wf = [(x, min(y, floor - 1)) for x, y in Wf]
        A.stroke(Wf, CAPE_D, 3.4, alpha=225)


def draw_body(A, BT, dark=False, w=100, h=110, r=18):
    pts = [BT(p) for p in rrect_pts(0, 0, w, h, r)]
    if dark:
        stops, hi, sh = [(0, D_TOP), (0.45, D_MID), (1, D_BOT)], D_HI, D_SH
    else:
        stops, hi, sh = [(0, B_TOP), (0.42, B_MID), (1, B_BOT)], B_HI, B_SH
    A.grad(pts, stops, BT((0, -h / 2))[1], BT((0, h / 2))[1])
    A.stroke([BT((-27, -h / 2 + 6.5)), BT((27, -h / 2 + 6.5))], hi, 3.2, alpha=165)
    A.stroke([BT((-w / 2 + 6.5, -h / 2 + 24)), BT((-w / 2 + 6.5, h / 2 - 22))], hi, 3.0, alpha=115)
    A.stroke([BT((-27, h / 2 - 6.5)), BT((27, h / 2 - 6.5))], sh, 4.0, alpha=135)
    A.stroke([BT((w / 2 - 6.5, -h / 2 + 20)), BT((w / 2 - 6.5, h / 2 - 20))], sh, 3.4, alpha=90)
    A.stroke(pts + [pts[0]], OUT, 4.2)
    # armadura dorada del Rey: cinturón con hebilla y hombrera
    belt = [BT(p) for p in rrect_pts(0, 31, 92, 15, 5)]
    A.grad(belt, [(0, GOLD_L), (0.5, GOLD), (1, GOLD_D)], BT((0, 23))[1], BT((0, 39))[1], outline=GOLD_OUT, ow=2.8)
    buckle = [BT(p) for p in rrect_pts(0, 31, 22, 20, 4)]
    A.grad(buckle, [(0, GOLD_L), (0.5, GOLD), (1, GOLD_D)], BT((0, 21))[1], BT((0, 41))[1], outline=GOLD_OUT, ow=2.8)
    A.stroke([BT((-6, 31)), BT((6, 31))], GOLD_OUT, 2.4)
    paul = [BT(p) for p in rrect_pts(-45, -35, 36, 26, 9, -14)]
    A.grad(paul, [(0, GOLD_L), (0.55, GOLD), (1, GOLD_D)], BT((0, -50))[1], BT((0, -22))[1], outline=GOLD_OUT, ow=3.0)
    A.stroke([BT((-55, -37)), BT((-39, -40))], GOLD_L, 2.6, alpha=220)


def draw_crown(A, CT):
    px = unit(CT)
    peaks = [(-30, -13), (-29, -36), (-15, -16), (0, -44), (15, -16), (29, -36), (30, -13)]
    W = [CT(p) for p in peaks]
    A.grad(W, [(0, GOLD_L), (0.55, GOLD), (1, GOLD_D)], CT((0, -46))[1], CT((0, -10))[1], outline=GOLD_OUT, ow=3.0)
    for (bx, by, br) in [(-29, -38, 5.8), (0, -46, 6.8), (29, -38, 5.8)]:
        c = CT((bx, by))
        A.ell(c[0], c[1], br * px, br * px, fill=GOLD, outline=GOLD_OUT, ow=2.8)
        A.ell(c[0] - 1.9 * px, c[1] - 2.1 * px, br * 0.34 * px, br * 0.34 * px, fill=GOLD_L)
    band = [CT(p) for p in rrect_pts(0, -7, 64, 16, 5)]
    A.grad(band, [(0, GOLD_L), (0.4, GOLD), (1, GOLD_D)], CT((0, -15))[1], CT((0, 1))[1], outline=GOLD_OUT, ow=3.2)
    for (gx, gr) in [(-17, 4.2), (0, 5.0), (17, 4.2)]:
        c = CT((gx, -7))
        A.ell(c[0], c[1], gr * px, gr * px, fill=GOLD_D, outline=GOLD_OUT, ow=1.8)
        A.ell(c[0] - gr * 0.3 * px, c[1] - gr * 0.32 * px, gr * 0.3 * px, gr * 0.3 * px, fill=GOLD_L)


def draw_foot(A, cx, cy, ang=0.0, sc=1.0):
    pts = rrect_pts(cx, cy, 31 * sc, 20 * sc, 9.5 * sc, ang)
    A.grad(pts, [(0, FEET_L), (0.45, FEET_M), (1, FEET_D)], cy - 11 * sc, cy + 11 * sc, outline=FEET_OUT, ow=3.0)


def draw_hand(A, pos, r=12.5, dark=False):
    x, y = pos
    A.ell(x, y, r, r, fill=D_MID if dark else B_MID, outline=OUT, ow=3.4)
    A.ell(x - 0.28 * r, y - 0.32 * r, r * 0.34, r * 0.34, fill=D_HI if dark else B_HI, alpha=190)


def draw_lance(A, hand, ang, grip=60.0, sc=1.0, hand_on=True, dark=False):
    a = math.radians(ang)
    ca, sa = math.cos(a), math.sin(a)
    hx, hy = hand

    def T(p):
        u = (p[0] - grip) * sc
        v = p[1] * sc
        return (hx + u * ca - v * sa, hy + u * sa + v * ca)

    # pomo
    c0 = T((0, 0))
    r0 = 9.5 * sc
    A.ell(c0[0], c0[1], r0, r0, fill=GOLD, outline=GOLD_OUT, ow=3.2)
    A.ell(c0[0] - 2.2 * sc, c0[1] - 2.4 * sc, r0 * 0.36, r0 * 0.36, fill=GOLD_L)
    # asta
    c1 = T((72, 0))
    shaft = rrect_pts(c1[0], c1[1], 141 * sc, 13 * sc, 5 * sc, ang)
    A.grad(shaft, [(0, WOOD_L), (0.35, WOOD), (1, WOOD_D)], c1[1] - 9 * sc, c1[1] + 9 * sc, outline=WOOD_OUT, ow=3.0)
    # collar
    c2 = T((143, 0))
    col = rrect_pts(c2[0], c2[1], 16 * sc, 32 * sc, 6 * sc, ang)
    A.grad(col, [(0, GOLD_L), (0.45, GOLD), (1, GOLD_D)], c2[1] - 16 * sc, c2[1] + 16 * sc, outline=GOLD_OUT, ow=3.0)
    A.stroke([T((143, -10)), T((143, 10))], GOLD_D, 2.2, alpha=210)
    # aletas y hoja
    for fin in ([(151, -13), (163, -25), (192, -22), (168, -12)], [(151, 13), (163, 25), (192, 22), (168, 12)]):
        Wf = [T(p) for p in fin]
        ys = [p[1] for p in Wf]
        A.grad(Wf, [(0, GOLD_L), (0.5, GOLD), (1, GOLD_D)], min(ys), max(ys), outline=GOLD_OUT, ow=2.6)
    top = qbez((150, -8), (163, -16), (176, -17), 6) + qbez((176, -17), (214, -15), (250, 0), 10)[1:]
    bot = qbez((250, 0), (214, 15), (176, 17), 10)[1:] + qbez((176, 17), (163, 16), (150, 8), 6)[1:]
    Wb = [T(p) for p in top + bot]
    ys = [p[1] for p in Wb]
    A.grad(Wb, [(0, (255, 236, 140)), (0.38, GOLD), (0.72, (236, 170, 44)), (1, GOLD_D)], min(ys), max(ys))
    A.stroke([T((166, -6)), T((176, -8)), T((206, -7)), T((240, -1))], GOLD_L, 2.6, alpha=225)
    A.stroke([T((164, 0)), T((240, 0))], (255, 244, 186), 2.0, alpha=170)
    A.stroke(Wb + [Wb[0]], GOLD_OUT, 3.4)
    if hand_on:
        draw_hand(A, hand, r=12.5, dark=dark)


def draw_puff(A, x, y, r, alpha=235):
    blobs = [(0, 0, 1.0), (-0.85, 0.28, 0.68), (0.82, 0.30, 0.70), (0.10, -0.58, 0.60), (-0.30, 0.55, 0.55)]
    lay, d = A.layer()
    for (ox, oy, s) in blobs:
        rr = (r * s + 2.4) * SS
        cx, cy = (x + ox * r) * SS, (y + oy * r) * SS
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=STEAM_OUT + (alpha,))
    for (ox, oy, s) in blobs:
        rr = (r * s) * SS
        cx, cy = (x + ox * r) * SS, (y + oy * r) * SS
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=STEAM + (alpha,))
    for (ox, oy, s) in blobs[:3]:
        rr = (r * s * 0.45) * SS
        cx, cy = (x + ox * r - 0.2 * r) * SS, (y + oy * r - 0.25 * r) * SS
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=(252, 253, 255, int(alpha * 0.85)))
    A.commit(lay)


def draw_star(A, x, y, r, spin=0.0):
    A.poly(star_pts(x, y, r, spin), fill=(255, 214, 78), outline=(132, 82, 20), ow=1.8)
    A.ell(x, y, r * 0.22, r * 0.22, fill=(255, 244, 180))


def draw_face(A, BT, eyes='angry', look=(3.0, 0.6), mouth='frown'):
    def W(p):
        return BT(p)

    k = unit(BT)

    def eye_local(cx, cy, w=25, h=20, r=6):
        A.poly([W(p) for p in rrect_pts(cx, cy, w, h, r)], fill=WHITE_C, outline=EYE_OUT, ow=3.0)

    def pupil(cx, cy, pdx, pdy, pr=5.6):
        c = W((cx + pdx, cy + pdy))
        A.ell(c[0], c[1], pr * k, pr * k, fill=PUPIL_C)
        A.ell(c[0] - 1.7 * k, c[1] - 2.0 * k, 1.6 * k, 1.6 * k, fill=(255, 226, 170))

    EX_L, EX_R, EX_Y = -16, 20, -15
    if eyes in ('angry', 'squint', 'scream'):
        h = 20 if eyes == 'angry' else (16 if eyes == 'squint' else 17)
        ey = EX_Y if eyes == 'angry' else EX_Y + 2
        eye_local(EX_L, ey, h=h)
        eye_local(EX_R, ey, h=h)
        pupil(EX_L, ey, look[0], look[1])
        pupil(EX_R, ey, look[0], look[1])
        if eyes == 'angry':
            A.stroke([W((-34, -30)), W((-8, -21))], OUT, 6.6)
            A.stroke([W((37, -31)), W((10, -21))], OUT, 6.6)
        elif eyes == 'squint':
            A.stroke([W((-34, -29)), W((-7, -18))], OUT, 7.0)
            A.stroke([W((37, -30)), W((10, -18))], OUT, 7.0)
        else:
            A.stroke([W((-35, -30)), W((-6, -18))], OUT, 7.4)
            A.stroke([W((38, -31)), W((9, -18))], OUT, 7.4)
    elif eyes == 'spiral':
        for (cx, cy) in [(EX_L, EX_Y), (EX_R, EX_Y)]:
            A.poly([W(p) for p in rrect_pts(cx, cy, 25, 20, 6)], fill=WHITE_C, outline=EYE_OUT, ow=3.0)
            sp = []
            for j in range(41):
                t = j / 40.0
                a = t * 2.4 * 2 * math.pi
                rr = 0.3 + t * 7.0
                sp.append(W((cx + rr * math.cos(a), cy + rr * math.sin(a) * 0.82)))
            A.stroke(sp, OUT, 2.2)
    elif eyes == 'sad':
        ey = -12
        eye_local(EX_L, ey, h=14)
        eye_local(EX_R, ey, h=14)
        pupil(EX_L, ey, look[0], look[1], pr=5.0)
        pupil(EX_R, ey, look[0], look[1], pr=5.0)
        A.stroke([W((-33, -22)), W((-8, -28))], OUT, 5.6)
        A.stroke([W((36, -22)), W((12, -28))], OUT, 5.6)

    if mouth == 'frown':
        pts = W((2 + 8 * t, 18 - 3.6 * (1 - t * t))) if False else None
        arr = [W((2 + 8.0 * (j / 12.0 * 2 - 1), 18 - 3.6 * (1 - (j / 12.0 * 2 - 1) ** 2))) for j in range(13)]
        A.stroke(arr, OUT, 3.2)
    elif mouth == 'grit':
        A.poly([W(p) for p in rrect_pts(2, 17, 22, 11, 4)], fill=WHITE_C, outline=OUT, ow=3.0)
        for dx in (-4.0, 2.0, 8.0):
            A.stroke([W((dx, 12.5)), W((dx, 21.5))], OUT, 1.6)
    elif mouth == 'grimace':
        A.poly([W(p) for p in rrect_pts(2, 19, 24, 17, 5)], fill=(96, 22, 34), outline=OUT, ow=3.2)
        A.poly([W(p) for p in rrect_pts(2, 13, 18, 4.6, 2)], fill=WHITE_C)
    elif mouth == 'scream':
        A.poly([W(p) for p in rrect_pts(2, 22, 32, 25, 7)], fill=(70, 14, 24), outline=OUT, ow=3.6)
        A.poly([W(p) for p in rrect_pts(2, 12.5, 24, 5.5, 2)], fill=WHITE_C)
        A.poly([W(p) for p in rrect_pts(2, 30.5, 20, 5.0, 2)], fill=WHITE_C)
        for dx in (-4.5, 6.5):
            A.stroke([W((dx, 10.5)), W((dx, 15.0))], (150, 140, 140), 1.4)
        for dx in (-1.5, 6.5):
            A.stroke([W((dx, 28.5)), W((dx, 33.0))], (150, 140, 140), 1.4)
    elif mouth == 'wavy':
        arr = [W((1 + 12.0 * (j / 20.0 * 2 - 1), 19 + 2.8 * math.sin((j / 20.0 * 2 - 1) * 2.4 * math.pi))) for j in range(21)]
        A.stroke(arr, OUT, 3.0)
    elif mouth == 'sad':
        arr = [W((2 + 6.5 * (j / 10.0 * 2 - 1), 21 - 2.8 * (1 - (j / 10.0 * 2 - 1) ** 2))) for j in range(11)]
        A.stroke(arr, OUT, 2.9)


# --- estados ----------------------------------------------------------------
def st_patrulla(A, i):
    p = 2 * math.pi * i / 4.0
    bob = [0, -2, 0, -2][i]
    BT = Xf(150, 146 + bob, ang=[-1.0, 0, 1.0, 0][i])
    draw_shadow(A, 152, 213, 66, 7)
    draw_cape(A, BT, sw=math.sin(p + 0.3), sw2=math.sin(p + 1.1))
    shoulder = BT((43, -44))
    draw_lance(A, shoulder, ang=8, grip=176, sc=0.98, hand_on=False)
    ca, sa = math.cos(p), math.sin(p)
    fa = (152 + 19 * ca, 206 - max(0.0, sa) * 6, (-sa * 9) if sa > 0 else 0.0)
    fb = (152 - 19 * ca, 206 - max(0.0, -sa) * 6, (sa * 9) if sa < 0 else 0.0)
    feet = [fb, fa] if fb[1] >= fa[1] else [fa, fb]
    for (fx, fy, fang) in feet:
        draw_foot(A, fx, fy, fang)
    draw_body(A, BT)
    draw_crown(A, ChildXf(BT, 0, -55))
    look = [(2.8, 0.6), (3.3, 0.2), (1.0, 0.6), (2.4, 0.9)][i]
    draw_face(A, BT, eyes='angry', look=look, mouth='frown')
    draw_hand(A, shoulder)


def st_aviso(A, i):
    p = 2 * math.pi * i / 4.0
    tx = [0, 1.3, -1.3, 0.8][i]
    ty = [0, 0, 1, 0][i]
    BT = Xf(148 + tx, 151 + ty, ang=[5, 6.5, 4.5, 5.5][i])
    draw_shadow(A, 154, 214, 72, 7)
    draw_cape(A, BT, sw=math.sin(p * 1.5 + 0.3), sw2=math.sin(p * 1.5 + 1.4))
    draw_foot(A, 120, 206)
    draw_body(A, BT)
    draw_crown(A, ChildXf(BT, -1, -56 + 1, ang=[-3, -5, -2, -4][i]))
    draw_face(A, BT, eyes='squint', look=(3.2, 1.0), mouth='grit')
    hand = (93 + tx * 0.5, 152 + ty)
    draw_lance(A, hand, ang=20, grip=70, sc=1.0, hand_on=True)
    # pie delantero rascando el suelo, delante de la lanza para que se vea
    fx, fy, fang = [(208, 205, -10), (193, 207, 13), (188, 200, 5), (203, 201, -13)][i]
    draw_foot(A, fx, fy, fang)
    clods = [
        [(186, 210, 3.2), (174, 205, 2.2), (202, 214, 2.0)],
        [(180, 207, 3.6), (168, 202, 2.4), (194, 213, 2.0)],
        [(190, 203, 2.2), (180, 211, 1.9), (204, 207, 1.6)],
        [(184, 209, 2.6), (172, 213, 2.0), (198, 206, 2.2)],
    ][i]
    for (cx, cy, rr) in clods:
        A.ell(cx, cy, rr * 1.2, rr, fill=(156, 108, 72), outline=(88, 56, 36), ow=1.4)
    for k in range(3):
        t = ((i / 4.0) + k * 0.34) % 1.0
        px = 200 + t * 30 + 6 * math.sin(k * 2.1)
        py = 154 - t * 58
        rr = 5.5 + t * 9.5
        al = int(235 * (1 - 0.55 * t))
        draw_puff(A, px, py, rr, alpha=al)


def st_embestida(A, i):
    p = 2 * math.pi * i / 4.0
    bob = [0, -2, 0, -2][i]
    BT = Xf(140, 149 + bob, ang=10)
    draw_shadow(A, 140, 213, 76, 6, alpha=55)
    draw_cape(A, BT, sw=math.sin(p + 0.5) * 0.7, sw2=math.sin(p + 1.3) * 0.8, stretch=34)
    ca, sa = math.cos(p), math.sin(p)
    fa = (140 + 27 * ca, 204 - max(0.0, sa) * 9, 22 * sa)
    fb = (140 - 27 * ca, 204 - max(0.0, -sa) * 9, 22 * sa)
    for (fx, fy, fang) in [fb, fa]:
        draw_foot(A, fx, fy, fang)
    draw_body(A, BT)
    draw_crown(A, ChildXf(BT, 1, -55 + 1, ang=-6))
    draw_face(A, BT, eyes='squint', look=(3.4, 0.8), mouth='grimace')
    h = BT((-29, 4))
    draw_lance(A, h, ang=2, grip=58, sc=1.0, hand_on=True)
    rnd = random.Random(100 + i)
    for k in range(4):
        cx = 44 + k * 13 + rnd.uniform(-4, 4)
        cy = 206 - rnd.uniform(0, 10)
        rr = rnd.uniform(4, 7)
        draw_puff(A, cx, cy, rr, alpha=150)
    lay, d = A.layer()
    rnd = random.Random(500 + i)
    for k in range(11):
        y = rnd.choice([62, 78, 96, 114, 132, 150, 168, 186, 196]) + rnd.uniform(-3, 3)
        x1 = rnd.uniform(230, 318)
        ln = rnd.uniform(50, 130)
        x0 = max(2, x1 - ln)
        if k % 3 == 0:
            x0 = rnd.uniform(4, 60)
            x1 = x0 + rnd.uniform(40, 70)
        w = rnd.choice([1.6, 2.2, 2.8])
        d.line([(x0 * SS, y * SS), (x1 * SS, y * SS)], fill=(236, 242, 248, 165), width=max(1, int(w * SS)))
        rr = w * SS / 2
        for xx in (x0, x1):
            d.ellipse([xx * SS - rr, y * SS - rr, xx * SS + rr, y * SS + rr], fill=(236, 242, 248, 165))
    A.commit(lay)


def st_estrellado(A, i):
    ang = [-9, -14, -16, -13][i]
    cx = [138, 141, 142, 141][i]
    cy = [152, 149, 150, 149][i]
    sx = [1.07, 1.0, 1.0, 1.0][i]
    sy = [0.93, 1.0, 1.0, 1.0][i]
    BT = Xf(cx, cy, ang=ang, sx=sx, sy=sy)
    draw_shadow(A, 148, 212, 78, 8, alpha=60)
    draw_cape(A, BT, sw=0.35 * math.sin(i * 0.9), sw2=0.4 * math.sin(i * 0.9 + 0.7), floor=211)
    draw_lance(A, (215, 98), ang=-62, grip=135, sc=0.92, hand_on=False)
    draw_body(A, BT)
    ctilt = [8, -18, -24, -20][i]
    cdy = [-7, 0, 1, 0][i]
    cdx = [2, 5, 6, 5][i]
    draw_crown(A, ChildXf(BT, cdx, -55 + cdy, ang=ctilt, sx=0.97))
    draw_face(A, BT, eyes='spiral', mouth='wavy')
    draw_foot(A, 126, 203, ang=-6)
    draw_foot(A, 170, 201, ang=-24)
    draw_hand(A, (215, 98))
    for k in range(4):
        a = math.radians(i * 28 + k * 90 + 20)
        x = 150 + 62 * math.cos(a)
        y = 62 + 17 * math.sin(a)
        rr = [10, 7.5, 9, 7][k] * (1.0 + 0.18 * math.sin(a))
        draw_star(A, x, y, rr, spin=i * 14 + k * 25)
    if i == 0:
        lay, d = A.layer()
        for k in range(5):
            a = math.radians(-38 + k * 19)
            x0, y0 = 214 + 22 * math.cos(a), 176 + 22 * math.sin(a)
            x1, y1 = 214 + 48 * math.cos(a), 176 + 48 * math.sin(a)
            d.line([(x0 * SS, y0 * SS), (x1 * SS, y1 * SS)], fill=(255, 240, 200, 220), width=int(3 * SS))
        A.commit(lay)
    rnd = random.Random(7)
    for k in range(3):
        x = 58 + k * 17 + rnd.uniform(-4, 4)
        y = 209 - rnd.uniform(0, 3)
        A.ell(x, y, 6 - k, 4.5 - k * 0.7, fill=(140, 138, 148), outline=(70, 68, 80), ow=2.0)


def st_enojo(A, i):
    p = 2 * math.pi * i / 4.0
    shx = [0, 1.6, -1.6, 1.2][i]
    shy = [0, -1, 0, -1][i]
    BT = Xf(150 + shx, 148 + shy, ang=[-1.5, 1.5, -1.2, 1.2][i])
    draw_shadow(A, 152, 213, 74, 8)
    draw_cape(A, BT, sw=math.sin(p + 0.2) * 1.0, sw2=math.sin(p + 1.3) * 1.0, stretch=10)
    draw_foot(A, 122, 204, ang=-6, sc=1.02)
    draw_foot(A, 180, 204, ang=6, sc=1.02)
    draw_body(A, BT, dark=True)
    draw_crown(A, ChildXf(BT, 5, -56, ang=-19 + [0, -2, 1, -1][i], sx=0.97))
    draw_face(A, BT, eyes='scream', look=(2.6, 0.4), mouth='scream')
    lf = BT((-58, 4))
    rf = BT((58, -8))
    draw_hand(A, lf, r=13, dark=True)
    draw_hand(A, rf, r=13, dark=True)
    for k in range(5):
        t = ((i / 4.0) + k * 0.27) % 1.0
        side = -1 if k % 2 == 0 else 1
        bx = 150 + side * (46 + 14 * t) + (k - 2) * 4
        by = 86 - t * 42 + (k % 3) * 7
        rr = 8 + t * 10
        draw_puff(A, bx, by, rr, alpha=int(235 * (1 - 0.5 * t)))


def st_derrota(A, i):
    bob = [0, 1.5, 0.5, 1.0][i]
    BT = Xf(138, 155 + bob, ang=-3)
    draw_shadow(A, 162, 212, 92, 8)
    draw_cape(A, BT, sw=0.3 * math.sin(i * 0.8), sw2=0.3 * math.sin(i * 0.8 + 0.8), floor=211)
    draw_lance(A, (196, 207), ang=0, grip=60, sc=0.60, hand_on=False)
    draw_crown(A, Xf(250, 203, ang=72, sx=0.88))
    draw_body(A, BT)
    draw_face(A, BT, eyes='sad', look=(-1.5, 2.0), mouth='sad')
    draw_foot(A, 116, 202, sc=1.0)
    draw_foot(A, 166, 199, ang=-8, sc=1.0)
    # lagrimita
    if i < 3:
        ly = [-2, 4, 12][i]
        tp = BT((31, ly))
        A.ell(tp[0], tp[1], 3.2, 4.4, fill=(140, 212, 246), outline=(60, 118, 160), ow=1.8)
        A.ell(tp[0] - 1.0, tp[1] - 1.4, 1.0, 1.2, fill=(240, 252, 255))
    # espiral de mareo sobre la cabeza
    scx, scy = 150, 48 + [0, -2, 0, -1][i]
    sp = []
    for j in range(31):
        t = j / 30.0
        a = t * 1.9 * 2 * math.pi + i * 0.5
        rr = 2.5 + t * 15.0
        sp.append((scx + rr * math.cos(a), scy + rr * math.sin(a) * 0.72))
    A.stroke(sp, (198, 204, 218), 3.0, alpha=240)


ESTADOS = [
    ('patrulla', st_patrulla, 8, True),
    ('aviso', st_aviso, 6.6, True),
    ('embestida', st_embestida, 12, True),
    ('estrellado', st_estrellado, 3.3, True),
    ('enojo', st_enojo, 5, False),
    ('derrota', st_derrota, 3, True),
]


# --- lamina de contacto -----------------------------------------------------
def font(size, bold=True):
    names = ['arialbd.ttf', 'ARIALBD.TTF'] if bold else ['arial.ttf', 'ARIAL.TTF']
    for n in names:
        p = os.path.join('C:/Windows/Fonts', n)
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def build_preview(sheet):
    cards = [('1. PATRULLA', 0, 0), ('2. AVISO', 1, 1), ('3. EMBESTIDA', 2, 0),
             ('4. ESTRELLADO', 3, 2), ('5. ENOJO', 4, 0), ('6. DERROTA', 5, 1)]
    cw, ch = 336, 282
    gap = 16
    mx, top = 28, 96
    W = mx * 2 + 3 * cw + 2 * gap
    H = top + 2 * ch + gap + 26
    pv = Image.new('RGB', (W, H), (238, 229, 209))
    d = ImageDraw.Draw(pv)
    f_title = font(34, True)
    f_sub = font(16, False)
    f_lab = font(18, True)
    t1 = 'REY LANCERO — HOJA DE ANIMACIONES'
    w1 = d.textlength(t1, font=f_title)
    d.text(((W - w1) / 2, 14), t1, font=f_title, fill=(40, 40, 52))
    t2 = 'Slime Game · Jefe 1 de 5 · 4 cuadros por estado · generado con generar_jefes.py'
    w2 = d.textlength(t2, font=f_sub)
    d.text(((W - w2) / 2, 60), t2, font=f_sub, fill=(96, 92, 100))
    fw, fh = int(FW * 0.92), int(FH * 0.92)
    for idx, (label, row, col) in enumerate(cards):
        r, c = divmod(idx, 3)
        x0 = mx + c * (cw + gap)
        y0 = top + r * (ch + gap)
        d.rounded_rectangle([x0, y0, x0 + cw, y0 + ch], radius=14, fill=(46, 54, 70), outline=(96, 104, 124), width=2)
        d.rounded_rectangle([x0 + 8, y0 + 8, x0 + cw - 8, y0 + 8 + fh + 8], radius=8, fill=(40, 46, 62))
        frame = sheet.crop((col * FW, row * FH, col * FW + FW, row * FH + FH)).resize((fw, fh), Image.LANCZOS)
        pv.paste(frame, (x0 + (cw - fw) // 2, y0 + 12), frame)
        ly = y0 + ch - 44
        d.rounded_rectangle([x0 + 58, ly, x0 + cw - 58, ly + 32], radius=9, fill=(60, 70, 92), outline=(116, 126, 148), width=2)
        wl = d.textlength(label, font=f_lab)
        d.text((x0 + (cw - wl) / 2, ly + 5), label, font=f_lab, fill=(244, 246, 250))
    pv.save(os.path.join(BASE, '_preview_rey.png'))


# --- arena castillo (lote anterior, se conserva) ----------------------------
def old_tiles():
    def tile_ladrillo():
        im = Image.new("RGBA", (32, 32), (96, 84, 86, 255)); dd = ImageDraw.Draw(im); rnd = random.Random(11)
        for y in range(0, 32, 8):
            off = 8 if (y // 8) % 2 else 0
            for x in range(-off, 32, 16):
                c = (rnd.randint(84, 112), rnd.randint(70, 96), rnd.randint(72, 98), 255)
                dd.rectangle((x + 1, y + 1, x + 15, y + 7), fill=c, outline=(54, 44, 48, 255))
        return im

    def tile_columna():
        im = Image.new("RGBA", (32, 32), (70, 66, 72, 255)); dd = ImageDraw.Draw(im)
        dd.rectangle((4, 0, 28, 32), fill=(132, 126, 130, 255), outline=(60, 54, 58, 255))
        dd.rectangle((8, 0, 14, 32), fill=(166, 160, 162, 255)); dd.rectangle((22, 0, 27, 32), fill=(102, 96, 102, 255))
        for y in (0, 28):
            dd.rectangle((2, y, 30, y + 4), fill=(150, 144, 148, 255), outline=(60, 54, 58, 255))
        return im

    def tile_antorcha():
        im = Image.new("RGBA", (32, 32), (0, 0, 0, 0)); dd = ImageDraw.Draw(im)
        dd.rectangle((13, 18, 19, 31), fill=WOOD, outline=OUT); dd.rectangle((10, 16, 22, 20), fill=FEET_M, outline=OUT)
        dd.ellipse((10, 4, 22, 19), fill=(232, 96, 28, 255), outline=(150, 50, 20, 255))
        dd.ellipse((13, 8, 19, 17), fill=(255, 178, 44, 255)); dd.ellipse((14, 11, 18, 15), fill=(255, 236, 150, 255))
        return im

    def tile_estandarte():
        im = Image.new("RGBA", (32, 32), (70, 66, 74, 255)); dd = ImageDraw.Draw(im)
        dd.rectangle((3, 0, 29, 2), fill=WOOD, outline=OUT); dd.rectangle((6, 2, 26, 26), fill=(170, 40, 44, 255), outline=OUT)
        dd.polygon([(6, 26), (10, 31), (14, 26), (18, 31), (22, 26), (26, 31), (26, 26)], fill=(170, 40, 44, 255))
        dd.rectangle((8, 4, 24, 6), fill=GOLD_D)
        dd.polygon([(11, 18), (11, 12), (13, 15), (16, 10), (19, 15), (21, 12), (21, 18)], fill=GOLD)
        return im

    def tile_pinchos():
        im = Image.new("RGBA", (32, 32), (70, 66, 74, 255)); dd = ImageDraw.Draw(im)
        for bx in (0, 16):
            dd.rectangle((bx, 24, bx + 15, 31), fill=FEET_M, outline=OUT)
            for sx in (bx + 2, bx + 9):
                dd.polygon([(sx, 24), (sx + 3, 6), (sx + 6, 24)], fill=FEET_L, outline=OUT)
                dd.line([(sx + 2, 22), (sx + 3, 9)], fill=(206, 214, 224, 255))
        return im

    def tile_suelo():
        im = Image.new("RGBA", (32, 32), (98, 88, 86, 255)); dd = ImageDraw.Draw(im); rnd = random.Random(5)
        for _ in range(5):
            x, y = rnd.randint(2, 24), rnd.randint(2, 24)
            dd.line([(x, y), (x + rnd.randint(4, 10), y + rnd.randint(-3, 3))], fill=(62, 54, 54, 255))
        dd.line([(0, 1), (32, 1)], fill=(130, 120, 116, 255))
        return im

    tiles = [tile_ladrillo(), tile_columna(), tile_antorcha(), tile_estandarte(), tile_pinchos(), tile_suelo()]
    hoja = Image.new("RGBA", (32 * len(tiles), 32))
    for i, t in enumerate(tiles):
        hoja.paste(t, (i * 32, 0))
    hoja.save(os.path.join(BASE, "arena_castillo.png"))


# --- principal --------------------------------------------------------------
def main():
    sheet = Image.new('RGBA', (FW * 4, FH * len(ESTADOS)), (0, 0, 0, 0))
    for row, (nombre, fn, fps, bucle) in enumerate(ESTADOS):
        for i in range(4):
            art = Art()
            fn(art, i)
            cell = art.img.resize((FW, FH), Image.LANCZOS)
            sheet.alpha_composite(cell, (i * FW, row * FH))
    sheet.save(os.path.join(BASE, 'jefe_lancero.png'))
    meta = {
        'archivo': 'jefe_lancero.png',
        'cuadro': {'ancho': FW, 'alto': FH},
        'columnas': 4, 'filas': len(ESTADOS),
        'ancla': {'x': 150, 'y': 214},
        'animaciones': {
            nombre: {'fila': row, 'cuadros': 4, 'fps': fps, 'bucle': bucle}
            for row, (nombre, fn, fps, bucle) in enumerate(ESTADOS)
        },
    }
    with open(os.path.join(BASE, 'jefe_lancero.json'), 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
    build_preview(sheet)
    old_tiles()
    print('jefe_lancero.png', sheet.size, '| _preview_rey.png | jefe_lancero.json | arena_castillo.png')


if __name__ == '__main__':
    main()
