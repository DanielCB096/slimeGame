"""Genera la hoja de sprites del slime protagonista (32x32, 9 frames).

Frames: 0-1 idle, 2-5 correr, 6 salto, 7 caída, 8 dash.
Salida: slime.png (288x32) y _preview_slime.png (ampliada).
"""
from PIL import Image, ImageDraw
import os

BASE = os.path.dirname(os.path.abspath(__file__))
F = 32
OUTLINE = (35, 96, 58, 255)
BODY = (79, 179, 107, 255)
DARK = (46, 140, 84, 255)
LIGHT = (155, 227, 143, 255)
SHINE = (232, 255, 214, 255)
EYE = (22, 30, 46, 255)
WHITE = (250, 252, 245, 255)


def frame(box, eyes, look=(0, 0), streak=False, shadow=True, eye_size=(3, 4)):
    im = Image.new("RGBA", (F, F), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = box
    if shadow:
        d.ellipse((5, 28, 27, 31), fill=(30, 60, 45, 90))
    if streak:
        d.rectangle((0, y0 + 6, 5, y0 + 9), fill=LIGHT)
        d.rectangle((0, y0 + 13, 3, y0 + 15), fill=BODY)
    d.ellipse(box, fill=BODY, outline=OUTLINE, width=2)
    d.arc(box, 190, 260, fill=DARK, width=2)
    d.ellipse((x0 + 4, y0 + 3, x0 + 11, y0 + 7), fill=LIGHT)
    d.ellipse((x0 + 5, y0 + 4, x0 + 8, y0 + 5), fill=SHINE)
    cx = (x0 + x1) // 2
    ey = y0 + (y1 - y0) // 3 + 2
    ew, eh = eye_size
    for dx in (-6, 2):
        ex = cx + dx + look[0]
        d.rectangle((ex, ey + look[1], ex + ew, ey + eh + look[1]), fill=EYE)
        d.point((ex, ey + look[1]), fill=WHITE)
    return im


frames = [
    frame((5, 12, 27, 30), 0),                      # 0 idle A
    frame((4, 14, 28, 30), 0),                      # 1 idle B (más chato)
    frame((6, 12, 28, 30), 0, look=(1, 0)),         # 2 correr
    frame((4, 13, 27, 30), 0, look=(1, 0)),         # 3
    frame((6, 11, 28, 30), 0, look=(1, 0)),         # 4
    frame((4, 14, 27, 30), 0, look=(1, 0)),         # 5
    frame((6, 7, 26, 30), 0, look=(0, -1), shadow=False),   # 6 salto
    frame((2, 15, 30, 30), 0, look=(0, 1), eye_size=(4, 5)),  # 7 caída
    frame((3, 14, 27, 29), 0, look=(1, 0), streak=True),     # 8 dash
]

hoja = Image.new("RGBA", (F * len(frames), F), (0, 0, 0, 0))
for i, fr in enumerate(frames):
    hoja.paste(fr, (i * F, 0))
hoja.save(os.path.join(BASE, "slime.png"))

escala = 6
prev = Image.new("RGBA", (F * len(frames) * escala, F * escala), (143, 199, 232, 255))
for i, fr in enumerate(frames):
    prev.alpha_composite(fr.resize((F * escala, F * escala), Image.NEAREST), (i * F * escala, 0))
prev.save(os.path.join(BASE, "_preview_slime.png"))
print("slime.png", hoja.size, "frames", len(frames))
