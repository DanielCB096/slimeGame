"""Genera bloques estilo Minecraft (32x32) para el escenario.

Salida: bloques.png (6 tiles: cesped, tierra, piedra, madera, tronco, hojas)
"""
from PIL import Image
import random, os

BASE = os.path.dirname(os.path.abspath(__file__))
S = 32
rnd = random.Random(7)


def tile(paleta, base, ruido=0.35, filas=None):
    im = Image.new("RGBA", (S, S))
    px = im.load()
    for y in range(S):
        for x in range(S):
            r = rnd.random()
            c = base
            if r < ruido * 0.5:
                c = paleta[0]
            elif r < ruido:
                c = paleta[1]
            elif r > 1 - ruido * 0.35:
                c = paleta[2]
            px[x, y] = c + (255,)
    return im


def cesped():
    im = tile([(86, 60, 40), (118, 84, 56), (140, 104, 68)], (104, 74, 48))
    px = im.load()
    for x in range(S):
        alto = 5 + rnd.randint(0, 2)
        for y in range(alto):
            c = [(96, 160, 60), (120, 186, 74), (72, 132, 48)][rnd.randint(0, 2)]
            px[x, y] = c + (255,)
    return im


def piedra():
    im = tile([(104, 104, 110), (128, 128, 134), (156, 156, 162)], (120, 120, 126), 0.4)
    px = im.load()
    for _ in range(5):
        x, y = rnd.randint(2, 24), rnd.randint(2, 26)
        for i in range(rnd.randint(3, 6)):
            if x + i < S:
                px[x + i, y] = (92, 92, 98, 255)
    return im


def madera():
    im = tile([(150, 104, 56), (170, 120, 68), (190, 140, 84)], (160, 112, 62), 0.3)
    px = im.load()
    for y in (0, 15, 16, 31):
        for x in range(S):
            px[x, y] = (110, 74, 40, 255)
    for x in (15, 16):
        for y in range(S):
            px[x, y] = (130, 90, 50, 255)
    return im


def tronco():
    im = tile([(88, 62, 40), (108, 78, 50), (128, 94, 62)], (98, 70, 44), 0.25)
    px = im.load()
    for x in (4, 11, 19, 27):
        for y in range(S):
            if rnd.random() < 0.8:
                px[x, y] = (72, 50, 32, 255)
    return im


def hojas():
    im = tile([(44, 96, 44), (60, 124, 54), (84, 150, 68)], (52, 110, 50), 0.45)
    px = im.load()
    for _ in range(10):
        for i in range(rnd.randint(2, 4)):
            x, y = rnd.randint(0, 30), rnd.randint(0, 31)
            if x + i < S:
                px[x + i, y] = (34, 72, 36, 255)
    return im


tiles = [cesped(), tile([(86, 60, 40), (118, 84, 56), (140, 104, 68)], (104, 74, 48), 0.4),
         piedra(), madera(), tronco(), hojas()]
hoja = Image.new("RGBA", (S * len(tiles), S))
for i, t in enumerate(tiles):
    hoja.paste(t, (i * S, 0))
hoja.save(os.path.join(BASE, "bloques.png"))

escala = 6
prev = Image.new("RGBA", (S * len(tiles) * escala, S * escala), (143, 199, 232, 255))
for i, t in enumerate(tiles):
    prev.alpha_composite(t.resize((S * escala, S * escala), Image.NEAREST), (i * S * escala, 0))
prev.save(os.path.join(BASE, "_preview_bloques.png"))
print("bloques.png", hoja.size)
