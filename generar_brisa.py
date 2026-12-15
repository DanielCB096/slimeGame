"""Arte propio de Brisa, la murciélaga planeadora (protagonista del Mundo 2).

  - brisa.png : 10 cuadros de 48x48 en una fila (ancla en los pies: (24, 44)).
        frames 0-1 idle (respira, alas plegadas), 2-5 correr (alas medio abiertas, aleteo),
        6 salto (alas arriba), 7 caída (alas abiertas hacia arriba),
        8 planeo (alas extendidas del todo), 9 dash (alas barridas hacia atrás).
  - _preview_brisa.png : lámina de contacto.
"""
from PIL import Image, ImageDraw, ImageFont
import os, math

BASE = os.path.dirname(os.path.abspath(__file__))
S = 4
F = 48

OUT = (42, 24, 70, 255)
PUR_D = (82, 53, 127, 255)
PUR = (111, 74, 168, 255)
PUR_L = (142, 107, 208, 255)
BELLY = (186, 158, 232, 255)
BELLY_L = (214, 194, 246, 255)
EAR = (201, 166, 242, 255)
WING_D = (74, 46, 116, 255)
WING = (122, 84, 180, 255)
WING_L = (160, 126, 216, 255)
EYE_W = (252, 248, 240, 255)
PUPIL = (34, 22, 52, 255)
CHEEK = (238, 150, 196, 190)
FANG = (255, 250, 244, 255)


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
    wpx = int(round(w * S))
    P = sc(pts)
    d.line(P, fill=fill, width=wpx, joint='curve')
    r = wpx / 2.0
    for x, y in P:
        d.ellipse([x - r, y - r, x + r, y + r], fill=fill)


def ala(d, lx, ly, lado, modo, fase=0.0):
    """Ala de murciélago. (lx, ly) = hombro; lado = -1 izquierda / +1 derecha.
    modo: 'plegada', 'media', 'arriba', 'abierta', 'planeo', 'barrida'."""
    if modo == 'plegada':
        pts = [(0, 0), (9, 6), (11, 16), (6, 24), (2, 17), (-1, 12)]
    elif modo == 'media':
        ab = math.sin(fase * math.tau) * 3.0
        pts = [(0, 0), (10, -2 - ab), (15, 7), (13, 18), (6, 15), (0, 8)]
    elif modo == 'arriba':
        pts = [(0, 0), (5, -10), (12, -17), (16, -9), (11, 4), (3, 4)]
    elif modo == 'caida':
        pts = [(0, 0), (8, -8), (17, -9), (18, 2), (10, 9), (1, 6)]
    elif modo == 'planeo':
        ab = math.sin(fase * math.tau) * 1.6
        pts = [(0, 0), (10, -5 - ab), (20, -3 - ab * 0.5), (23, 3), (17, 7), (11, 5), (6, 9), (1, 6)]
    else:  # barrida
        pts = [(0, 0), (-9, 2), (-17, 9), (-13, 13), (-5, 9), (0, 7)]
    world = [(lx + lado * px, ly + py) for px, py in pts]
    # membrana con contorno
    pg(d, world, WING, OUT, 1.8)
    # interior más claro
    cx = sum(p[0] for p in world) / len(world)
    cy = sum(p[1] for p in world) / len(world)
    inner = [(p[0] + (cx - p[0]) * 0.22, p[1] + (cy - p[1]) * 0.22) for p in world]
    pg(d, inner, WING_L)
    # dedos del ala
    for k in (1, 2, 3):
        if k < len(world) - 1:
            ln(d, [world[0], world[k]], WING_D, 1.1)


def brisa_frame(idx):
    im = Image.new("RGBA", (F * S, F * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx = 24
    bob = 0
    modo_ala = 'plegada'
    fase = 0.0
    alas_arriba = False
    if idx in (0, 1):
        bob = 0.4 if idx == 1 else 0.0
        modo_ala = 'plegada'
    elif 2 <= idx <= 5:
        bob = -1.0 + (0.8 * math.sin((idx - 2) * math.pi * 0.5))
        modo_ala = 'media'; fase = (idx - 2) / 4.0
    elif idx == 6:
        bob = -1.0; modo_ala = 'arriba'; alas_arriba = True
    elif idx == 7:
        bob = 0.0; modo_ala = 'caida'; alas_arriba = True
    elif idx == 8:
        bob = 0.0; modo_ala = 'planeo'; fase = 0.05; alas_arriba = True
    else:
        bob = 0.0; modo_ala = 'barrida'

    cy = 29 + bob
    # alas detrás del cuerpo (primero)
    if modo_ala == 'barrida':
        ala(d, cx - 7, cy - 2, -1, modo_ala)
        ala(d, cx + 7, cy - 2, 1, modo_ala)
    else:
        ala(d, cx - 7, cy - 4, -1, modo_ala, fase)
        ala(d, cx + 7, cy - 4, 1, modo_ala, fase)
        if modo_ala in ('media',):
            # solaparemos un trozo delante para que el ala parezca batir
            ala(d, cx - 6, cy - 5, -1, 'media', fase + 0.5)
            ala(d, cx + 6, cy - 5, 1, 'media', fase + 0.5)

    # patitas
    for s in (-1, 1):
        el(d, (cx + s * 4 - 2.2, 40.6 + bob * 0.2, cx + s * 4 + 2.2, 44.4 + bob * 0.2), PUR_D, OUT, 1.3)

    # cuerpo
    el(d, (cx - 9, cy - 11, cx + 9, cy + 12), PUR, OUT, 2.2)
    # barriga
    el(d, (cx - 5.4, cy - 1, cx + 5.4, cy + 10.2), BELLY)
    el(d, (cx - 3.2, cy + 1, cx + 1.2, cy + 7.4), BELLY_L)
    # brillo
    el(d, (cx - 6.6, cy - 8.6, cx - 2.2, cy - 4.4), PUR_L)

    # orejas
    for s in (-1, 1):
        oy = bob
        if alas_arriba and idx in (6, 7, 8):
            oy -= 0.5
        pg(d, [(cx + s * 3.2, cy - 9 + oy), (cx + s * 6.2, cy - 17.5 + oy), (cx + s * 8.4, cy - 8.4 + oy)], PUR_D, OUT, 1.8)
        pg(d, [(cx + s * 4.8, cy - 9.6 + oy), (cx + s * 6.1, cy - 14.6 + oy), (cx + s * 7.2, cy - 9.2 + oy)], EAR)

    # cara: ojos grandes
    for s in (-1, 1):
        ex = cx + s * 3.9
        ey = cy - 2.4
        if idx == 8:
            # planeando: ojos decididos (más finos)
            el(d, (ex - 3.0, ey - 2.4, ex + 3.0, ey + 2.4), EYE_W, OUT, 1.4)
            el(d, (ex - 1.7 + s * 0.3, ey - 1.6, ex + 1.7 + s * 0.3, ey + 1.8), PUPIL)
            el(d, (ex - 1.2, ey - 1.2, ex - 0.2, ey - 0.2), (255, 255, 255, 255))
        elif idx == 9 or idx == 6:
            el(d, (ex - 3.0, ey - 3.0, ex + 3.0, ey + 3.0), EYE_W, OUT, 1.5)
            el(d, (ex - 1.7, ey - 1.9, ex + 1.7, ey + 1.9), PUPIL)
            el(d, (ex - 1.2, ey - 1.5, ex - 0.1, ey - 0.4), (255, 255, 255, 255))
        else:
            el(d, (ex - 3.1, ey - 3.2, ex + 3.1, ey + 3.2), EYE_W, OUT, 1.5)
            el(d, (ex - 1.8, ey - 1.9, ex + 1.8, ey + 1.9), PUPIL)
            el(d, (ex - 1.25, ey - 1.5, ex - 0.15, ey - 0.4), (255, 255, 255, 255))
    # mejillas
    el(d, (cx - 8.6, cy + 0.6, cx - 5.4, cy + 3.0), CHEEK)
    el(d, (cx + 5.4, cy + 0.6, cx + 8.6, cy + 3.0), CHEEK)
    # boquita con colmillos
    if idx == 8:
        ln(d, [(cx - 1.8, cy + 3.8), (cx + 1.8, cy + 3.8)], OUT, 1.4)
    elif idx in (6, 7):
        el(d, (cx - 1.9, cy + 2.6, cx + 1.9, cy + 6.2), (70, 34, 84, 255), OUT, 1.3)
    else:
        pts = [(cx - 2.4 + 4.8 * i / 6.0, cy + 4.0 + 1.1 * math.sin(i / 6.0 * math.pi)) for i in range(7)]
        ln(d, pts, OUT, 1.4)
    pg(d, [(cx - 1.7, cy + 4.4), (cx - 1.0, cy + 6.2), (cx - 0.3, cy + 4.4)], FANG, OUT, 0.8)
    pg(d, [(cx + 0.3, cy + 4.4), (cx + 1.0, cy + 6.2), (cx + 1.7, cy + 4.4)], FANG, OUT, 0.8)
    if idx == 9:
        # estela de velocidad del dash
        for k, (yy, l) in enumerate([(cy - 5, 7), (cy - 1, 9), (cy + 3, 6)]):
            ln(d, [(cx + 11 + k * 0.5, yy), (cx + 11 + l, yy)], (236, 228, 252, 210), 1.3)
    return im.resize((F, F), Image.LANCZOS)


frames = [brisa_frame(i) for i in range(10)]
hoja = Image.new("RGBA", (F * len(frames), F), (0, 0, 0, 0))
for i, fr in enumerate(frames):
    hoja.paste(fr, (i * F, 0))
hoja.save(os.path.join(BASE, "brisa.png"))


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
    etiquetas = ["idle 0", "idle 1", "correr 0", "correr 1", "correr 2", "correr 3", "salto", "caída", "planeo", "dash"]
    W, H = 20 + len(frames) * (fw + 8) + 20, 70 + fw + 56
    pv = Image.new("RGB", (W, H), (36, 42, 60))
    d = ImageDraw.Draw(pv)
    fT = fuente(26); fL = fuente(13)
    t1 = "BRISA (MURCIÉLAGA) - HOJA DE ANIMACIONES"
    d.text(((W - d.textlength(t1, font=fT)) / 2, 12), t1, font=fT, fill=(255, 224, 120))
    for i, fr in enumerate(frames):
        big = fr.resize((fw, fw), Image.LANCZOS)
        px = 20 + i * (fw + 8)
        py = 58
        # fondo de cuadro con cielo para ver el contorno
        d.rectangle([px, py, px + fw, py + fw], fill=(52, 60, 92), outline=(86, 98, 132))
        pv.paste(big, (px, py), big)
        d.text((px + (fw - d.textlength(etiquetas[i], font=fL)) / 2, py + fw + 8), etiquetas[i], font=fL, fill=(220, 228, 244))
    d.text((20, H - 22), "brisa.png 480x48 (10 cuadros de 48x48, ancla pies (24, 44))", font=fL, fill=(190, 200, 220))
    pv.save(os.path.join(BASE, "_preview_brisa.png"))


preview()
print("Brisa: brisa.png 480x48 | _preview_brisa.png")
