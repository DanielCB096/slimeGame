"""Genera la hoja de sprites del slime protagonista (48x48, 9 frames, 10 paletas).

Frames (columnas): 0-1 idle, 2-5 correr, 6 salto, 7 caída, 8 dash.
Filas (paletas, en el mismo orden que PALETAS en escena.js):
Verde, Azul, Rosa, Naranja, Morado, Rojo, Amarillo, Turquesa, Blanco, Negro.
Slime con contorno grueso morado oscuro, ojos grandes con brillos,
boca abierta con lengua rosada, manchas de luz y destellos.
Salida: slime.png (432x480) y _preview_slime.png (ampliada).
"""
from PIL import Image, ImageDraw
import os

BASE = os.path.dirname(os.path.abspath(__file__))
F = 48
OUTLINE = (36, 22, 54, 255)
VERDE = (127, 201, 74, 255)
VERDE_OSC = (94, 165, 56, 255)
VERDE_CLARO = (185, 229, 154, 255)
BRILLO = (228, 246, 210, 255)
OJO = (255, 253, 248, 255)
LENGUA = (238, 118, 114, 255)
BOCA = (74, 26, 44, 255)
DESTELLO = (255, 255, 255, 235)

PALETAS = [
    ("Verde", (127, 201, 74), (94, 165, 56), (185, 229, 154), (228, 246, 210)),
    ("Azul", (74, 166, 224), (52, 124, 180), (156, 214, 245), (220, 242, 255)),
    ("Rosa", (235, 120, 170), (190, 80, 130), (250, 184, 214), (255, 228, 240)),
    ("Naranja", (245, 145, 52), (200, 102, 30), (255, 196, 130), (255, 235, 205)),
    ("Morado", (164, 112, 224), (120, 76, 178), (208, 174, 246), (238, 224, 255)),
    ("Rojo", (232, 78, 72), (176, 48, 48), (255, 150, 140), (255, 220, 215)),
    ("Amarillo", (240, 208, 64), (196, 160, 36), (255, 232, 140), (255, 246, 210)),
    ("Turquesa", (64, 204, 190), (40, 148, 138), (150, 236, 226), (215, 250, 246)),
    ("Blanco", (232, 236, 244), (186, 194, 212), (248, 250, 255), (255, 255, 255)),
    ("Negro", (62, 66, 82), (42, 45, 58), (140, 148, 170), (228, 232, 244)),
]


def con_alfa(color, alfa):
    return (color[0], color[1], color[2], alfa)


def nuevo(sombra=True):
    im = Image.new("RGBA", (F, F), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if sombra:
        d.ellipse((11, 42, 37, 46), fill=(30, 60, 45, 90))
    return im, d


def cuerpo(d, oscuro, verde, lob_osc, lob_verde, luz=True):
    """Dibuja silueta oscura, relleno verde, lóbulos de los pies y sombra interior."""
    for b in oscuro:
        d.ellipse(b, fill=OUTLINE)
    for b in lob_osc:
        d.ellipse(b, fill=OUTLINE)
    x0, y0, x1, y1 = verde
    d.ellipse(verde, fill=VERDE)
    d.arc((x0 + 2, y0 + 2, x1 - 2, y1 - 2), 85, 195, fill=VERDE_OSC, width=3)
    for b in lob_verde:
        d.ellipse(b, fill=VERDE_OSC)
    if luz:
        # mancha de luz arriba a la derecha y brillo interior
        d.ellipse((x1 - 12, y0 + 3, x1 - 4, y0 + 9), fill=VERDE_CLARO)
        d.ellipse((x1 - 10, y0 + 4, x1 - 6, y0 + 6), fill=BRILLO)


def brillos_pies(d, boxes):
    for b in boxes:
        d.ellipse(b, fill=VERDE_CLARO)


def ojo(d, cx, cy, look=(0, 0), r=5):
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=OJO)
    px, py = cx + look[0], cy + look[1]
    d.ellipse((px - 3, py - 3, px + 3, py + 3), fill=OUTLINE)
    # brillo grande arriba a la derecha y puntito abajo a la izquierda
    d.ellipse((px + 1, py - 3, px + 2, py - 2), fill=DESTELLO)
    d.point((px - 2, py + 1), fill=DESTELLO)


def boca_sonrisa(d, cx, cy, abierta=True):
    if abierta:
        d.ellipse((cx - 4, cy - 2, cx + 4, cy + 5), fill=OUTLINE)
        d.ellipse((cx - 3, cy + 1, cx + 3, cy + 4), fill=LENGUA)
        d.point((cx - 2, cy + 1), fill=BOCA)
        d.point((cx + 2, cy + 1), fill=BOCA)
    else:
        d.arc((cx - 4, cy - 3, cx + 4, cy + 4), 20, 160, fill=OUTLINE, width=2)


def boca_sorpresa(d, cx, cy, r=3):
    d.ellipse((cx - r, cy - r, cx + r, cy + r + 1), fill=OUTLINE)
    d.ellipse((cx - r + 1, cy + 1, cx + r - 1, cy + r), fill=LENGUA)


def destello(d, x, y, tam=2):
    # estrella de cuatro puntas
    d.line([(x - tam, y), (x + tam, y)], fill=DESTELLO)
    d.line([(x, y - tam), (x, y + tam)], fill=DESTELLO)
    d.point((x, y), fill=DESTELLO)


# --- frames ---
def idle(dy=0):
    im, d = nuevo()
    cuerpo(d,
           [(6, 9 + dy, 42, 46), ],
           (9, 12 + dy, 39, 42),
           [(3, 34, 17, 47), (31, 34, 45, 47), (14, 38, 34, 47)],
           [(6, 36, 15, 44), (34, 36, 42, 44), (17, 40, 31, 44)])
    brillos_pies(d, [(9, 39, 13, 42), (36, 39, 40, 42)])
    ojo(d, 17, 22 + dy, look=(0, 0))
    ojo(d, 31, 21 + dy, look=(0, 0))
    boca_sonrisa(d, 24, 31 + dy)
    destello(d, 9, 9, 2)
    d.point((40, 12), fill=DESTELLO)
    return im


def correr(k):
    # 4 frames de ciclo con rebote y líneas de velocidad
    im, d = nuevo()
    bob = [0, 1, 0, -1][k]
    dx = [0, 1, 0, -1][k] * 0 + [0, 1, 0, -1][k]
    cuerpo(d,
           [(6 + dx, 9 + bob, 42 + dx, 46)],
           (9 + dx, 12 + bob, 39 + dx, 42),
           [(3 + dx, 34, 17 + dx, 47), (31 + dx, 34, 45 + dx, 47), (14 + dx, 38, 34 + dx, 47)],
           [(6 + dx, 36, 15 + dx, 44), (34 + dx, 36, 42 + dx, 44), (17 + dx, 40, 31 + dx, 44)])
    brillos_pies(d, [(9 + dx, 39, 13 + dx, 42), (36 + dx, 39, 40 + dx, 42)])
    ojo(d, 17 + dx, 22 + bob, look=(1, 0))
    ojo(d, 31 + dx, 21 + bob, look=(1, 0))
    boca_sonrisa(d, 24 + dx, 31 + bob)
    # estelas de velocidad a la izquierda
    for i, (ly, largo) in enumerate([(20, 5), (28, 7), (35, 4)]):
        if (k + i) % 2 == 0:
            d.line([(1, ly + bob), (1 + largo, ly + bob)], fill=con_alfa(BRILLO, 170), width=2)
    # polvillo en los pies
    if k % 2 == 1:
        d.point((2, 44), fill=(255, 255, 255, 160))
        d.point((5, 42), fill=(255, 255, 255, 120))
    return im


def salto():
    im, d = nuevo(sombra=True)
    d.ellipse((14, 41, 34, 46), fill=(30, 60, 45, 70))
    cuerpo(d,
           [(11, 4, 37, 45)],
           (14, 7, 34, 41),
           [(9, 35, 21, 46), (27, 35, 39, 46)],
           [(12, 37, 19, 43), (29, 37, 36, 43)])
    brillos_pies(d, [(13, 39, 16, 42), (32, 39, 35, 42)])
    ojo(d, 19, 18, look=(-1, -1), r=4)
    ojo(d, 29, 18, look=(-1, -1), r=4)
    boca_sorpresa(d, 24, 27, 3)
    destello(d, 10, 14, 2)
    return im


def caida():
    im, d = nuevo(sombra=False)
    cuerpo(d,
           [(3, 16, 45, 46)],
           (6, 19, 42, 42),
           [(1, 36, 17, 47), (31, 36, 47, 47), (12, 39, 36, 47)],
           [(5, 38, 15, 44), (33, 38, 43, 44), (16, 41, 32, 44)])
    brillos_pies(d, [(8, 40, 12, 43), (36, 40, 40, 43)])
    ojo(d, 16, 26, look=(0, 1), r=5)
    ojo(d, 32, 26, look=(0, 1), r=5)
    boca_sorpresa(d, 24, 35, 4)
    return im


def dash():
    im, d = nuevo(sombra=False)
    # estelas horizontales detrás
    for ly, x0, x1 in [(18, 1, 9), (26, 0, 11), (34, 2, 10)]:
        d.line([(x0, ly), (x1, ly)], fill=con_alfa(VERDE_CLARO, 190), width=2)
        d.line([(x0 + 2, ly + 3), (x0 + 6, ly + 3)], fill=con_alfa(BRILLO, 150), width=1)
    cuerpo(d,
           [(12, 13, 46, 44)],
           (15, 16, 42, 40),
           [(10, 34, 21, 45), (33, 34, 46, 45)],
           [(13, 36, 19, 42), (35, 36, 43, 42)])
    brillos_pies(d, [(15, 38, 18, 41), (37, 38, 40, 41)])
    # ojos decididos mirando a la derecha
    d.ellipse((18, 19, 26, 27), fill=OJO)
    d.ellipse((28, 19, 36, 27), fill=OJO)
    for cx in (23, 33):
        d.ellipse((cx - 2, 21, cx + 2, 26), fill=OUTLINE)
        d.point((cx + 1, 22), fill=DESTELLO)
    d.line([(18, 18), (24, 20)], fill=OUTLINE, width=2)
    d.line([(36, 18), (30, 20)], fill=OUTLINE, width=2)
    boca_sonrisa(d, 28, 31)
    return im


def pintar(paleta):
    """Pinta los 9 frames de una paleta reutilizando los globals de color."""
    global VERDE, VERDE_OSC, VERDE_CLARO, BRILLO
    _, VERDE, VERDE_OSC, VERDE_CLARO, BRILLO = paleta
    return [
        idle(0), idle(1),
        correr(0), correr(1), correr(2), correr(3),
        salto(), caida(), dash()
    ]


filas = [pintar(p) for p in PALETAS]

hoja = Image.new("RGBA", (F * 9, F * len(filas)), (0, 0, 0, 0))
for r, frames in enumerate(filas):
    for i, fr in enumerate(frames):
        hoja.paste(fr, (i * F, r * F))
hoja.save(os.path.join(BASE, "slime.png"))

escala = 3
prev = Image.new("RGBA", (F * 9 * escala, F * len(filas) * escala), (236, 240, 246, 255))
for r, frames in enumerate(filas):
    for i, fr in enumerate(frames):
        prev.alpha_composite(fr.resize((F * escala, F * escala), Image.NEAREST), (i * F * escala, r * F * escala))
prev.save(os.path.join(BASE, "_preview_slime.png"))
print("slime.png", hoja.size, "filas", len(filas), "frames por fila", 9)
