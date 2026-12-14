# Slime Game

Juego de plataformas 2D en Canvas 2D con un slime de protagonista. El controlador está inspirado en el feel de Celeste (PICO-8): salto variable, coyote time, buffer, dash en 8 direcciones, paredes e impacto.

## Estado actual

Jugable de principio a fin: **correr, saltar, dash, paredes, enemigos, vidas y meta**.

## Jugar

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Abre <http://127.0.0.1:8000/>.

## Controles

- `←` `→` moverse
- `Espacio` o `Z` saltar (mantén para saltar más alto)
- `X` dash; con flechas, en 8 direcciones
- `R` reiniciar el nivel

## Objetivo

Llegar a la **estrella dorada** de la plataforma más alta. El HUD muestra dashes, velocidad vertical, coyote, intentos, tiempo y corazones.

## Enemigos

| Enemigo | Comportamiento | Cómo se le vence |
|---|---|---|
| **Cuadrado rojo con lanza** | Persigue y embiste de cerca; no cae de las plataformas | Pisarlo por arriba o dash |
| **Lanzarrocas** | Quieto; lanza rocas en parábola cada 2 s | Pisarlo o dash |
| **Slime negro con picos** | Avanza lento hacia ti | **Solo dash** (pisarlo hace daño) |

Tienes 3 corazones. Al recibir daño: retroceso, 1 s de invulnerabilidad, hit-stop y sacudida.

## Archivos

- `controller.js` — física y feel (constantes en `C`). `controller.test.js` — 8 pruebas.
- `enemies.js` — lógica de los tres enemigos. `enemies.test.js` — 4 pruebas.
- `escena.js` — nivel: plataformas, colinas, props, slime animado, enemigos, meta, efectos.
- `index.html` — página con el canvas.
- `generar_slime.py` → `slime.png` (9 frames de 32×32). Vista: `_preview_slime.png`.
- `generar_bloques.py` → `bloques.png` (6 bloques de 32×32). Vista: `_preview_bloques.png`.
- `cueva.html` + `cueva.js` — prueba de arte: cueva luminosa procedural (fondo, aún no integrada al nivel).

## Pruebas

```powershell
node --test controller.test.js enemies.test.js
```

## Pendiente

- Arte con sprites propios para los enemigos (ahora son formas dibujadas).
- Parpadeo visual durante la invulnerabilidad.
- Mover el lanzarrocas para que no lo tape el pozo.
- Integrar la cueva como nivel o fondo.
- Efectos: squash & stretch completo, estela del dash con color por estado.
