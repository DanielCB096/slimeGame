"""T1-02: tiles de pared con pinchos (48x48) para las arenas de jefes.

Mismo estilo pixel art y misma paleta que pinchos.png (generar_trampas.py):
viga de madera con pinchos dorados. El tile está pensado para la pared
izquierda (los pinchos apuntan a la derecha, hacia el centro de la arena);
para la pared derecha se voltea en horizontal al dibujar.

pared_pinchos.png: hoja de 2 cuadros de 48x48 (96x48).
  cuadro 0: normal (pinchos dorados con brillo fijo)
  cuadro 1: destello (líneas claras y chispa blanca)
Sin bordes arriba/abajo para poder apilar los tiles en vertical (arena 300..390).

Salidas: pared_pinchos.png, _preview_pared_pinchos.png
"""
from PIL import Image, ImageDraw
import os

BASE = os.path.dirname(os.path.abspath(__file__))
F = 48

# Paleta de pinchos.png (generar_trampas.py)
MADERA = (160, 104, 58, 255)
MADERA_OSC = (82, 48, 26, 255)
MADERA_CL = (206, 148, 92, 255)
DORADO = (206, 154, 66, 255)
DORADO_OSC = (126, 84, 34, 255)
DORADO_CL = (248, 214, 128, 255)
RANURA = (52, 30, 18, 255)
CHISPA = (255, 224, 102, 255)
BLANCO = (255, 250, 214, 255)
FONDO = (38, 44, 64, 255)


def viga(d):
    """Viga vertical de madera pegada al muro (x=2..15), sin borde arriba/abajo."""
    d.rectangle((2, 0, 15, 47), fill=MADERA)
    d.rectangle((2, 0, 3, 47), fill=MADERA_OSC)
    d.rectangle((14, 0, 15, 47), fill=MADERA_OSC)
    d.rectangle((5, 0, 6, 47), fill=MADERA_CL)
    d.rectangle((11, 0, 11, 47), fill=MADERA_OSC)
    # junta de tablones y clavos
    d.rectangle((4, 23, 13, 23), fill=MADERA_OSC)
    d.rectangle((4, 22, 8, 22), fill=MADERA_CL)
    for y in (6, 32):
        d.rectangle((7, y, 9, y + 2), fill=MADERA_OSC)
        d.point((7, y), fill=MADERA_CL)


def ranuras(d, piezas):
    for (cy, half) in piezas:
        d.rectangle((13, cy - half, 16, cy + half), fill=RANURA)


def pincho(d, cy, tip, half, destello=False):
    """Pincho horizontal: base en la viga (x=13), punta en x=tip."""
    base = 13
    pts = [(base, cy - half), (tip, cy), (base, cy + half)]
    d.polygon(pts, fill=DORADO)
    # mitad inferior en sombra
    d.polygon([(tip, cy), (base, cy + half), (base, cy + 1)], fill=DORADO_OSC)
    # filo superior iluminado
    d.line([(base + 3, cy - half + 3), (tip - 8, cy - 1)], fill=DORADO_CL)
    d.line(pts + [pts[0]], fill=MADERA_OSC)
    if destello:
        d.line([(base + 4, cy - half + 4), (tip - 10, cy)], fill=BLANCO)
        d.point((tip - 13, cy - 2), fill=BLANCO)


def frame(destello=False):
    im = Image.new("RGBA", (F, F), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    viga(d)
    # 3 pinchos por cuadro: el central más largo, como en pinchos.png
    piezas = [(10, 5), (24, 6), (38, 5)]
    ranuras(d, piezas)
    pincho(d, 10, 37, 5, destello)
    pincho(d, 24, 44, 6, destello)
    pincho(d, 38, 37, 5, destello)
    if destello:
        # chispa blanca sobre la punta central
        for (px, py, col) in [
            (42, 6, CHISPA), (41, 8, CHISPA), (42, 8, BLANCO), (43, 8, CHISPA), (42, 10, CHISPA),
            (27, 17, BLANCO), (20, 41, BLANCO), (44, 25, BLANCO)
        ]:
            d.point((px, py), fill=col)
    else:
        d.point((26, 20), fill=(255, 255, 255, 200))
    return im


def preview(frames, ruta):
    esc = 5
    W, H = 660, 330
    pv = Image.new("RGB", (W, H), FONDO)
    d = ImageDraw.Draw(pv)
    for i, f in enumerate(frames):
        grande = f.resize((F * esc, F * esc), Image.NEAREST)
        x0 = 18 + i * (F * esc + 24)
        # marco de casilla
        for yy in range(0, F * esc, 12):
            for xx in range(0, F * esc, 12):
                d.point((x0 + xx, 20 + yy), fill=(54, 62, 86))
        pv.paste(grande, (x0, 20), grande)
        d.rectangle((x0 - 1, 19, x0 + F * esc, 20 + F * esc), outline=(92, 104, 132))
    # a la derecha: tira apilada de 28x28 (2 tiles) en pared izquierda y derecha espejada
    tx = 18 + 2 * (F * esc + 24) + 6
    for lado in (0, 1):
        for k in range(2):
            t = frames[k % 2].resize((28, 28), Image.NEAREST)
            if lado == 1:
                t = t.transpose(Image.FLIP_LEFT_RIGHT)
            pv.paste(t, (tx + lado * 44, 24 + k * 28), t)
    d.text((tx, 92), "izq / der", fill=(210, 218, 236))
    d.text((tx, 108), "apilado", fill=(210, 218, 236))
    d.text((tx, 124), "2 tiles", fill=(210, 218, 236))
    d.text((18, 296), "pared_pinchos.png  ·  2 cuadros de 48x48  ·  estilo pinchos.png", fill=(210, 218, 236))
    pv.save(ruta)


frames = [frame(False), frame(True)]
hoja = Image.new("RGBA", (F * len(frames), F), (0, 0, 0, 0))
for i, f in enumerate(frames):
    hoja.paste(f, (i * F, 0))
hoja.save(os.path.join(BASE, "pared_pinchos.png"))
preview(frames, os.path.join(BASE, "_preview_pared_pinchos.png"))
print("pared_pinchos.png", hoja.size, "| _preview_pared_pinchos.png")
