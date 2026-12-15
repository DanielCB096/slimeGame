"""Genera las hojas de sprites de todas las trampas (48x48).

trampas.png (12 frames): trampas del techo
  0-1 estalactita colgada (brillo alterno)
  2-3 estalactita aviso: grietas y piedritas que se desprenden (temblor)
  4   estalactita cayendo con líneas de velocidad
  5   estalactita impacto: escombros y polvo
  6-7 piedra caedora colgada de una cadena (brillo alterno)
  8-9 piedra caedora aviso: cadena tensa, chispas y piedritas
  10  piedra caedora cayendo con líneas de velocidad
  11  piedra caedora impacto: escombros, polvo y eslabones
pinchos.png (5 frames): pinchos del suelo (recogidos, aviso, salen A/B, recogiéndose)
rodillo.png (8 frames): rodillo serrado girando (8 pasos de rotación)
acido.png (4 frames): charco ácido burbujeando con vapor
Salidas: trampas.png, pinchos.png, rodillo.png, acido.png y sus _preview_*.png
"""
from PIL import Image, ImageDraw
import math
import os

BASE = os.path.dirname(os.path.abspath(__file__))
F = 48
OUTLINE = (46, 34, 62, 255)
ROCA = (124, 136, 156, 255)
ROCA_OSC = (88, 99, 118, 255)
ROCA_CLARO = (178, 190, 208, 255)
ROCA_BRILLO = (228, 236, 246, 255)
POLVO = (198, 204, 214, 255)
CHISPA = (255, 224, 102, 255)


def nuevo():
    return Image.new("RGBA", (F, F), (0, 0, 0, 0)), None


def estalactita(d, brillo=False, grieta=0):
    # silueta con punta en (24, 34)
    forma = [(7, 0), (41, 0), (41, 5), (37, 13), (32, 19), (28, 27), (24, 34), (20, 27), (16, 19), (11, 13), (7, 5)]
    d.polygon(forma, fill=ROCA, outline=OUTLINE)
    d.line(forma + [forma[0]], fill=OUTLINE, width=2)
    # cara derecha en sombra
    d.polygon([(25, 3), (38, 5), (35, 13), (31, 19), (27, 26), (25, 14)], fill=ROCA_OSC)
    # luz en el lado izquierdo
    d.line([(15, 6), (19, 21)], fill=ROCA_CLARO, width=2)
    d.line([(17, 4), (20, 10)], fill=ROCA_BRILLO, width=2)
    d.point((15, 10), fill=ROCA_BRILLO)
    # base superior (se sujeta al techo)
    d.rectangle((5, 0, 43, 4), fill=ROCA_OSC, outline=OUTLINE, width=2)
    d.line([(9, 2), (17, 2)], fill=ROCA_CLARO, width=1)
    # grieta central
    if grieta == 0:
        d.line([(22, 10), (25, 14), (22, 18)], fill=OUTLINE, width=1)
    elif grieta == 1:
        d.line([(22, 9), (26, 13), (22, 17), (25, 21), (22, 25)], fill=OUTLINE, width=1)
        d.line([(25, 14), (29, 16)], fill=OUTLINE, width=1)
        d.point((23, 11), fill=CHISPA)
        d.point((24, 18), fill=CHISPA)
    else:
        d.line([(21, 8), (27, 13), (22, 17), (27, 22), (22, 27)], fill=OUTLINE, width=2)
        d.line([(26, 14), (31, 17), (27, 20)], fill=OUTLINE, width=1)
        d.line([(22, 18), (18, 21)], fill=OUTLINE, width=1)
        d.point((24, 10), fill=CHISPA)
        d.point((25, 15), fill=CHISPA)
        d.point((24, 23), fill=CHISPA)
    if brillo:
        d.line([(18, 4), (20, 9)], fill=(255, 255, 255, 255), width=2)
        d.point((16, 8), fill=(255, 255, 255, 255))
        d.point((35, 8), fill=ROCA_CLARO)


def pebbles(d, lista):
    for x, y, s in lista:
        d.polygon([(x, y - s), (x + s, y), (x, y + s), (x - s, y)], fill=ROCA_CLARO, outline=OUTLINE)


# frame 0: colgada
im = Image.new("RGBA", (F, F), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
estalactita(d, grieta=0)
f0 = im

# frame 1: colgada con brillo
im = Image.new("RGBA", (F, F), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
estalactita(d, brillo=True, grieta=0)
f1 = im

# frame 2: aviso A
im = Image.new("RGBA", (F, F), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
estalactita(d, grieta=1)
pebbles(d, [(19, 39, 2), (30, 42, 1)])
d.point((14, 34), fill=POLVO); d.point((35, 36), fill=POLVO)
f2 = im

# frame 3: aviso B (más grieta y piedritas)
im = Image.new("RGBA", (F, F), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
estalactita(d, grieta=2)
pebbles(d, [(16, 41, 2), (25, 45, 1), (33, 39, 2)])
d.point((12, 36), fill=POLVO); d.point((38, 34), fill=POLVO); d.point((21, 44), fill=POLVO)
f3 = im

# frame 4: cayendo con líneas de velocidad
im = Image.new("RGBA", (F, F), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
for x, y0, y1 in [(5, 2, 16), (42, 4, 18), (38, 0, 10), (10, 20, 28)]:
    d.line([(x, y0), (x, y1)], fill=(205, 216, 232, 190), width=2)
estalactita(d, grieta=1)
f4 = im

# frame 5: impacto (escombros y polvo, apoyado cerca de y=44)
im = Image.new("RGBA", (F, F), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
for box in [(2, 33, 19, 44), (27, 33, 45, 44), (12, 37, 35, 46), (20, 31, 29, 41)]:
    d.ellipse(box, fill=(205, 211, 220, 190))
# chispas del golpe
for (x, y, dx, dy) in [(24, 28, 0, -6), (14, 31, -4, -3), (34, 30, 4, -3), (8, 35, -3, 1), (40, 34, 3, 1)]:
    d.line([(x, y), (x + dx, y + dy)], fill=(255, 240, 190, 230), width=1)
# escombros
d.polygon([(7, 41), (13, 36), (17, 42), (12, 45)], fill=ROCA, outline=OUTLINE)
d.polygon([(18, 42), (24, 37), (29, 42), (24, 46)], fill=ROCA_CLARO, outline=OUTLINE)
d.polygon([(30, 42), (36, 37), (41, 41), (36, 45)], fill=ROCA_OSC, outline=OUTLINE)
d.polygon([(12, 35), (15, 31), (18, 35), (15, 37)], fill=ROCA_CLARO, outline=OUTLINE)
d.polygon([(33, 33), (36, 30), (38, 34), (35, 36)], fill=ROCA, outline=OUTLINE)
f5 = im

# ---------- 2. Piedra caedora (bola con púas colgada de una cadena) ----------
CADENA = (150, 104, 62, 255)
CADENA_OSC = (84, 56, 34, 255)
CADENA_CLARA = (202, 156, 104, 255)


def cadena(d, x, y_fin, temblor=0):
    d.rectangle((x - 2, 0, x + 2, y_fin), fill=CADENA, outline=CADENA_OSC)
    for yy in range(temblor, y_fin, 4):
        d.line([(x - 2, yy), (x + 2, yy + 2)], fill=CADENA_OSC)
        d.line([(x - 2, yy + 2), (x + 2, yy + 4)], fill=CADENA_CLARA)
    # argolla arriba
    d.ellipse((x - 4, 0, x + 4, 3), fill=CADENA_CLARA, outline=CADENA_OSC)


def bola_puas(d, cx=24, cy=24, r=10, giro=0, brillo=False):
    # púas de metal alrededor
    for j in range(8):
        a = math.radians(j * 45 + 22.5 + giro)
        bx, by = cx + math.cos(a) * (r - 1), cy + math.sin(a) * (r - 1)
        tx, ty = cx + math.cos(a) * (r + 7), cy + math.sin(a) * (r + 7)
        px, py = -math.sin(a) * 3, math.cos(a) * 3
        d.polygon([(bx + px, by + py), (tx, ty), (bx - px, by - py)], fill=ROCA_CLARO, outline=OUTLINE)
    # roca redonda
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=ROCA, outline=OUTLINE, width=2)
    d.ellipse((cx - r + 3, cy - r + 2, cx + r - 5, cy - 2), fill=ROCA_CLARO)
    d.arc((cx - r + 2, cy - r + 2, cx + r - 2, cy + r - 2), 20, 115, fill=ROCA_OSC, width=2)
    # grietas
    d.line([(cx + 4, cy - 6), (cx + 6, cy - 3)], fill=ROCA_OSC)
    d.line([(cx - 5, cy + 5), (cx - 2, cy + 7)], fill=ROCA_OSC)
    # cara enojada
    d.line([(cx - 6, cy - 3), (cx - 2, cy - 1)], fill=OUTLINE, width=2)
    d.line([(cx + 6, cy - 3), (cx + 2, cy - 1)], fill=OUTLINE, width=2)
    d.rectangle((cx - 5, cy - 1, cx - 3, cy + 1), fill=OUTLINE)
    d.rectangle((cx + 2, cy - 1, cx + 4, cy + 1), fill=OUTLINE)
    d.line([(cx - 3, cy + 5), (cx, cy + 4), (cx + 3, cy + 5)], fill=OUTLINE, width=2)
    if brillo:
        d.point((cx - 5, cy - 6), fill=(255, 255, 255, 255))
        d.point((cx - 4, cy - 7), fill=(255, 255, 255, 255))
        d.point((cx + 1, cy - 9), fill=(255, 255, 255, 255))


def piedra_frame(tipo):
    im = Image.new("RGBA", (F, F), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if tipo == 'guard':
        cadena(d, 24, 16)
        bola_puas(d)
    elif tipo == 'guard_brillo':
        cadena(d, 24, 16)
        bola_puas(d, brillo=True)
        d.point((14, 14), fill=(255, 255, 255, 255))
    elif tipo == 'aviso_a':
        cadena(d, 24, 16, temblor=1)
        bola_puas(d, giro=8)
        # piedritas que caen y chispas de la cadena
        for x, y, s in [(15, 40, 2), (32, 43, 1)]:
            d.polygon([(x, y - s), (x + s, y), (x, y + s), (x - s, y)], fill=ROCA_CLARO, outline=OUTLINE)
        d.point((20, 7), fill=CHISPA)
        d.point((28, 11), fill=CHISPA)
    elif tipo == 'aviso_b':
        cadena(d, 24, 16, temblor=3)
        bola_puas(d, giro=16)
        for x, y, s in [(12, 41, 2), (24, 45, 1), (36, 39, 2)]:
            d.polygon([(x, y - s), (x + s, y), (x, y + s), (x - s, y)], fill=ROCA_CLARO, outline=OUTLINE)
        d.point((21, 9), fill=CHISPA)
        d.point((27, 6), fill=CHISPA)
        d.point((31, 13), fill=CHISPA)
    elif tipo == 'fall':
        for x, y0, y1 in [(5, 2, 16), (42, 4, 18), (11, 0, 8)]:
            d.line([(x, y0), (x, y1)], fill=(205, 216, 232, 190), width=2)
        cadena(d, 24, 15)
        bola_puas(d, giro=22)
    elif tipo == 'impact':
        for box in [(2, 33, 20, 44), (28, 33, 46, 44), (12, 37, 36, 46), (19, 31, 29, 41)]:
            d.ellipse(box, fill=(205, 211, 220, 190))
        for x, y, dx, dy in [(24, 27, 0, -6), (14, 30, -4, -3), (34, 30, 4, -3), (8, 35, -3, 1), (40, 34, 3, 1)]:
            d.line([(x, y), (x + dx, y + dy)], fill=(255, 240, 190, 230), width=1)
        # escombros de piedra y eslabones de cadena
        d.polygon([(7, 41), (13, 36), (17, 42), (12, 45)], fill=ROCA, outline=OUTLINE)
        d.polygon([(19, 42), (24, 37), (29, 42), (24, 46)], fill=ROCA_CLARO, outline=OUTLINE)
        d.polygon([(31, 42), (36, 37), (41, 41), (36, 45)], fill=ROCA_OSC, outline=OUTLINE)
        d.ellipse((9, 30, 15, 34), outline=CADENA_OSC, width=2)
        d.ellipse((33, 29, 39, 33), outline=CADENA_OSC, width=2)
    return im


frames = [f0, f1, f2, f3, f4, f5,
          piedra_frame('guard'), piedra_frame('guard_brillo'), piedra_frame('aviso_a'), piedra_frame('aviso_b'),
          piedra_frame('fall'), piedra_frame('impact')]
hoja = Image.new("RGBA", (F * len(frames), F), (0, 0, 0, 0))
for i, fr in enumerate(frames):
    hoja.paste(fr, (i * F, 0))
hoja.save(os.path.join(BASE, "trampas.png"))

escala = 4
cols = 6
filas = (len(frames) + cols - 1) // cols
prev = Image.new("RGBA", (F * cols * escala, F * filas * escala), (143, 199, 232, 255))
for i, fr in enumerate(frames):
    r, c = divmod(i, cols)
    prev.alpha_composite(fr.resize((F * escala, F * escala), Image.NEAREST), (c * F * escala, r * F * escala))
prev.save(os.path.join(BASE, "_preview_trampas.png"))
print("trampas.png", hoja.size, "frames", len(frames))


def guardar(nombre, frames, escala=5):
    hoja = Image.new("RGBA", (F * len(frames), F), (0, 0, 0, 0))
    for i, fr in enumerate(frames):
        hoja.paste(fr, (i * F, 0))
    hoja.save(os.path.join(BASE, nombre + ".png"))
    prev = Image.new("RGBA", (F * len(frames) * escala, F * escala), (143, 199, 232, 255))
    for i, fr in enumerate(frames):
        prev.alpha_composite(fr.resize((F * escala, F * escala), Image.NEAREST), (i * F * escala, 0))
    prev.save(os.path.join(BASE, "_preview_" + nombre + ".png"))
    print(nombre + ".png", hoja.size, "frames", len(frames))


# ---------- 3. Pinchos del suelo ----------
MADERA_B = (160, 104, 58, 255)
MADERA_B_OSC = (82, 48, 26, 255)
MADERA_B_CLARA = (206, 148, 92, 255)
DORADO = (206, 154, 66, 255)
DORADO_OSC = (126, 84, 34, 255)
DORADO_CLARO = (248, 214, 128, 255)


def base_pinchos(d):
    # tablón de madera con perspectiva
    d.polygon([(5, 36), (43, 36), (46, 45), (2, 45)], fill=MADERA_B, outline=MADERA_B_OSC)
    d.line([(6, 37), (42, 37)], fill=MADERA_B_CLARA, width=2)
    d.line([(8, 41), (40, 41)], fill=MADERA_B_OSC)
    for x in (11, 19, 29, 37):
        d.line([(x, 38), (x + 1, 44)], fill=MADERA_B_OSC)


def pincho_spike(d, cx, tip_y, base_y=38, half=5):
    d.polygon([(cx - half, base_y), (cx, tip_y), (cx + half, base_y)], fill=DORADO, outline=MADERA_B_OSC)
    d.polygon([(cx, tip_y), (cx + half, base_y), (cx + 1, base_y)], fill=DORADO_OSC)
    d.line([(cx - 2, base_y - 3), (cx - 1, tip_y + 4)], fill=DORADO_CLARO)


def pinchos_frame(estado):
    im = Image.new("RGBA", (F, F), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # ranuras donde salen los pinchos
    for cx in (13, 24, 35):
        d.ellipse((cx - 5, 34, cx + 5, 38), fill=(52, 30, 18, 255))
    if estado == 0:
        base_pinchos(d)
    elif estado == 1:
        # aviso: asoman las puntas y saltan chispas
        for cx, ty in ((13, 35), (24, 33), (35, 35)):
            pincho_spike(d, cx, ty, 38, 4)
        base_pinchos(d)
        d.point((8, 30), fill=CHISPA); d.point((24, 26), fill=CHISPA); d.point((39, 30), fill=CHISPA)
        d.point((15, 31), fill=(255, 255, 255, 230)); d.point((33, 32), fill=(255, 255, 255, 230))
    elif estado in (2, 3):
        # pinchos arriba (A/B alternan el brillo)
        pincho_spike(d, 13, 19, 38, 6)
        pincho_spike(d, 24, 7, 38, 6)
        pincho_spike(d, 35, 19, 38, 6)
        base_pinchos(d)
        if estado == 3:
            d.line([(23, 10), (22, 20)], fill=(255, 250, 210, 255))
            d.line([(12, 21), (11, 28)], fill=(255, 250, 210, 255))
            d.line([(36, 21), (37, 28)], fill=(255, 250, 210, 255))
            d.point((20, 12), fill=(255, 255, 255, 255))
        else:
            d.point((26, 15), fill=(255, 255, 255, 200))
    else:
        # recogiéndose a medias
        pincho_spike(d, 13, 28, 38, 6)
        pincho_spike(d, 24, 22, 38, 6)
        pincho_spike(d, 35, 28, 38, 6)
        base_pinchos(d)
        d.point((6, 34), fill=(220, 214, 200, 190)); d.point((41, 33), fill=(220, 214, 200, 190))
        d.point((19, 32), fill=(220, 214, 200, 160))
    return im


guardar("pinchos", [pinchos_frame(i) for i in range(5)])

# ---------- 4. Rodillo serrado ----------
MADERA_R = (150, 98, 56, 255)
MADERA_R_OSC = (82, 50, 28, 255)
MADERA_R_CLARA = (198, 138, 84, 255)
METAL_R = (186, 195, 208, 255)
METAL_R_OSC = (66, 76, 92, 255)


def rodillo_frame(k):
    im = Image.new("RGBA", (F, F), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy = 24, 24
    # púas giratorias alrededor del tronco
    for j in range(8):
        a = math.radians(k * 45 + j * 45)
        bx, by = cx + math.cos(a) * 15, cy + math.sin(a) * 9
        tx, ty = cx + math.cos(a) * 22, cy + math.sin(a) * 15
        px, py = -math.sin(a) * 3.2, math.cos(a) * 3.2
        d.polygon([(bx + px, by + py), (tx, ty), (bx - px, by - py)], fill=METAL_R, outline=METAL_R_OSC)
        d.line([(bx, by), (tx, ty)], fill=(230, 236, 244, 255))
    # tronco
    d.rounded_rectangle((5, 15, 43, 35), radius=9, fill=MADERA_R, outline=MADERA_R_OSC, width=2)
    d.line([(11, 17), (37, 17)], fill=MADERA_R_CLARA, width=2)
    d.line([(10, 32), (38, 32)], fill=MADERA_R_OSC, width=2)
    # vetas que cambian con el giro
    for i, x0 in enumerate((18, 25, 32)):
        x = x0 + ((k + i) % 4) * 2 - 3
        d.line([(x, 21 + (i % 2) * 5), (x + 4, 21 + (i % 2) * 5)], fill=MADERA_R_OSC)
    # extremo del tronco (círculo con anillo y muesca giratoria)
    d.ellipse((6, 16, 19, 34), fill=MADERA_R_CLARA, outline=MADERA_R_OSC, width=2)
    d.ellipse((9, 20, 16, 30), outline=MADERA_R_OSC, width=1)
    ang = math.radians(k * 45)
    d.line([(12.5, 25), (12.5 + math.cos(ang) * 4, 25 + math.sin(ang) * 4)], fill=MADERA_R_OSC, width=2)
    # punta del otro extremo
    d.ellipse((38, 18, 45, 32), fill=MADERA_R_OSC, outline=MADERA_R_OSC)
    return im


guardar("rodillo", [rodillo_frame(k) for k in range(8)])

# ---------- 5. Charco ácido ----------
ACIDO = (140, 88, 202, 255)
ACIDO_OSC = (62, 36, 96, 255)
ACIDO_CLARO = (190, 142, 234, 255)
ACIDO_BRILLO = (232, 212, 250, 255)
VERDE_ACIDO = (110, 196, 120, 255)


def acido_frame(k):
    im = Image.new("RGBA", (F, F), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # vapor
    for i, (vx, vy) in enumerate([(12, 18), (25, 12), (37, 17)]):
        fase = (k + i) % 4
        yy = vy - fase * 2
        d.arc((vx - 3, yy, vx + 3, yy + 8), 200, 340, fill=(206, 170, 240, 150), width=1)
    # silueta del charco con montículos
    for box in [(3, 31, 45, 44), (8, 27, 21, 40), (20, 24, 34, 40), (32, 28, 44, 41)]:
        d.ellipse(box, fill=ACIDO_OSC)
    for box in [(5, 33, 43, 42), (10, 29, 19, 39), (22, 26, 32, 39), (34, 30, 42, 40)]:
        d.ellipse(box, fill=ACIDO)
    # brillos y burbujas (cambian con el frame)
    bubbles = [[(13, 32, 3), (25, 29, 4), (37, 34, 2)],
               [(15, 35, 2), (23, 31, 3), (34, 31, 4)],
               [(11, 35, 3), (27, 28, 4), (39, 36, 2)],
               [(17, 32, 4), (24, 34, 2), (35, 33, 3)]][k]
    for bx, by, r in bubbles:
        d.ellipse((bx - r, by - r, bx + r, by + r), fill=ACIDO_CLARO, outline=ACIDO_OSC)
        d.point((bx - 1, by - 1), fill=ACIDO_BRILLO)
    # burbuja verde tipo calavera en frames alternos
    if k % 2 == 0:
        gx, gy = (30, 21) if k == 0 else (14, 23)
        d.ellipse((gx - 3, gy - 3, gx + 3, gy + 3), fill=VERDE_ACIDO, outline=ACIDO_OSC)
        d.point((gx - 1, gy - 1), fill=ACIDO_OSC)
        d.point((gx + 1, gy - 1), fill=ACIDO_OSC)
    # gotitas fuera del charco
    d.ellipse((2, 40, 5, 42), fill=ACIDO, outline=ACIDO_OSC)
    d.ellipse((42, 41, 46, 44), fill=ACIDO_CLARO, outline=ACIDO_OSC)
    return im


guardar("acido", [acido_frame(k) for k in range(4)])
