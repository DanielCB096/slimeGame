"""Genera las estrellas coleccionables (32x32, 6 frames) y la estrella grande secreta (48x48, 4 frames).

Salidas: estrella.png, estrella_grande.png, _preview_estrella.png, _preview_estrella_grande.png
"""
from PIL import Image, ImageDraw
import math, os

BASE = os.path.dirname(os.path.abspath(__file__))
ORO = (255, 210, 62, 255)
ORO_OSC = (224, 150, 22, 255)
ORO_BRILLO = (255, 244, 168, 255)
BORDE = (150, 86, 16, 255)
BLANCO = (255, 255, 255, 240)


def punto(cx, cy, r, i=0.45, rot=-90):
    pts = []
    for k in range(10):
        ang = math.radians(rot + k * 36)
        rad = r if k % 2 == 0 else r * i
        pts.append((cx + math.cos(ang) * rad, cy + math.sin(ang) * rad))
    return pts


def destello(d, x, y, r, alfa=220):
    if r <= 0:
        return
    col = (255, 255, 235, alfa)
    d.line([(x - r, y), (x + r, y)], fill=col)
    d.line([(x, y - r), (x, y + r)], fill=col)
    if r >= 2:
        d.point((x, y), fill=BLANCO)


def estrella_frame(f, tam=32, r=12):
    im = Image.new("RGBA", (tam, tam), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx = cy = tam / 2
    d.polygon(punto(cx, cy, r), fill=BORDE)
    d.polygon(punto(cx, cy, r - 2), fill=ORO_OSC)
    d.polygon(punto(cx - 0.6, cy - 0.6, r - 3.4), fill=ORO)
    # faceta iluminada arriba-izquierda
    d.polygon([(cx, cy - r + 4), (cx - r + 5, cy - 1), (cx - 2, cy - 2), (cx - 1, cy + 2)], fill=ORO_BRILLO)
    d.line([(cx, cy - r + 5), (cx, cy + r - 5)], fill=ORO_OSC)
    # destellos animados alrededor
    if tam == 32:
        pos = [(3, 5, 1), (28, 7, 2), (27, 27, 3), (4, 26, 4)]
    else:
        pos = [(5, 7, 3), (42, 10, 4), (41, 41, 5), (6, 40, 6), (24, 2, 2)]
    for x, y, fase in pos:
        p = (f + fase) % 6 if tam == 32 else (f + fase) % 4
        r_dest = 2 if p in (2, 3) else 1 if p in (1, 4) else 0
        if tam == 32:
            destello(d, x, y, r_dest, 230)
        else:
            destello(d, x, y, r_dest + 1 if p in (2, 3) else r_dest, 240)
    return im


def hoja(tam, frames, nombre, escala=5):
    hoja = Image.new("RGBA", (tam * len(frames), tam), (0, 0, 0, 0))
    for i, fr in enumerate(frames):
        hoja.paste(fr, (i * tam, 0))
    hoja.save(os.path.join(BASE, nombre + ".png"))
    prev = Image.new("RGBA", (tam * len(frames) * escala, tam * escala), (143, 199, 232, 255))
    for i, fr in enumerate(frames):
        prev.alpha_composite(fr.resize((tam * escala, tam * escala), Image.NEAREST), (i * tam * escala, 0))
    prev.save(os.path.join(BASE, "_preview_" + nombre + ".png"))
    print(nombre + ".png", hoja.size, "frames", len(frames))


hoja(32, [estrella_frame(i, 32, 12) for i in range(6)], "estrella")
hoja(48, [estrella_frame(i, 48, 19) for i in range(4)], "estrella_grande", 4)
