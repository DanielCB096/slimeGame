"""Arte propio del Jefe 5: El Capitán Cerbatana (T5-09).

  - jefe_capitan.png : 5 columnas x 7 filas de cuadros de 96x96, ancla pies (48, 90).
        filas: 0 guardia (4), 1 rafaga (3), 2 doble (3), 3 escalon (2),
               4 sinAire (4), 5 recupera (2), 6 derrota (5).
  - dardos_jefe.png : 6 cuadros de 48x48 (normal, alto, bajo, escalon, clavado, clavado aviso).
  - _preview_capitan.png : lámina de contacto.
"""
from PIL import Image, ImageDraw, ImageFont
import os, math

BASE = os.path.dirname(os.path.abspath(__file__))
S = 3
F = 96
COLS = 5
ROWS = 7

OUT = (40, 24, 28, 255)
TEAL = (74, 190, 176, 255)
TEAL_L = (142, 230, 216, 255)
TEAL_D = (44, 130, 124, 255)
TEAL_DD = (30, 96, 94, 255)
BELLY = (198, 240, 226, 255)
NAVY = (52, 92, 158, 255)
NAVY_D = (32, 58, 108, 255)
NAVY_L = (96, 144, 208, 255)
ROJO = (206, 52, 58, 255)        # pañoleta roja grande del Capitán
ROJO_D = (138, 28, 38, 255)
ROJO_L = (248, 112, 104, 255)
ORANGE = (232, 122, 42, 255)     # dardo grueso: plumas naranjas
ORANGE_L = (255, 178, 96, 255)
WHITE_BAND = (248, 246, 238, 255)
SKULL = (240, 236, 222, 255)
SKULL_D = (180, 174, 158, 255)
WOOD = (156, 106, 64, 255)
WOOD_D = (102, 68, 42, 255)
WOOD_L = (202, 154, 102, 255)
LEATHER = (124, 80, 48, 255)
LEATHER_D = (82, 52, 34, 255)
METAL = (170, 180, 196, 255)
METAL_D = (104, 114, 136, 255)
EYE_W = (252, 248, 240, 255)
PUPIL = (30, 24, 36, 255)
SWEAT = (150, 220, 250, 255)
FLASH = (255, 236, 150, 255)
TONGUE = (238, 110, 124, 255)
DUST = (214, 194, 172, 210)
STAR = (255, 222, 86, 255)
STAR_OUT = (132, 78, 22, 255)
PUR = (150, 102, 196, 255)
PUR_L = (196, 158, 232, 255)
PUR_D = (100, 64, 146, 255)
PUR_DD = (70, 42, 108, 255)
PUR_BELLY = (222, 202, 244, 255)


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


def rr(d, box, r, fill, outline=None, w=0):
    x0, y0, x1, y1 = box
    d.rounded_rectangle([x0 * S, y0 * S, x1 * S, y1 * S], radius=r * S, fill=fill,
                        outline=outline, width=int(round(w * S)) if outline else 0)


def estrella(d, x, y, r, giro=0.0):
    pts = []
    for k in range(10):
        ang = giro + k * math.pi / 5 - math.pi / 2
        rad = r if k % 2 == 0 else r * 0.45
        pts.append((x + math.cos(ang) * rad, y + math.sin(ang) * rad))
    pg(d, pts, STAR, STAR_OUT, 1.3)


def calavera(d, cx, cy, s, fill=SKULL):
    el(d, (cx - s, cy - s, cx + s, cy + s * 0.9), fill, OUT, 1.2)
    el(d, (cx - s * 0.48, cy - s * 0.28, cx - s * 0.12, cy + s * 0.1), OUT)
    el(d, (cx + s * 0.12, cy - s * 0.28, cx + s * 0.48, cy + s * 0.1), OUT)
    for k in (-1, 0, 1):
        ln(d, [(cx + k * s * 0.28, cy + s * 0.48), (cx + k * s * 0.28, cy + s * 0.88)], OUT, 0.9)


def dardo_quiver(d, x, y, ang, largo=13, col=NAVY, col_l=NAVY_L):
    dx, dy = math.cos(ang), math.sin(ang)
    px, py = -dy, dx
    ln(d, [(x, y), (x + dx * largo, y + dy * largo)], OUT, 2.6)
    ln(d, [(x, y), (x + dx * largo, y + dy * largo)], WOOD, 1.4)
    for s in (-1, 1):
        pg(d, [(x + dx * largo, y + dy * largo),
               (x + dx * (largo - 4) + px * s * 2.6, y + dy * (largo - 4) + py * s * 2.6),
               (x + dx * (largo - 6), y + dy * (largo - 6))], col, OUT, 0.8)


def cerbatana(d, x0, y0, ang, largo=42, thick=6.5):
    """Tubo de madera desde la boca (x0,y0) hacia la izquierda inclinado ang (grados, 0 = izquierda)."""
    a = math.pi + math.radians(ang)  # ángulo en radianes: pi = izquierda
    dx, dy = math.cos(a), math.sin(a)
    x1, y1 = x0 + dx * largo, y0 + dy * largo
    # cuerpo
    ln(d, [(x0, y0), (x1, y1)], OUT, thick + 3.0)
    ln(d, [(x0, y0), (x1, y1)], WOOD, thick)
    ln(d, [(x0 + 0.5, y0 - thick * 0.28), (x1 + 0.5, y1 - thick * 0.28)], WOOD_L, thick * 0.28)
    # bandas y boquilla
    for t in (0.22, 0.62):
        cx, cy = x0 + dx * largo * t, y0 + dy * largo * t
        ln(d, [(cx, cy), (cx + dx * 2.5, cy + dy * 2.5)], WOOD_D, thick + 1.4)
    # abertura oscura en la punta
    el(d, (x1 - 2.6 - dx * 1.4, y1 - 2.6, x1 + 2.6 - dx * 1.4, y1 + 2.6), (30, 18, 24, 255), OUT, 1.2)
    return x1, y1


def cap_frame(estado, idx):
    im = Image.new("RGBA", (F * S, F * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    # paleta según estado
    esPurple = estado in ('sinAire', 'derrota')
    C = (PUR, PUR_L, PUR_D, PUR_DD, PUR_BELLY) if esPurple else (TEAL, TEAL_L, TEAL_D, TEAL_DD, BELLY)
    c_body, c_l, c_d, c_dd, c_belly = C
    # La pañoleta es siempre roja (grande), también en el estado morado de Sin aire.
    band = ROJO
    band_l = ROJO_L

    bob = 0.0
    inx = 0.0
    gunAng = 6.0
    gunY = 60.0
    ojo = 'normal'
    boca = 'sonrisa'
    cejas = 'decidido'
    flash = False
    sweat = 0
    dots = False
    puff = 1.0
    if estado == 'guardia':
        bob = [0.0, -1.2, 0.4, -0.8][idx]
        gunAng = 6.0 + [0, -2, 1, -1][idx]
        inx = [0, 0.6, 0, -0.6][idx]
    elif estado == 'rafaga':
        bob = [-0.5, 0.8, 0.0][idx]
        inx = [0.5, 3.0, 1.2][idx]
        gunAng = 4.0
        boca = 'soplido'
        flash = idx in (0, 1)
        sweat = 1
    elif estado == 'doble':
        bob = [0.0, -0.8, 0.0][idx]
        gunAng = [-18.0, 2.0, 20.0][idx]
        gunY = [54.0, 60.0, 65.0][idx]
        cejas = 'fuerte'
        boca = 'soplido'
        flash = idx == 1
    elif estado == 'escalon':
        bob = [0.5, -0.5][idx]
        gunAng = [34.0, 30.0][idx]
        gunY = 56.0
        cejas = 'fuerte'
        boca = 'soplido'
        flash = idx == 0
    elif estado == 'sinAire':
        bob = [0.0, 1.2, 0.4, 1.4][idx]
        gunAng = 46.0
        gunY = 68.0
        ojo = 'cerrado'
        boca = 'lengua'
        cejas = 'triste'
        sweat = 2
        dots = True
    elif estado == 'recupera':
        bob = [0.0, -1.0][idx]
        gunAng = 16.0
        gunY = 60.0
        ojo = 'cerrado'
        boca = 'o'
        cejas = 'normal'
        puff = 1.05 + idx * 0.04
    elif estado == 'derrota':
        gunAng = 70.0
        gunY = 72.0
        ojo = 'x'
        boca = 'abierta'
        cejas = 'triste'

    # sombra
    el(d, (22, 86.5, 80, 93.5), (24, 16, 18, 80))

    # --- contorno del cuerpo / capa de fondo ---
    cx, cy = 56.0 + inx, 62.0 + bob
    rx, ry = 25.0 * puff, 26.0 * puff

    # carcaj a la espalda (derecha)
    pg(d, [(70, 64 + bob), (84, 54 + bob), (88, 60 + bob), (76, 74 + bob)], LEATHER, OUT, 1.8)
    ln(d, [(72, 66 + bob), (84, 58 + bob)], LEATHER_D, 1.6)
    for k, (ox, oy) in enumerate([(78, 55), (83, 53), (86, 57)]):
        dardo_quiver(d, ox, oy + bob, -1.15 + k * 0.16, 13, (ORANGE if k % 2 == 0 else ORANGE_L), (ORANGE_L if k % 2 == 0 else WHITE_BAND))

    # brazo derecho flexionado (músculo)
    el(d, (72, 60 + bob, 88, 78 + bob), c_body, OUT, 1.9)
    el(d, (76, 62 + bob, 85, 67 + bob), c_l)
    el(d, (67, 75 + bob, 80, 87 + bob), c_body, OUT, 1.8)

    # cuerpo principal (slime grandote)
    el(d, (cx - rx, cy - ry, cx + rx, cy + ry), c_body, OUT, 2.4)
    # barriga
    el(d, (cx - rx * 0.62, cy - 2 + bob * 0.2, cx + rx * 0.62, cy + ry - 3), c_belly)
    el(d, (cx - rx * 0.3, cy + 6, cx + rx * 0.2, cy + ry - 8), (255, 255, 250, 120))
    # brillo
    el(d, (cx - rx * 0.72, cy - ry * 0.78, cx - rx * 0.28, cy - ry * 0.42), c_l)
    # manchas
    el(d, (cx - rx * 0.74, cy + 2, cx - rx * 0.56, cy + 8), c_d)
    el(d, (cx + rx * 0.55, cy - 4, cx + rx * 0.7, cy + 2), c_d)

    # cinturón con calavera
    pg(d, [(cx - rx * 0.82, cy + 10), (cx + rx * 0.86, cy + 8), (cx + rx * 0.78, cy + 16), (cx - rx * 0.76, cy + 18)], LEATHER, OUT, 1.6)
    ln(d, [(cx - rx * 0.7, cy + 12.5), (cx + rx * 0.72, cy + 11)], LEATHER_D, 1.2)
    calavera(d, cx + 1, cy + 14.5, 4.6)

    # pañuelo pirata ROJO grande en la cabeza (cubre la frente y con nudo y colas largas)
    pg(d, [(cx - rx * 0.94, cy - ry * 0.42), (cx - rx * 0.55, cy - ry * 0.9), (cx - rx * 0.02, cy - ry * 1.05),
           (cx + rx * 0.56, cy - ry * 0.9), (cx + rx * 0.94, cy - ry * 0.5), (cx + rx * 0.86, cy - ry * 0.28),
           (cx + rx * 0.34, cy - ry * 0.5), (cx - rx * 0.3, cy - ry * 0.4), (cx - rx * 0.82, cy - ry * 0.2)],
       band, OUT, 2.2)
    pg(d, [(cx - rx * 0.7, cy - ry * 0.68), (cx - rx * 0.22, cy - ry * 0.96), (cx + rx * 0.3, cy - ry * 0.92),
           (cx + rx * 0.55, cy - ry * 0.78), (cx + rx * 0.05, cy - ry * 0.74), (cx - rx * 0.42, cy - ry * 0.54)], band_l)
    ln(d, [(cx - rx * 0.65, cy - ry * 0.46), (cx + rx * 0.35, cy - ry * 0.36)], ROJO_D, 1.5)
    # nudo grande y dos colas al viento a la izquierda
    el(d, (cx - rx * 1.06, cy - ry * 0.56, cx - rx * 0.68, cy - ry * 0.18), band, OUT, 1.9)
    el(d, (cx - rx * 0.96, cy - ry * 0.48, cx - rx * 0.8, cy - ry * 0.32), band_l)
    pg(d, [(cx - rx * 0.86, cy - ry * 0.4), (cx - rx * 1.48, cy - ry * 0.28), (cx - rx * 1.34, cy - ry * 0.0),
           (cx - rx * 1.06, cy - ry * 0.1), (cx - rx * 0.78, cy - ry * 0.24)], band, OUT, 1.9)
    pg(d, [(cx - rx * 0.88, cy - ry * 0.42), (cx - rx * 1.3, cy - ry * 0.62), (cx - rx * 1.58, cy - ry * 0.72),
           (cx - rx * 1.44, cy - ry * 0.44), (cx - rx * 1.0, cy - ry * 0.24)], band, OUT, 1.8)
    pg(d, [(cx - rx * 1.22, cy - ry * 0.52), (cx - rx * 1.5, cy - ry * 0.64), (cx - rx * 1.4, cy - ry * 0.46),
           (cx - rx * 1.12, cy - ry * 0.34)], band_l)
    pg(d, [(cx - rx * 1.16, cy - ry * 0.24), (cx - rx * 1.38, cy - ry * 0.14), (cx - rx * 1.3, cy - ry * 0.02),
           (cx - rx * 1.05, cy - ry * 0.12)], band_l)
    # pin de calavera en la pañoleta
    calavera(d, cx + 9, cy - ry * 0.7, 4.0)

    # ojos
    ey = cy - ry * 0.2
    if ojo == 'normal':
        for s, ox in ((-1, -8.5), (1, 7.5)):
            ex = cx + ox
            el(d, (ex - 6.0, ey - 6.0, ex + 6.0, ey + 6.0), EYE_W, OUT, 1.8)
            el(d, (ex - 3.1 - 0.6, ey - 2.6, ex + 3.1 - 0.6, ey + 3.8), PUPIL)
            el(d, (ex - 2.2 - 0.6, ey - 1.8, ex - 0.7 - 0.6, ey - 0.2), (255, 255, 255, 255))
    elif ojo == 'cerrado':
        for s, ox in ((-1, -8.5), (1, 7.5)):
            ex = cx + ox
            ln(d, [(ex - 5.5, ey), (ex - 2.2, ey + 3.6), (ex + 2.2, ey + 3.6), (ex + 5.5, ey)], OUT, 2.0)
        if sweat:
            el(d, (cx + 16, ey - 8, cx + 21, ey - 1), SWEAT, OUT, 1.0)
            if sweat > 1:
                el(d, (cx - 19, ey + 2, cx - 15, ey + 7.5), SWEAT, OUT, 0.9)
    elif ojo == 'x':
        for ox in (-8.5, 7.5):
            ex = cx + ox
            ln(d, [(ex - 4.6, ey - 4.6), (ex + 4.6, ey + 4.6)], OUT, 2.2)
            ln(d, [(ex + 4.6, ey - 4.6), (ex - 4.6, ey + 4.6)], OUT, 2.2)

    # cejas
    if cejas == 'decidido':
        ln(d, [(cx - 15.5, ey - 9.6), (cx - 8.5, ey - 8.2)], OUT, 2.2)
        ln(d, [(cx + 2.0, ey - 8.6), (cx + 12.5, ey - 10.4)], OUT, 2.2)
    elif cejas == 'fuerte':
        ln(d, [(cx - 16.0, ey - 10.6), (cx - 7.4, ey - 7.8)], OUT, 2.6)
        ln(d, [(cx + 2.2, ey - 8.2), (cx + 13.0, ey - 11.4)], OUT, 2.6)
    elif cejas == 'triste':
        ln(d, [(cx - 15.0, ey - 8.4), (cx - 7.4, ey - 10.6)], OUT, 2.0)
        ln(d, [(cx + 2.2, ey - 10.8), (cx + 12.8, ey - 8.2)], OUT, 2.0)

    # boca
    my = cy + 4.6
    if boca == 'sonrisa':
        pts = [(cx - 9.5 + 18.0 * i / 8.0, my + 3.0 * math.sin(i / 8.0 * math.pi)) for i in range(9)]
        ln(d, pts, OUT, 2.2)
        for s in (-1, 1):
            ln(d, [(cx + s * 10.6, my - 1.0), (cx + s * 9.4, my + 1.6)], OUT, 1.8)
    elif boca == 'soplido':
        if estado == 'rafaga':
            el(d, (cx - 2.8, my - 1.2, cx + 2.8, my + 2.8), (92, 40, 50, 255), OUT, 1.4)
        else:
            el(d, (cx - 3.4, my - 1.6, cx + 3.4, my + 3.0), (92, 40, 50, 255), OUT, 1.4)
        el(d, (cx - 1.6, my + 1.2, cx + 1.6, my + 2.6), TONGUE)
    elif boca == 'lengua':
        ln(d, [(cx - 6.0, my), (cx + 6.0, my)], OUT, 2.0)
        pg(d, [(cx - 3.2, my + 0.6), (cx + 3.2, my + 0.6), (cx + 2.2, my + 8.6), (cx - 2.4, my + 8.6)], TONGUE, OUT, 1.4)
        ln(d, [(cx, my + 3.0), (cx, my + 7.2)], (196, 78, 98, 255), 1.0)
    elif boca == 'o':
        el(d, (cx - 3.0, my - 1.6, cx + 3.0, my + 3.8), (92, 40, 50, 255), OUT, 1.4)
    else:
        el(d, (cx - 4.6, my - 1.2, cx + 4.6, my + 5.4), (92, 40, 50, 255), OUT, 1.4)
        el(d, (cx - 2.2, my + 2.2, cx + 2.2, my + 4.8), TONGUE)

    # brazo izquierdo sujetando la cerbatana
    shx, shy = cx - 18, cy + 4
    # cerbatana (sale de la boca, hacia la izquierda)
    mx, my0 = cx - 11, cy - 2
    tipx, tipy = cerbatana(d, mx, my0, gunAng, 42, 7.0)
    # mano
    hx, hy = mx - 13, my0 + math.sin(math.radians(gunAng)) * -13 * 1.0
    el(d, (hx - 4.4, hy - 4.4, hx + 4.4, hy + 4.4), c_body, OUT, 1.8)
    el(d, (hx - 2.2, hy - 2.6, hx + 0.8, hy - 0.4), c_l)
    ln(d, [(shx, shy), (hx, hy)], OUT, 7.6)
    ln(d, [(shx, shy), (hx, hy)], c_body, 5.2)
    ln(d, [(shx + 1, shy - 1.2), (hx - 1, hy - 1.4)], c_l, 1.4)

    # fogonazo en la boca
    if flash:
        fx, fy = tipx - 2, tipy
        for k in range(6):
            a = k * math.pi / 3 + 0.3
            r0, r1 = 2.2, 6.5 + (idx % 2) * 1.5
            ln(d, [(fx + math.cos(a) * r0, fy + math.sin(a) * r0), (fx + math.cos(a) * r1, fy + math.sin(a) * r1)], FLASH, 1.8)
        el(d, (fx - 3, fy - 3, fx + 3, fy + 3), (255, 250, 220, 255), OUT, 1.0)

    # gotas de sudor
    if estado == 'rafaga' and sweat:
        el(d, (cx + 17, cy - 18, cx + 21, cy - 11), SWEAT, OUT, 0.9)
    if dots:
        for k in range(3):
            yy = cy - ry - 9 - ((idx * 1.2 + k * 2.5) % 5)
            el(d, (cx + 9 + k * 5.5, yy, cx + 12.5 + k * 5.5, yy + 3.5), (226, 218, 240, 220))

    # derrota: caída y desmayo (rotación progresiva del dibujo base + polvo/estrellas)
    if estado == 'derrota':
        # recortamos el lienzo y rotamos el personaje según el cuadro
        base_img = im.rotate([-12, -34, -58, -74, -78][idx], resample=Image.BICUBIC, center=(58 * S, 78 * S))
        im = Image.new("RGBA", (F * S, F * S), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        # polvo en el suelo
        for k in range(3 + idx):
            px = 26 + (k * 17 + idx * 9) % 54
            el(d, (px - 6, 88 - (k % 2) * 2, px + 6, 94 - (k % 2) * 2), DUST)
        im.alpha_composite(base_img)
        d = ImageDraw.Draw(im)
        # estrellas y dardos sueltos
        if idx >= 2:
            for k, (sx, sy, r) in enumerate([(24, 52, 4.6), (40, 36, 3.6), (70, 44, 4.0), (58, 26, 3.0)]):
                if k <= idx - 1:
                    estrella(d, sx + (idx - 2) * 3, sy - (idx - 2) * 1.5, r, giro=idx * 0.5 + k)
        if idx >= 1:
            # cerbatana rodando y dardos del carcaj volando
            if idx >= 2:
                ln(d, [(10, 86), (36, 80)], OUT, 6.5)
                ln(d, [(10, 86), (36, 80)], WOOD, 4.0)
                for k, (dx0, dy0, ang) in enumerate([(16, 74, -0.4), (82, 70, -0.2), (78, 56, -0.9)]):
                    if k <= idx - 1:
                        dardo_quiver(d, dx0, dy0, ang, 12, (ORANGE if k % 2 == 0 else ORANGE_L), ORANGE_L)

    return im.resize((F, F), Image.LANCZOS)


def dardo_frame(idx):
    im = Image.new("RGBA", (48 * S, 48 * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy = 24.0, 24.0
    col = (58, 108, 172, 255)
    col_l = (140, 194, 240, 255)
    grueso = idx in (3, 4, 5)
    if idx == 2:
        col, col_l = (228, 132, 66), (255, 190, 124)
    if idx == 1:
        col, col_l = (48, 130, 208), (124, 196, 240)
    if grueso:
        # El dardo escalón es claramente más grueso, con plumas naranjas y banda blanca.
        col, col_l = ORANGE, ORANGE_L
    if idx in (4, 5):
        # dardo clavado (en la pared) con polvillo; el 5 es el aviso
        el(d, (29, cy - 6, 43, cy + 6), (120, 80, 46, 255), OUT, 1.4)
        ln(d, [(32, cy - 2), (40, cy - 3)], (86, 54, 32, 255), 1.2)
        if idx == 5:
            el(d, (4, cy - 9, 44, cy + 9), None, (255, 226, 120, 230), 1.8)
    # dardo apuntando a la izquierda
    lw = 5.6 if grueso else 3.0
    if idx in (4, 5):
        x0, x1 = 37, 11
    else:
        x0, x1 = 38, 7
    # asta
    ln(d, [(x0, cy), (x1, cy)], OUT, lw + 2.8)
    ln(d, [(x0, cy), (x1, cy)], WOOD, lw)
    ln(d, [(x0 - 2, cy - lw * 0.24), (x1 + 2, cy - lw * 0.24)], WOOD_L, lw * 0.3)
    # punta metálica (más ancha en el dardo grueso)
    if grueso:
        pg(d, [(x1 - 6, cy), (x1 + 5, cy - 4.6), (x1 + 5, cy + 4.6)], (236, 242, 250, 255), OUT, 1.4)
        pg(d, [(x1 - 2, cy), (x1 + 4, cy - 2.4), (x1 + 4, cy + 2.4)], (176, 190, 210, 255))
    else:
        pg(d, [(x1 - 4, cy), (x1 + 3, cy - 3.0), (x1 + 3, cy + 3.0)], (232, 238, 248, 255), OUT, 1.2)
    # plumas (a la derecha)
    fl = 9.6 if grueso else 5.6
    for s in (-1, 1):
        pg(d, [(x0 - 7, cy), (x0 + 2, cy + s * fl), (x0 - 2, cy + s * 1.6)], col, OUT, 1.3)
        ln(d, [(x0 - 5, cy), (x0 + 0.5, cy + s * fl * 0.65)], col_l, 1.2)
    if grueso:
        # banda blanca en el asta, justo antes de las plumas naranjas
        ln(d, [(x0 - 11, cy - lw * 0.72), (x0 - 11, cy + lw * 0.72)], OUT, lw * 0.62)
        ln(d, [(x0 - 11, cy - lw * 0.62), (x0 - 11, cy + lw * 0.62)], WHITE_BAND, lw * 0.42)
        # pluma extra para dar una silueta distinta
        pg(d, [(x0 - 5, cy), (x0 + 1, cy - fl * 0.42), (x0 + 3, cy), (x0 + 1, cy + fl * 0.42)], col_l, OUT, 0.9)
    if idx == 3:
        ln(d, [(x1, cy), (x0, cy)], (255, 226, 150, 70), 1.0)
    return im.resize((48, 48), Image.LANCZOS)


# --- hojas ---
hoja = Image.new("RGBA", (COLS * F, ROWS * F), (0, 0, 0, 0))
filas = [
    ('guardia', 4), ('rafaga', 3), ('doble', 3), ('escalon', 2),
    ('sinAire', 4), ('recupera', 2), ('derrota', 5)
]
frames_por_fila = []
for r, (estado, n) in enumerate(filas):
    frs = []
    for c in range(n):
        fr = cap_frame(estado, c)
        hoja.paste(fr, (c * F, r * F))
        frs.append(fr)
    frames_por_fila.append(frs)
hoja.save(os.path.join(BASE, "jefe_capitan.png"))

dardos = [dardo_frame(i) for i in range(6)]
hoja_d = Image.new("RGBA", (48 * len(dardos), 48), (0, 0, 0, 0))
for i, fr in enumerate(dardos):
    hoja_d.paste(fr, (i * 48, 0))
hoja_d.save(os.path.join(BASE, "dardos_jefe.png"))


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
    esc = 1.6
    fw = int(F * esc)
    W = 30 + COLS * (fw + 8) + 10
    H = 70 + ROWS * (fw + 26) + 84
    pv = Image.new("RGB", (W, H), (30, 34, 52))
    d = ImageDraw.Draw(pv)
    fT = fuente(24); fL = fuente(12)
    t1 = "CAPITÁN CERBATANA - HOJA DE ANIMACIONES (Jefe 5)"
    d.text(((W - d.textlength(t1, font=fT)) / 2, 12), t1, font=fT, fill=(140, 230, 216))
    for r, (estado, n) in enumerate(filas):
        py = 56 + r * (fw + 26)
        for c in range(COLS):
            px = 20 + c * (fw + 8)
            d.rectangle([px, py, px + fw, py + fw], fill=(52, 58, 88), outline=(84, 92, 130))
            if c < n:
                big = frames_por_fila[r][c].resize((fw, fw), Image.LANCZOS)
                pv.paste(big, (px, py), big)
        d.text((22, py + fw + 4), f"fila {r}: {estado} ({n})", font=fL, fill=(220, 226, 244))
    yd = 56 + ROWS * (fw + 26) + 10
    d.text((20, yd), "dardos_jefe.png (6 x 48x48): normal, alto, bajo, escalón, clavado, clavado aviso", font=fL, fill=(220, 226, 244))
    for i, fr in enumerate(dardos):
        big = fr.resize((72, 72), Image.LANCZOS)
        px = 20 + i * 82
        d.rectangle([px, yd + 20, px + 72, yd + 92], fill=(52, 58, 88), outline=(84, 92, 130))
        pv.paste(big, (px, yd + 20), big)
    pv.save(os.path.join(BASE, "_preview_capitan.png"))


preview()
print("Capitán: jefe_capitan.png 480x672 | dardos_jefe.png 288x48 | _preview_capitan.png")
