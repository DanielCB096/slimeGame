"""Genera la hoja de sprites de los enemigos (48x48, 20 frames) según el arte conceptual.

Frames:
  0-1   lancero patrulla A/B (rectángulo rojo furioso con lanza larga)
  2     lancero aviso (agachado, ojos que brillan, lanza baja)
  3-4   lancero embestida A/B (con chispas amarillas de velocidad)
  5     lancero recuperación (cansado, gota de sudor)
  6-7   casco de punta A/B (slime morado dormilón, casco de acero con punta)
  8     lanzarrocas reposo (gólem de piedra)
  9     lanzarrocas apuntando (roca en alto y puño levantado)
  10    lanzarrocas recarga (agachado buscando piedra)
  11-12 saltarín quieto A/B (bolita naranja de ojos grandes)
  13    saltarín en el aire (estirado, con líneas de impulso)
  14-15 lanzadardos guardia A/B (slime turquesa con casco, carcaj y cerbatana)
  16    lanzadardos apuntando
  17    lanzadardos disparando (fogonazo)
  18    lanzadardos recargando
  19    dardo en vuelo (mirando a la derecha; el juego lo voltea)
Salida: enemigos.png (960x48) y _preview_enemigos.png (ampliada en cuadrícula).
"""
from PIL import Image, ImageDraw
import os

BASE = os.path.dirname(os.path.abspath(__file__))
F = 48
SHADOW = (30, 60, 45, 90)
BLANCO = (255, 250, 240, 255)
NEGRO = (30, 24, 34, 255)


def nuevo(sombra=True):
    im = Image.new("RGBA", (F, F), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if sombra:
        d.ellipse((7, 42, 41, 46), fill=SHADOW)
    return im, d


# ---------- 1. Lancero ----------
ROJO = (239, 75, 66, 255)
ROJO_OSC = (107, 31, 36, 255)
ROJO_CLARO = (255, 122, 110, 255)
ROJO_SOMBRA = (194, 58, 54, 255)
PIERNA = (59, 42, 51, 255)
PIERNA_OSC = (30, 18, 22, 255)
MADERA = (138, 74, 36, 255)
MADERA_OSC = (88, 46, 24, 255)
PUNTA = (184, 168, 150, 255)
PUNTA_OSC = (77, 61, 46, 255)
CHISPA = (255, 214, 90, 230)


def lanza_piernas(d, y=38):
    d.rounded_rectangle((16, y, 21, 45), radius=2, fill=PIERNA, outline=PIERNA_OSC)
    d.rounded_rectangle((28, y, 33, 45), radius=2, fill=PIERNA, outline=PIERNA_OSC)


def lanza_cuerpo(d, x0, y0, x1, y1):
    d.rounded_rectangle((x0, y0, x1, y1), radius=7, fill=ROJO, outline=ROJO_OSC, width=3)
    d.rounded_rectangle((x0 + 4, y0 + 4, x0 + 15, y0 + 7), radius=1, fill=ROJO_CLARO)
    d.rounded_rectangle((x1 - 9, y0 + 4, x1 - 5, y0 + 6), radius=1, fill=ROJO_CLARO)
    d.rectangle((x0 + 4, y1 - 6, x1 - 4, y1 - 4), fill=ROJO_SOMBRA)


def lanza_palo(d, py):
    # mango largo de madera
    d.rounded_rectangle((2, py, 40, py + 3), radius=1, fill=MADERA, outline=MADERA_OSC)
    # punta de lanza a la derecha
    d.polygon([(39, py - 4), (47, py + 1), (39, py + 6)], fill=PUNTA, outline=PUNTA_OSC)
    d.line([(41, py + 1), (45, py + 1)], fill=(120, 104, 88, 255))
    # mano roja sujetando el mango
    d.ellipse((11, py - 3, 17, py + 4), fill=ROJO, outline=ROJO_OSC)


def lanza_patrulla(dy=0):
    im, d = nuevo()
    lanza_piernas(d, 38)
    lanza_cuerpo(d, 9, 10 + dy, 39, 40)
    y0 = 10 + dy
    for ex in (15, 25):
        d.rounded_rectangle((ex, y0 + 10, ex + 7, y0 + 17), radius=2, fill=BLANCO)
        d.rounded_rectangle((ex + 3, y0 + 12, ex + 6, y0 + 17), radius=1, fill=NEGRO)
        d.point((ex + 3, y0 + 13), fill=(255, 255, 255, 255))
    # cejas furiosas
    d.line([(13, y0 + 7), (21, y0 + 10)], fill=ROJO_OSC, width=3)
    d.line([(35, y0 + 7), (27, y0 + 10)], fill=ROJO_OSC, width=3)
    # boca seria
    d.line([(21, y0 + 22), (27, y0 + 22)], fill=ROJO_OSC, width=2)
    d.point((20, y0 + 21), fill=ROJO_OSC)
    d.point((28, y0 + 21), fill=ROJO_OSC)
    lanza_palo(d, 26 + dy)
    return im


def lanza_aviso():
    im, d = nuevo()
    lanza_piernas(d, 39)
    lanza_cuerpo(d, 10, 18, 38, 40)
    y0 = 18
    # resplandor de ojos
    d.ellipse((11, y0 + 5, 24, y0 + 17), fill=(255, 224, 102, 80))
    d.ellipse((24, y0 + 5, 37, y0 + 17), fill=(255, 224, 102, 80))
    for ex in (15, 25):
        d.rounded_rectangle((ex, y0 + 8, ex + 6, y0 + 14), radius=2, fill=(255, 224, 102, 255))
        d.rectangle((ex + 2, y0 + 9, ex + 4, y0 + 12), fill=(255, 255, 255, 255))
    d.line([(13, y0 + 5), (21, y0 + 7)], fill=ROJO_OSC, width=3)
    d.line([(35, y0 + 5), (27, y0 + 7)], fill=ROJO_OSC, width=3)
    d.line([(21, y0 + 17), (27, y0 + 17)], fill=ROJO_OSC, width=2)
    lanza_palo(d, 33)
    return im


def lanza_embestida(k=0):
    im, d = nuevo()
    # piernas en zancada
    d.rounded_rectangle((15, 38, 21, 45), radius=2, fill=PIERNA, outline=PIERNA_OSC)
    d.rounded_rectangle((29, 37 + k, 35, 45), radius=2, fill=PIERNA, outline=PIERNA_OSC)
    # cuerpo inclinado hacia delante
    d.polygon([(12, 13), (31, 9), (41, 13), (41, 36), (38, 40), (13, 40)], fill=ROJO)
    d.line([(12, 13), (31, 9), (41, 13), (41, 36), (38, 40), (13, 40), (12, 13)], fill=ROJO_OSC, width=3)
    d.line([(17, 13), (32, 11)], fill=ROJO_CLARO, width=2)
    d.line([(16, 37), (37, 37)], fill=ROJO_SOMBRA, width=2)
    # ojos furiosos
    for ex in (22, 30):
        d.rounded_rectangle((ex, 18 + k, ex + 6, 23 + k), radius=1, fill=BLANCO)
        d.rectangle((ex + 3, 19 + k, ex + 5, 23 + k), fill=NEGRO)
    d.line([(18, 15 + k), (25, 18 + k)], fill=ROJO_OSC, width=3)
    d.line([(39, 15 + k), (32, 18 + k)], fill=ROJO_OSC, width=3)
    # boca de grito
    d.ellipse((27, 26 + k, 32, 30 + k), fill=(60, 16, 20, 255))
    lanza_palo(d, 25 + k)
    # chispas amarillas de velocidad
    for x0, y0, largo in [(1, 15 + k, 8), (4, 21, 5), (0, 31 - k, 9), (3, 38, 5)]:
        d.line([(x0, y0), (x0 + largo, y0)], fill=CHISPA, width=2)
    d.line([(42, 13 + k), (46, 16 + k), (43, 19 + k)], fill=CHISPA, width=1)
    d.line([(44, 33), (46, 36)], fill=CHISPA, width=1)
    return im


def lanza_cansado():
    im, d = nuevo()
    lanza_piernas(d, 38)
    lanza_cuerpo(d, 9, 13, 39, 40)
    y0 = 13
    # ojos cerrados
    for ex in (15, 25):
        d.line([(ex, y0 + 10), (ex + 3, y0 + 11), (ex + 7, y0 + 10)], fill=NEGRO, width=2)
    # boca abierta cansada
    d.ellipse((21, y0 + 19, 27, y0 + 23), fill=(70, 20, 24, 255))
    # gota de sudor
    d.polygon([(41, 12), (43, 17), (39, 17)], fill=(150, 214, 255, 255))
    d.ellipse((39, 16, 43, 19), fill=(150, 214, 255, 255))
    lanza_palo(d, 35)
    return im


# ---------- 2. Casco de punta ----------
MORADO = (154, 99, 204, 255)
MORADO_OSC = (68, 38, 94, 255)
MORADO_CLARO = (198, 154, 234, 255)
MORADO_SOMBRA = (118, 72, 164, 255)
ACERO = (154, 167, 181, 255)
ACERO_OSC = (52, 62, 78, 255)
ACERO_CLARO = (214, 222, 230, 255)
ACERO_SOMBRA = (112, 124, 138, 255)


def picos(dy=0, destello=False):
    im, d = nuevo()
    yc = dy
    # silueta oscura del slime con lóbulos
    d.ellipse((4, 25 + yc, 44, 44 + yc), fill=MORADO_OSC)
    d.ellipse((2, 34 + yc, 16, 46 + yc), fill=MORADO_OSC)
    d.ellipse((32, 34 + yc, 46, 46 + yc), fill=MORADO_OSC)
    d.ellipse((18, 37 + yc, 30, 47 + yc), fill=MORADO_OSC)
    # cuerpo morado
    d.ellipse((7, 28 + yc, 41, 42 + yc), fill=MORADO)
    d.ellipse((5, 36 + yc, 14, 44 + yc), fill=MORADO)
    d.ellipse((34, 36 + yc, 43, 44 + yc), fill=MORADO)
    d.ellipse((20, 39 + yc, 28, 45 + yc), fill=MORADO)
    # brillo y sombra
    d.ellipse((11, 31 + yc, 21, 36 + yc), fill=MORADO_CLARO)
    d.arc((8, 31 + yc, 40, 44 + yc), 25, 115, fill=MORADO_SOMBRA, width=2)
    for mx, my in ((9, 39), (39, 39), (24, 42)):
        d.point((mx, my + yc), fill=MORADO_SOMBRA)
        d.point((mx + 1, my + yc), fill=MORADO_SOMBRA)
    # ojos dormilones
    for ex in (15, 26):
        d.rounded_rectangle((ex, 34 + yc, ex + 7, 38 + yc), radius=1, fill=BLANCO)
        d.rectangle((ex + 3, 36 + yc, ex + 5, 38 + yc), fill=(44, 28, 60, 255))
        d.line([(ex - 1, 33 + yc), (ex + 8, 34 + yc)], fill=MORADO_OSC, width=2)
    # boquita
    d.line([(22, 41 + yc), (26, 41 + yc)], fill=MORADO_OSC, width=2)
    # casco de acero redondeado con banda y remaches
    d.pieslice((9, 10 + yc, 39, 44 + yc), 180, 360, fill=ACERO, outline=ACERO_OSC, width=3)
    d.rectangle((9, 26 + yc, 39, 32 + yc), fill=ACERO_SOMBRA, outline=ACERO_OSC, width=2)
    d.rectangle((12, 26 + yc, 36, 27 + yc), fill=ACERO)
    # brillo del casco
    d.arc((12, 13 + yc, 34, 31 + yc), 200, 265, fill=ACERO_CLARO, width=2)
    d.ellipse((13, 15 + yc, 19, 19 + yc), fill=ACERO_CLARO)
    # costura central y remaches
    d.line([(24, 13 + yc), (24, 26 + yc)], fill=ACERO_SOMBRA, width=1)
    for rx in (14, 23, 32):
        d.rectangle((rx, 29 + yc, rx + 1, 30 + yc), fill=ACERO_OSC)
    # punta de acero arriba
    d.polygon([(20, 12 + yc), (24, 1 + yc), (28, 12 + yc)], fill=ACERO_CLARO, outline=ACERO_OSC)
    d.polygon([(24, 1 + yc), (28, 12 + yc), (24, 12 + yc)], fill=ACERO)
    d.line([(23, 4 + yc), (23, 10 + yc)], fill=(255, 255, 255, 255))
    if destello:
        # destello blanco en la punta y brillo del casco
        d.line([(24, 1 + yc), (24, 4 + yc)], fill=(255, 255, 255, 255), width=2)
        d.line([(20, 3 + yc), (22, 3 + yc)], fill=(255, 255, 255, 255))
        d.line([(26, 5 + yc), (28, 5 + yc)], fill=(255, 255, 255, 255))
        d.point((15, 16 + yc), fill=(255, 255, 255, 255))
        d.point((16, 15 + yc), fill=(255, 255, 255, 255))
    return im


# ---------- 3. Lanzarrocas (gólem de piedra) ----------
PIEDRA = (142, 148, 156, 255)
PIEDRA_OSC = (52, 56, 62, 255)
PIEDRA_CLARO = (188, 195, 202, 255)
PIEDRA_SOMBRA = (102, 108, 116, 255)


def bloque_piedra(d, x0, y0, x1, y1, claro=True):
    d.rounded_rectangle((x0, y0, x1, y1), radius=3, fill=PIEDRA, outline=PIEDRA_OSC, width=2)
    if claro and (x1 - x0) > 5:
        d.line([(x0 + 4, y0 + 2), (x1 - 4, y0 + 2)], fill=PIEDRA_CLARO)
    if (y1 - y0) > 5:
        d.line([(x0 + 3, y1 - 2), (x1 - 3, y1 - 2)], fill=PIEDRA_SOMBRA)


def cara_golem(d, ojos_y, boca_y, ojos_x=(19, 28), mirar=0):
    for ex in ojos_x:
        d.rectangle((ex + mirar, ojos_y, ex + 2 + mirar, ojos_y + 2), fill=(34, 38, 44, 255))
    d.line([(ojos_x[0] - 2, ojos_y - 2), (ojos_x[0] + 2, ojos_y - 1)], fill=PIEDRA_OSC, width=2)
    d.line([(ojos_x[1] + 4, ojos_y - 2), (ojos_x[1], ojos_y - 1)], fill=PIEDRA_OSC, width=2)
    d.line([(ojos_x[0] + 2, boca_y), (ojos_x[1], boca_y)], fill=PIEDRA_OSC, width=2)


def roca_grande(d, cx, cy):
    d.ellipse((cx - 9, cy - 8, cx + 9, cy + 8), fill=PIEDRA_CLARO, outline=PIEDRA_OSC, width=2)
    d.ellipse((cx - 6, cy - 1, cx + 8, cy + 7), fill=PIEDRA)
    d.ellipse((cx - 7, cy - 5, cx - 1, cy - 1), fill=(222, 228, 234, 255))
    d.line([(cx - 5, cy - 2), (cx - 2, cy + 1), (cx - 4, cy + 5)], fill=PIEDRA_OSC)
    d.line([(cx + 2, cy - 5), (cx + 4, cy - 2)], fill=PIEDRA_OSC)


def lanzarrocas_reposo():
    im, d = nuevo()
    # piernas
    bloque_piedra(d, 15, 37, 22, 46)
    bloque_piedra(d, 26, 37, 33, 46)
    # brazos caídos
    bloque_piedra(d, 5, 25, 14, 39)
    bloque_piedra(d, 34, 25, 43, 39)
    # torso y cabeza
    bloque_piedra(d, 12, 21, 36, 39)
    bloque_piedra(d, 12, 9, 36, 23)
    cara_golem(d, 15, 20)
    # grietas
    d.line([(16, 27), (19, 30)], fill=PIEDRA_OSC)
    d.line([(31, 32), (28, 35)], fill=PIEDRA_OSC)
    return im


def lanzarrocas_apunta():
    im, d = nuevo()
    # piernas
    bloque_piedra(d, 15, 37, 22, 46)
    bloque_piedra(d, 26, 37, 33, 46)
    # brazo derecho levantado con puño
    bloque_piedra(d, 36, 15, 43, 32)
    bloque_piedra(d, 35, 8, 44, 17)
    # torso y cabeza
    bloque_piedra(d, 12, 21, 36, 39)
    bloque_piedra(d, 13, 11, 36, 25)
    cara_golem(d, 16, 21, ojos_x=(20, 29))
    d.line([(17, 28), (20, 31)], fill=PIEDRA_OSC)
    d.line([(31, 33), (28, 36)], fill=PIEDRA_OSC)
    # brazo izquierdo levantado con la roca en alto
    bloque_piedra(d, 5, 17, 12, 32)
    roca_grande(d, 10, 9)
    return im


def lanzarrocas_recarga():
    im, d = nuevo()
    # agachado: piernas dobladas y cuerpo más bajo
    bloque_piedra(d, 14, 38, 22, 46)
    bloque_piedra(d, 26, 38, 34, 46)
    # brazos buscando piedra
    bloque_piedra(d, 5, 30, 14, 42)
    bloque_piedra(d, 34, 30, 43, 42)
    # torso y cabeza inclinada
    bloque_piedra(d, 11, 26, 37, 42)
    bloque_piedra(d, 13, 16, 35, 30)
    cara_golem(d, 22, 27, ojos_x=(19, 28))
    d.line([(15, 31), (18, 34)], fill=PIEDRA_OSC)
    d.line([(32, 35), (29, 38)], fill=PIEDRA_OSC)
    # piedrita en el suelo
    d.ellipse((2, 41, 10, 46), fill=PIEDRA, outline=PIEDRA_OSC)
    d.point((4, 42), fill=PIEDRA_CLARO)
    return im


# ---------- 4. Saltarín ----------
NARANJA = (245, 141, 44, 255)
NARANJA_OSC = (107, 53, 16, 255)
NARANJA_CLARO = (255, 184, 98, 255)
NARANJA_SOMBRA = (214, 105, 30, 255)


def saltarin(squash=0, aire=False):
    im, d = nuevo(sombra=not aire)
    if aire:
        # líneas de impulso debajo
        for lx, y0, y1 in ((14, 38, 47), (23, 40, 47), (32, 38, 45), (18, 43, 47), (28, 44, 47)):
            d.line([(lx, y0), (lx, y1)], fill=(255, 184, 98, 220), width=2)
        box = (10, 3, 38, 37)
    elif squash:
        box = (5, 20, 43, 45)
    else:
        box = (7, 13, 41, 45)
    x0, y0, x1, y1 = box
    # cuerpo redondo naranja
    d.ellipse(box, fill=NARANJA, outline=NARANJA_OSC, width=3)
    d.ellipse((x0 + 4, y0 + 3, x0 + 14, y0 + 8), fill=NARANJA_CLARO)
    d.arc((x0 + 3, y0 + 3, x1 - 3, y1 - 3), 25, 105, fill=NARANJA_SOMBRA, width=2)
    # ojos grandes de sorpresa
    if aire:
        oy = y0 + 8
        ojos = ((15, oy, 23, oy + 10), (25, oy, 33, oy + 10))
        mx, my = 24, oy + 16
    elif squash:
        oy = y0 + 5
        ojos = ((12, oy, 21, oy + 10), (27, oy, 36, oy + 10))
        mx, my = 24, oy + 13
    else:
        oy = y0 + 8
        ojos = ((12, oy, 21, oy + 10), (27, oy, 36, oy + 10))
        mx, my = 24, oy + 14
    for ex0, ey0, ex1, ey1 in ojos:
        d.ellipse((ex0, ey0, ex1, ey1), fill=BLANCO, outline=NARANJA_OSC, width=2)
        cx, cy = (ex0 + ex1) // 2, (ey0 + ey1) // 2
        d.rounded_rectangle((cx - 1, cy - 2, cx + 1, cy + 1), radius=1, fill=(34, 22, 16, 255))
        d.point((cx - 1, cy - 1), fill=(255, 255, 255, 255))
    # boca abierta en "o"
    if aire:
        d.ellipse((mx - 3, my - 2, mx + 3, my + 4), fill=(90, 42, 20, 255), outline=NARANJA_OSC, width=2)
        d.ellipse((mx - 1, my + 1, mx + 1, my + 3), fill=(201, 91, 58, 255))
    elif squash:
        d.ellipse((mx - 2, my - 1, mx + 2, my + 3), fill=(90, 42, 20, 255), outline=NARANJA_OSC)
    else:
        d.ellipse((mx - 2, my - 1, mx + 2, my + 4), fill=(90, 42, 20, 255), outline=NARANJA_OSC)
    return im


# ---------- 5. Lanzadardos ----------
NAVY = (26, 42, 62, 255)
CASCO = (52, 92, 132, 255)
CASCO_CLARO = (96, 148, 192, 255)
CASCO_OSC = (34, 62, 92, 255)
TEAL = (74, 178, 158, 255)
TEAL_CLARO = (128, 216, 196, 255)
TEAL_OSC = (48, 140, 124, 255)
BOLSA = (92, 106, 122, 255)
BOLSA_OSC = (54, 64, 78, 255)
MADERA_D = (146, 94, 52, 255)
MADERA_D_OSC = (92, 56, 32, 255)
METAL_D = (158, 168, 180, 255)
METAL_D_OSC = (72, 82, 96, 255)
PLUMA = (246, 162, 52, 255)
PLUMA_CLARO = (255, 208, 108, 255)
FLASH = (255, 224, 110, 255)


def lanzadardos(pose='guard', bob=0):
    im, d = nuevo()
    # piernas en posición abierta
    d.rounded_rectangle((12, 35, 20, 46), radius=2, fill=TEAL, outline=NAVY, width=2)
    d.rounded_rectangle((28, 35, 36, 46), radius=2, fill=TEAL, outline=NAVY, width=2)
    d.line([(14, 43), (18, 43)], fill=TEAL_CLARO)
    d.line([(30, 43), (34, 43)], fill=TEAL_CLARO)
    # carcaj en la espalda con dardos de plumas naranjas
    for bx, by in [(6, 12), (10, 9), (14, 13)]:
        d.line([(bx + 5, by + 9), (bx + 2, by + 2)], fill=MADERA_D_OSC, width=2)
        d.polygon([(bx - 2, by), (bx + 1, by - 3), (bx + 4, by), (bx + 1, by + 2)], fill=PLUMA, outline=MADERA_D_OSC)
        d.point((bx, by), fill=PLUMA_CLARO)
    d.polygon([(4, 22), (13, 16), (19, 31), (9, 36)], fill=CASCO_OSC, outline=NAVY)
    d.line([(7, 24), (12, 20)], fill=CASCO, width=2)
    # cuerpo redondeado turquesa
    d.ellipse((10, 19 + bob, 38, 43), fill=TEAL, outline=NAVY, width=2)
    d.ellipse((14, 22 + bob, 23, 27 + bob), fill=TEAL_CLARO)
    d.arc((12, 22 + bob, 36, 41), 25, 115, fill=TEAL_OSC, width=2)
    # cinturón con bolsas de munición
    d.line([(12, 33 + bob), (36, 35 + bob)], fill=BOLSA_OSC, width=2)
    for px in (14, 19, 24, 29):
        d.rounded_rectangle((px, 34 + bob, px + 4, 39 + bob), radius=1, fill=BOLSA, outline=BOLSA_OSC)
        d.point((px + 1, 35 + bob), fill=(140, 154, 170, 255))
    # casco redondeado azul con banda y brillo
    d.pieslice((10, 6 + bob, 38, 36 + bob), 180, 360, fill=CASCO, outline=NAVY, width=2)
    d.rounded_rectangle((9, 18 + bob, 39, 23 + bob), radius=1, fill=CASCO_OSC, outline=NAVY)
    d.arc((13, 9 + bob, 33, 28 + bob), 205, 265, fill=CASCO_CLARO, width=2)
    d.ellipse((15, 11 + bob, 21, 14 + bob), fill=CASCO_CLARO)
    d.line([(25, 8 + bob), (25, 18 + bob)], fill=CASCO_OSC)
    # pañuelo anudado a la izquierda
    d.polygon([(9, 20 + bob), (2, 15 + bob), (5, 23 + bob)], fill=CASCO, outline=NAVY)
    d.polygon([(9, 22 + bob), (3, 28 + bob), (10, 26 + bob)], fill=CASCO_OSC, outline=NAVY)
    d.ellipse((7, 18 + bob, 13, 24 + bob), fill=CASCO, outline=NAVY)
    d.point((11, 20 + bob), fill=CASCO_CLARO)
    # ojos furiosos y boca seria
    for ex in (16, 26):
        d.ellipse((ex, 22 + bob, ex + 6, 29 + bob), fill=BLANCO)
        d.rectangle((ex + 3, 24 + bob, ex + 5, 28 + bob), fill=NEGRO)
        d.point((ex + 3, 24 + bob), fill=(255, 255, 255, 255))
    d.line([(14, 21 + bob), (22, 23 + bob)], fill=NAVY, width=2)
    d.line([(34, 21 + bob), (26, 23 + bob)], fill=NAVY, width=2)
    d.line([(23, 31 + bob), (27, 31 + bob)], fill=NAVY, width=1)
    # cerbatana / lanzadardos y manos
    if pose == 'reload':
        # baja el arma y toma un dardo del carcaj
        d.polygon([(20, 30 + bob), (40, 36 + bob), (39, 40 + bob), (19, 34 + bob)], fill=MADERA_D, outline=MADERA_D_OSC)
        d.rounded_rectangle((38, 34 + bob, 45, 41 + bob), radius=1, fill=METAL_D, outline=METAL_D_OSC)
        d.line([(40, 35 + bob), (40, 40 + bob)], fill=METAL_D_OSC)
        d.line([(42, 35 + bob), (42, 40 + bob)], fill=METAL_D_OSC)
        d.ellipse((29, 31 + bob, 36, 38 + bob), fill=TEAL, outline=NAVY)
        d.ellipse((16, 29 + bob, 23, 35 + bob), fill=TEAL, outline=NAVY)
        # dardo nuevo en la mano
        d.line([(18, 28 + bob), (26, 26 + bob)], fill=MADERA_D_OSC, width=1)
        d.polygon([(16, 28 + bob), (19, 24 + bob), (22, 26 + bob), (19, 29 + bob)], fill=PLUMA, outline=MADERA_D_OSC)
    else:
        gy = 25 + bob - (1 if pose == 'aim' else 0)
        # culata y cañón de madera
        d.rounded_rectangle((16, gy, 43, gy + 4), radius=1, fill=MADERA_D, outline=MADERA_D_OSC)
        d.line([(19, gy + 1), (34, gy + 1)], fill=(186, 128, 78, 255))
        # boquilla metálica con anillos
        d.rounded_rectangle((38, gy - 1, 45, gy + 5), radius=1, fill=METAL_D, outline=METAL_D_OSC)
        for rx in (40, 42):
            d.line([(rx, gy), (rx, gy + 4)], fill=METAL_D_OSC)
        d.rectangle((45, gy + 1, 47, gy + 3), fill=METAL_D_OSC)
        if pose == 'aim':
            # mira brillante en la punta
            d.point((46, gy), fill=FLASH)
            d.point((45, gy - 1), fill=CHISPA)
            d.point((47, gy + 1), fill=CHISPA)
        # manos turquesa sujetando el arma
        d.ellipse((28, gy - 1, 35, gy + 6), fill=TEAL, outline=NAVY)
        d.ellipse((13, gy + 1, 20, gy + 7), fill=TEAL, outline=NAVY)
    if pose == 'shoot':
        # fogonazo en la boca del arma y humo
        gy = 25 + bob - 1
        d.polygon([(47, gy + 2), (43, gy - 3), (44, gy + 2), (41, gy + 6)], fill=FLASH)
        d.polygon([(47, gy + 2), (42, gy - 1), (43, gy + 2)], fill=(255, 250, 220, 255))
        d.point((40, gy - 4), fill=(220, 226, 232, 200))
        d.point((39, gy - 6), fill=(220, 226, 232, 150))
    return im


def dardo_frame():
    """Dardo en vuelo mirando a la derecha; centro en (24, 24)."""
    im = Image.new("RGBA", (F, F), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # punta metálica
    d.polygon([(34, 21), (42, 24), (34, 27), (32, 24)], fill=METAL_D, outline=METAL_D_OSC)
    d.line([(35, 24), (39, 24)], fill=(235, 242, 248, 255))
    # asta de madera
    d.rounded_rectangle((15, 23, 36, 25), radius=1, fill=MADERA_D, outline=MADERA_D_OSC)
    # plumas naranjas arriba y abajo
    d.polygon([(8, 24), (15, 18), (20, 19), (16, 24)], fill=PLUMA, outline=MADERA_D_OSC)
    d.polygon([(8, 24), (15, 30), (20, 29), (16, 24)], fill=PLUMA, outline=MADERA_D_OSC)
    d.line([(12, 21), (17, 20)], fill=PLUMA_CLARO)
    d.line([(12, 27), (17, 28)], fill=PLUMA_CLARO)
    d.rectangle((6, 23, 9, 25), fill=MADERA_D_OSC)
    return im


frames = [
    lanza_patrulla(0), lanza_patrulla(1), lanza_aviso(), lanza_embestida(0), lanza_embestida(1), lanza_cansado(),
    picos(0), picos(-1, destello=True),
    lanzarrocas_reposo(), lanzarrocas_apunta(), lanzarrocas_recarga(),
    saltarin(), saltarin(squash=1), saltarin(aire=True),
    lanzadardos('guard', 0), lanzadardos('guard', 1), lanzadardos('aim', 1), lanzadardos('shoot', 0), lanzadardos('reload', 0),
    dardo_frame()
]

hoja = Image.new("RGBA", (F * len(frames), F), (0, 0, 0, 0))
for i, fr in enumerate(frames):
    hoja.paste(fr, (i * F, 0))
hoja.save(os.path.join(BASE, "enemigos.png"))

escala = 4
cols = 10
filas = (len(frames) + cols - 1) // cols
prev = Image.new("RGBA", (F * cols * escala, F * filas * escala), (143, 199, 232, 255))
for i, fr in enumerate(frames):
    r, c = divmod(i, cols)
    prev.alpha_composite(fr.resize((F * escala, F * escala), Image.NEAREST), (c * F * escala, r * F * escala))
prev.save(os.path.join(BASE, "_preview_enemigos.png"))
print("enemigos.png", hoja.size, "frames", len(frames))
