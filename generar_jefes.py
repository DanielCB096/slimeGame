"""Arte de los jefes (T0-06, primer lote): Rey Lancero y piezas de arena de castillo.

Salida:
  jefe_lancero.png     96x96  (Rey Lancero: cuadrado rojo, corona, capa y lanza)
  arena_castillo.png   192x32 (6 tiles de 32x32: ladrillo, columna, antorcha, estandarte, pinchos, suelo)
  _preview_jefes.png   vista ampliada de todo
"""
from PIL import Image, ImageDraw
import os, random

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = (60, 24, 28, 255)
RED = (214, 60, 60, 255)
RED_D = (168, 40, 44, 255)
RED_L = (240, 96, 88, 255)
GOLD = (242, 197, 61, 255)
GOLD_D = (188, 138, 30, 255)
GOLD_L = (255, 233, 130, 255)
CAPE = (120, 28, 36, 255)
CAPE_D = (84, 18, 26, 255)
STEEL = (158, 168, 182, 255)
STEEL_D = (104, 114, 130, 255)
STEEL_L = (206, 214, 224, 255)
WOOD = (122, 80, 44, 255)
STONE = (108, 108, 118, 255)


def jefe_lancero():
    im = Image.new("RGBA", (96, 96), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # capa al viento a la izquierda
    d.polygon([(20, 34), (4, 40), (10, 50), (2, 58), (14, 62), (8, 72), (26, 70)], fill=CAPE, outline=OUT)
    d.line([(16, 42), (8, 46)], fill=CAPE_D)
    # cuerpo cuadrado rojo
    d.rectangle((22, 30, 78, 86), fill=RED, outline=OUT, width=3)
    d.rectangle((27, 35, 73, 41), fill=RED_L)
    d.rectangle((27, 78, 73, 82), fill=RED_D)
    # ojos y cejas enfadadas
    for ox in (36, 56):
        d.rectangle((ox, 46, ox + 12, 56), fill=(250, 250, 245, 255), outline=OUT)
        d.rectangle((ox + (7 if ox < 50 else 2), 49, ox + (11 if ox < 50 else 6), 55), fill=OUT)
    d.line([(34, 52), (40, 44)], fill=OUT, width=3)
    d.line([(66, 52), (60, 44)], fill=OUT, width=3)
    # boca
    d.rectangle((44, 66, 58, 72), fill=OUT)
    d.rectangle((47, 68, 55, 70), fill=(250, 250, 245, 255))
    # pies
    d.rectangle((28, 86, 42, 92), fill=OUT)
    d.rectangle((58, 86, 72, 92), fill=OUT)
    # corona
    d.rectangle((30, 18, 72, 31), fill=GOLD, outline=OUT, width=2)
    for px in (30, 44, 58, 72):
        d.polygon([(px - 5, 19), (px, 5), (px + 5, 19)], fill=GOLD, outline=OUT)
        d.polygon([(px - 2, 16), (px, 9), (px + 2, 16)], fill=GOLD_L)
    d.rectangle((30, 25, 72, 28), fill=GOLD_D)
    # lanza horizontal hacia la derecha
    d.rectangle((46, 55, 96, 60), fill=WOOD, outline=OUT)
    d.polygon([(74, 46), (96, 57), (74, 69), (80, 57)], fill=GOLD, outline=OUT)
    d.polygon([(78, 52), (90, 57), (78, 62)], fill=GOLD_L)
    d.rectangle((66, 50, 72, 65), fill=GOLD_L, outline=OUT)
    # mano
    d.rectangle((44, 52, 54, 63), fill=RED_L, outline=OUT)
    return im


def tile_ladrillo():
    im = Image.new("RGBA", (32, 32), (96, 84, 86, 255))
    d = ImageDraw.Draw(im)
    rnd = random.Random(11)
    for y in range(0, 32, 8):
        off = 8 if (y // 8) % 2 else 0
        for x in range(-off, 32, 16):
            c = (rnd.randint(84, 112), rnd.randint(70, 96), rnd.randint(72, 98), 255)
            d.rectangle((x + 1, y + 1, x + 15, y + 7), fill=c, outline=(54, 44, 48, 255))
    return im


def tile_columna():
    im = Image.new("RGBA", (32, 32), (70, 66, 72, 255))
    d = ImageDraw.Draw(im)
    d.rectangle((4, 0, 28, 32), fill=(132, 126, 130, 255), outline=(60, 54, 58, 255))
    d.rectangle((8, 0, 14, 32), fill=(166, 160, 162, 255))
    d.rectangle((22, 0, 27, 32), fill=(102, 96, 102, 255))
    for y in (0, 28):
        d.rectangle((2, y, 30, y + 4), fill=(150, 144, 148, 255), outline=(60, 54, 58, 255))
    return im


def tile_antorcha():
    im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle((13, 18, 19, 31), fill=WOOD, outline=OUT)
    d.rectangle((10, 16, 22, 20), fill=STEEL_D, outline=OUT)
    d.ellipse((10, 4, 22, 19), fill=(232, 96, 28, 255), outline=(150, 50, 20, 255))
    d.ellipse((13, 8, 19, 17), fill=(255, 178, 44, 255))
    d.ellipse((14, 11, 18, 15), fill=(255, 236, 150, 255))
    return im


def tile_estandarte():
    im = Image.new("RGBA", (32, 32), (70, 66, 74, 255))
    d = ImageDraw.Draw(im)
    d.rectangle((3, 0, 29, 2), fill=WOOD, outline=OUT)
    d.rectangle((6, 2, 26, 26), fill=(170, 40, 44, 255), outline=OUT)
    d.polygon([(6, 26), (10, 31), (14, 26), (18, 31), (22, 26), (26, 31), (26, 26)], fill=(170, 40, 44, 255))
    d.rectangle((8, 4, 24, 6), fill=GOLD_D)
    d.polygon([(11, 18), (11, 12), (13, 15), (16, 10), (19, 15), (21, 12), (21, 18)], fill=GOLD)
    return im


def tile_pinchos():
    im = Image.new("RGBA", (32, 32), (70, 66, 74, 255))
    d = ImageDraw.Draw(im)
    for bx in (0, 16):
        d.rectangle((bx, 24, bx + 15, 31), fill=STEEL_D, outline=OUT)
        for sx in (bx + 2, bx + 9):
            d.polygon([(sx, 24), (sx + 3, 6), (sx + 6, 24)], fill=STEEL, outline=OUT)
            d.line([(sx + 2, 22), (sx + 3, 9)], fill=STEEL_L)
    return im


def tile_suelo():
    im = Image.new("RGBA", (32, 32), (98, 88, 86, 255))
    d = ImageDraw.Draw(im)
    rnd = random.Random(5)
    for _ in range(5):
        x, y = rnd.randint(2, 24), rnd.randint(2, 24)
        d.line([(x, y), (x + rnd.randint(4, 10), y + rnd.randint(-3, 3))], fill=(62, 54, 54, 255))
    d.line([(0, 1), (32, 1)], fill=(130, 120, 116, 255))
    return im


jefe = jefe_lancero()
jefe.save(os.path.join(BASE, "jefe_lancero.png"))

tiles = [tile_ladrillo(), tile_columna(), tile_antorcha(), tile_estandarte(), tile_pinchos(), tile_suelo()]
hoja = Image.new("RGBA", (32 * len(tiles), 32))
for i, t in enumerate(tiles):
    hoja.paste(t, (i * 32, 0))
hoja.save(os.path.join(BASE, "arena_castillo.png"))

# vista ampliada: jefe a 3x + tiles a 4x
esc_j, esc_t = 3, 4
prev = Image.new("RGBA", (96 * esc_j + 16 + 32 * len(tiles) * esc_t, 96 * esc_j), (40, 44, 58, 255))
prev.alpha_composite(jefe.resize((96 * esc_j, 96 * esc_j), Image.NEAREST), (0, 0))
x = 96 * esc_j + 16
for t in tiles:
    prev.alpha_composite(t.resize((32 * esc_t, 32 * esc_t), Image.NEAREST), (x, 96 * esc_j - 32 * esc_t))
    x += 32 * esc_t
prev.save(os.path.join(BASE, "_preview_jefes.png"))
print("jefe_lancero.png 96x96 | arena_castillo.png", hoja.size, "| preview", prev.size)
