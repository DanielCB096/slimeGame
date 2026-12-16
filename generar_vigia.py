"""Arte propio del Vigía con catapulta y su barril rodante (Mundo 3 · Nivel 2, El Interior de la Fortaleza).

  - vigia.png : 6 cuadros de 48x48 en una fila (ancla en los pies: (24, 44)).
        frames 0-1 reposo (slime pirata vigilando, catapulta armada en reposo),
        2-3 apunta (brazo atrás con barril cargado, chispa de aviso),
        4-5 lanza (brazo suelta el barril hacia delante con estela).
  - barril.png : 8 cuadros de 32x32 en una fila (barril visto de frente rodando; centro (16, 16)).
  - _preview_vigia.png : lámina de contacto.
"""
from PIL import Image, ImageDraw, ImageFont
import os, math

BASE = os.path.dirname(os.path.abspath(__file__))
S = 4
F = 48
FB = 32

OUT = (38, 24, 20, 255)
WOOD = (150, 104, 62, 255)
WOOD_D = (104, 68, 40, 255)
WOOD_L = (196, 148, 92, 255)
WOOD_LL = (226, 188, 132, 255)
METAL = (128, 138, 152, 255)
METAL_D = (78, 88, 104, 255)
METAL_L = (188, 198, 212, 255)
SLIME = (80, 186, 166, 255)
SLIME_D = (46, 132, 122, 255)
SLIME_L = (146, 226, 210, 255)
BELLY = (192, 238, 220, 255)
BANDANA = (214, 62, 62, 255)
BANDANA_D = (150, 36, 44, 255)
EYE_W = (252, 248, 240, 255)
PUPIL = (30, 24, 36, 255)
BRASS = (236, 188, 84, 255)
FLASH = (255, 232, 150, 255)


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


def rect(d, x0, y0, x1, y1, fill, outline=None, w=0):
    if outline:
        d.rectangle([x0 * S, y0 * S, x1 * S, y1 * S], fill=fill, outline=outline, width=int(round(w * S)))
    else:
        d.rectangle([x0 * S, y0 * S, x1 * S, y1 * S], fill=fill)


def barril_mini(d, cx, cy, r=4.2, ang=0.0):
    """Barril pequeño en miniatura (para la catapulta)."""
    el(d, (cx - r, cy - r, cx + r, cy + r), WOOD, OUT, 1.3)
    el(d, (cx - r * 0.58, cy - r * 0.58, cx + r * 0.58, cy + r * 0.58), WOOD_L)
    # flejes metálicos
    for dy in (-r * 0.55, r * 0.55):
        ln(d, [(cx - r * 0.82, cy + dy), (cx + r * 0.82, cy + dy)], METAL, 1.1)
    el(d, (cx - 0.8, cy - 0.8, cx + 0.8, cy + 0.8), WOOD_D)


def vigia_frame(idx):
    im = Image.new("RGBA", (F * S, F * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    estado = 'reposo' if idx < 2 else ('apunta' if idx < 4 else 'lanza')
    k = idx % 2
    bob = [0.0, -0.6][k] if estado != 'lanza' else [-0.8, 0.2][k]
    temblor = 0.0
    if estado == 'apunta':
        temblor = [-0.5, 0.5][k]

    # sombra en el suelo
    el(d, (8, 42.0, 41, 45.4), (24, 16, 12, 90))

    # ruedas y carro de madera
    for wx in (15.5, 32.5):
        el(d, (wx - 3.1, 41.2 - 3.1, wx + 3.1, 41.2 + 3.1), WOOD_D, OUT, 1.5)
        el(d, (wx - 1.4, 41.2 - 1.4, wx + 1.4, 41.2 + 1.4), METAL_L, OUT, 0.9)
    rect(d, 10.5, 35.4, 37.5, 39.6, WOOD, OUT, 1.8)
    rect(d, 10.5, 35.4, 37.5, 36.8, WOOD_L)
    for bx in (14.5, 31.5):
        rect(d, bx, 35.4, bx + 2.0, 39.6, METAL, OUT, 0.8)
    # tablones del carro
    ln(d, [(21, 36.4), (21, 39.4)], WOOD_D, 1.0)
    ln(d, [(27, 36.4), (27, 39.4)], WOOD_D, 1.0)

    # poste vertical de la catapulta
    pg(d, [(21.0, 35.4), (25.2, 35.4), (24.2, 21.0), (22.6, 21.0)], WOOD_D, OUT, 1.5)
    ln(d, [(23.0, 34.0), (23.6, 23.0)], WOOD, 1.4)

    # brazo de la catapulta: ángulo según estado (grados, 0 = derecha, negativo = arriba)
    if estado == 'reposo':
        ang = math.radians(-64 + k * 2)
    elif estado == 'apunta':
        ang = math.radians(-126 + temblor * 5)
    else:
        ang = math.radians(-34 + k * 14)

    pivx, pivy = 23.2, 24.0
    L = 14.5
    ex = pivx + math.cos(ang) * L
    ey = pivy + math.sin(ang) * L
    # brazo grueso de madera
    ln(d, [(pivx, pivy), (ex, ey)], OUT, 4.6)
    ln(d, [(pivx, pivy), (ex, ey)], WOOD, 2.8)
    ln(d, [(pivx + 1, pivy - 0.4), (ex, ey - 0.4)], WOOD_L, 0.9)
    # eje metálico
    el(d, (pivx - 2.4, pivy - 2.4, pivx + 2.4, pivy + 2.4), METAL, OUT, 1.4)
    el(d, (pivx - 1.0, pivy - 1.0, pivx + 1.0, pivy + 1.0), METAL_L)

    # cazoleta en la punta
    bx = ex + math.cos(ang) * 2.6
    by = ey + math.sin(ang) * 2.6
    el(d, (bx - 4.2, by - 3.5, bx + 4.2, by + 3.9), WOOD_D, OUT, 1.5)
    el(d, (bx - 2.8, by - 2.2, bx + 2.8, by + 2.4), WOOD, None)
    if estado == 'apunta':
        barril_mini(d, bx, by - 0.4, 3.4)
        # chispa de aviso parpadeando
        rr = 1.5 + k * 0.9
        el(d, (bx - rr, by - 7.5 - rr, bx + rr, by - 7.5 + rr), FLASH, None)
        ln(d, [(bx, by - 11.5), (bx, by - 9.6)], FLASH, 1.2)
    elif estado == 'reposo':
        # barril asomando en la cazoleta
        barril_mini(d, bx, by - 0.2, 3.0)
    else:
        # barril recién lanzado hacia la derecha y estela
        fx = [40.2, 42.0][k]
        fy = [20.4, 22.6][k]
        barril_mini(d, fx, fy, 3.5)
        if k == 0:
            ln(d, [(34.6, 23.6), (37.6, 22.4)], FLASH, 1.4)
        else:
            ln(d, [(32.5, 24.8), (37.0, 23.0)], FLASH, 1.4)
            ln(d, [(33.5, 27.6), (37.5, 26.2)], (255, 240, 190, 210), 1.1)
            el(d, (37.2, 19.0, 39.6, 21.4), (255, 240, 190, 190))

    # --- slime pirata operario a la izquierda del carro ---
    sx = 16.2 + (temblor * 0.6 if estado == 'apunta' else 0.0)
    sy = 28.3 + bob
    if estado == 'lanza':
        sx += 0.6 * k
    el(d, (sx - 7.2, sy - 6.6, sx + 7.2, sy + 6.4), SLIME, OUT, 1.9)
    el(d, (sx - 4.6, sy + 0.4, sx + 4.6, sy + 5.8), BELLY, None)
    el(d, (sx - 5.2, sy - 5.2, sx - 1.8, sy - 2.6), SLIME_L, None)
    # pañuelo rojo pirata
    pg(d, [(sx - 7.2, sy - 2.4), (sx + 7.2, sy - 3.0), (sx + 2.0, sy - 6.6), (sx - 3.4, sy - 6.2)], BANDANA, OUT, 1.4)
    ln(d, [(sx - 6.4, sy - 4.2), (sx - 9.8, sy - 3.0)], BANDANA_D, 1.8)
    ln(d, [(sx - 6.2, sy - 3.6), (sx - 9.4, sy - 1.2)], BANDANA, 1.6)
    el(d, (sx - 1.2, sy - 4.9, sx + 1.2, sy - 2.7), BRASS, None)
    # ojos
    for ox, flip in ((-2.7, 0), (2.7, 0)):
        el(d, (sx + ox - 2.0, sy - 1.3, sx + ox + 2.0, sy + 2.7), EYE_W, OUT, 1.1)
        lx = 0.5 if estado != 'apunta' else -0.9
        ly = 0.2 if estado == 'reposo' else (-0.2 if estado == 'apunta' else 0.6)
        el(d, (sx + ox - 1.0 + lx, sy + 0.3 + ly - 1.0, sx + ox + 1.0 + lx, sy + 0.3 + ly + 1.0), PUPIL, None)
        el(d, (sx + ox - 0.7 + lx, sy - 0.2 + ly, sx + ox - 0.1 + lx, sy + 0.4 + ly), (255, 255, 255, 255), None)
    # cejitas decididas
    if estado == 'apunta':
        ln(d, [(sx - 4.6, sy - 2.0), (sx - 1.4, sy - 1.0)], OUT, 1.2)
        ln(d, [(sx + 1.4, sy - 1.0), (sx + 4.6, sy - 2.0)], OUT, 1.2)
        # gotita de esfuerzo
        el(d, (sx + 6.6, sy - 4.6, sx + 8.2, sy - 2.2), (150, 220, 250, 255), OUT, 0.7)
    elif estado == 'lanza':
        ln(d, [(sx - 4.4, sy - 1.4), (sx - 1.6, sy - 2.0)], OUT, 1.2)
        ln(d, [(sx + 1.6, sy - 2.0), (sx + 4.4, sy - 1.4)], OUT, 1.2)
    # boquita
    if estado == 'lanza':
        el(d, (sx - 1.4, sy + 3.2, sx + 1.4, sy + 5.4), (70, 34, 40, 255), OUT, 1.0)
    else:
        ln(d, [(sx - 2.2, sy + 3.8), (sx - 1.0, sy + 4.5), (sx + 1.0, sy + 4.5), (sx + 2.2, sy + 3.8)], OUT, 1.2)
    # bracito tirando de la palanca / cuerda
    if estado == 'apunta':
        ln(d, [(sx + 5.6, sy + 1.6), (pivx - 1.6, pivy + 4.4)], OUT, 2.6)
        ln(d, [(sx + 5.6, sy + 1.6), (pivx - 1.6, pivy + 4.4)], SLIME_L, 1.2)
    elif estado == 'lanza':
        ln(d, [(sx + 5.8, sy + 0.4), (sx + 10.0, sy - 1.6)], OUT, 2.6)
        ln(d, [(sx + 5.8, sy + 0.4), (sx + 10.0, sy - 1.6)], SLIME_L, 1.2)
    else:
        ln(d, [(sx + 5.6, sy + 2.0), (sx + 8.6, sy + 3.8)], OUT, 2.4)
        ln(d, [(sx + 5.6, sy + 2.0), (sx + 8.6, sy + 3.8)], SLIME_L, 1.1)

    return im.resize((F, F), Image.LANCZOS)


def barril_frame_base():
    size = FB * S
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = FB / 2
    r = 11.0

    def E(rad, fill, outline=None, w=0):
        d.ellipse([(c - rad) * S, (c - rad) * S, (c + rad) * S, (c + rad) * S],
                  fill=fill, outline=outline, width=int(round(w * S)) if outline else 0)

    # borde y aro metálico exterior
    E(r, WOOD_D, OUT, 2.0)
    E(r - 1.1, METAL_D)
    E(r - 1.9, WOOD)
    # duelas radiales (tablones)
    n = 10
    for i in range(n):
        a0 = i * 2 * math.pi / n
        a1 = (i + 1) * 2 * math.pi / n
        col = WOOD_L if i % 2 == 0 else WOOD
        pts = [(c, c)]
        for a in (a0, (a0 + a1) / 2, a1):
            rr = r - 1.9 if a in (a0, a1) else r - 2.3
            pts.append((c + math.cos(a) * rr, c + math.sin(a) * rr))
        d.polygon(sc(pts), fill=col)
    for i in range(n):
        a = i * 2 * math.pi / n
        ln(d, [(c + math.cos(a) * 2.6, c + math.sin(a) * 2.6), (c + math.cos(a) * (r - 1.9), c + math.sin(a) * (r - 1.9))], WOOD_D, 0.9)
    # aro interior y tapa
    E(6.0, METAL, OUT, 1.2)
    E(4.8, WOOD_L, OUT, 1.1)
    ln(d, [(c - 3.4, c - 1.6), (c + 3.4, c - 1.6)], WOOD, 1.0)
    ln(d, [(c - 3.0, c + 1.6), (c + 3.0, c + 1.6)], WOOD, 1.0)
    # remache central
    E(1.5, METAL_D, OUT, 0.8)
    E(0.7, METAL_L)
    # brillo
    d.arc([(c - 8.4) * S, (c - 8.4) * S, (c + 8.4) * S, (c + 8.4) * S], 205, 255, fill=WOOD_LL, width=int(1.4 * S))
    return im.resize((FB, FB), Image.LANCZOS)


def barril_frames():
    base = barril_frame_base()
    grande = barril_frame_base().resize((FB * S, FB * S), Image.LANCZOS)
    frames = []
    for i in range(8):
        rot = grande.rotate(-45 * i, resample=Image.BICUBIC, center=(FB * S / 2, FB * S / 2))
        frames.append(rot.resize((FB, FB), Image.LANCZOS))
    return frames


vframes = [vigia_frame(i) for i in range(6)]
hoja = Image.new("RGBA", (F * len(vframes), F), (0, 0, 0, 0))
for i, fr in enumerate(vframes):
    hoja.paste(fr, (i * F, 0))
hoja.save(os.path.join(BASE, "vigia.png"))

bframes = barril_frames()
bhoja = Image.new("RGBA", (FB * len(bframes), FB), (0, 0, 0, 0))
for i, fr in enumerate(bframes):
    bhoja.paste(fr, (i * FB, 0))
bhoja.save(os.path.join(BASE, "barril.png"))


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
    bw = FB * esc
    etiquetas = ["reposo 0", "reposo 1", "apunta 0", "apunta 1", "lanza 0", "lanza 1"]
    etiquetasB = ["giro 0", "giro 1", "giro 2", "giro 3", "giro 4", "giro 5", "giro 6", "giro 7"]
    W = 20 + max(len(vframes) * (fw + 8), len(bframes) * (bw + 8)) + 20
    H = 70 + fw + 56 + 70 + bw + 70
    pv = Image.new("RGB", (W, H), (32, 28, 42))
    d = ImageDraw.Draw(pv)
    fT = fuente(26); fL = fuente(13)
    t1 = "VIGÍA CON CATAPULTA Y BARRIL - HOJAS DE ANIMACIÓN"
    d.text(((W - d.textlength(t1, font=fT)) / 2, 12), t1, font=fT, fill=(255, 210, 150))
    for i, fr in enumerate(vframes):
        big = fr.resize((fw, fw), Image.LANCZOS)
        px = 20 + i * (fw + 8)
        py = 58
        d.rectangle([px, py, px + fw, py + fw], fill=(58, 46, 66), outline=(98, 80, 108))
        pv.paste(big, (px, py), big)
        d.text((px + (fw - d.textlength(etiquetas[i], font=fL)) / 2, py + fw + 8), etiquetas[i], font=fL, fill=(228, 220, 236))
    d.text((20, 58 + fw + 34), "vigia.png 288x48 (6 cuadros de 48x48, ancla pies (24, 44))", font=fL, fill=(198, 190, 214))
    y2 = 58 + fw + 62
    t2 = "BARRIL RODANTE (8 cuadros de 32x32)"
    d.text((20, y2), t2, font=fT, fill=(236, 196, 140))
    pyb = y2 + 40
    for i, fr in enumerate(bframes):
        big = fr.resize((bw, bw), Image.LANCZOS)
        px = 20 + i * (bw + 8)
        d.rectangle([px, pyb, px + bw, pyb + bw], fill=(58, 46, 66), outline=(98, 80, 108))
        pv.paste(big, (px, pyb), big)
    d.text((20, pyb + bw + 8), "barril.png 256x32 (8 cuadros de 32x32, centro (16, 16))", font=fL, fill=(198, 190, 214))
    pv.save(os.path.join(BASE, "_preview_vigia.png"))


preview()
print("Vigía: vigia.png 288x48 | barril.png 256x32 | _preview_vigia.png")
