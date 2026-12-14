# Slime Game

Juego de plataformas 2D en Canvas 2D con un slime de protagonista. El controlador está inspirado en el feel de Celeste (PICO-8): salto variable, coyote time, buffer, dash en 8 direcciones y paredes.

## Jugar

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Abre <http://127.0.0.1:8000/> (o la carpeta donde se sirva este proyecto).

## Controles

- `←` `→` moverse
- `Espacio` o `Z` saltar (mantén para saltar más alto)
- `X` dash; con flechas, en 8 direcciones
- `R` reiniciar el nivel

Objetivo: llegar a la estrella dorada de la plataforma más alta. El HUD muestra dashes, velocidad vertical, coyote, intentos y tiempo.

## Archivos

- `controller.js` — física y feel (corazón del juego). Constantes en `C`.
- `controller.test.js` — 8 pruebas con `node --test controller.test.js`.
- `escena.js` — escena de prueba: plataformas, colinas, props, slime animado, meta, efectos.
- `index.html` — página con el canvas.
- `generar_slime.py` — genera `slime.png` (9 frames de 32×32) y `_preview_slime.png`.
- `slime.png` — hoja de sprites del protagonista.

## Pruebas

```powershell
node --test controller.test.js
```
