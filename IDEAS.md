# Ideas pendientes

## Cámara con scroll horizontal (mapa tipo Mario)

**Estado:** idea, sin implementar. El nivel actual mide 800×450 (una sola pantalla).

### Qué se quiere

Un mapa mucho más ancho que la pantalla (por ejemplo 2400×450). La cámara sigue al slime en horizontal y el escenario avanza con él, como en Mario Bros. Sin scroll vertical: la altura sigue siendo 450.

### Diseño concreto

- **Mapa:** `MAP_W = 2400`. Suelo continuo de -10 a 2400. Plataformas repartidas a lo largo (reutilizar el patrón de la escena actual y añadir 8–10 más), dos pilares de piedra en x≈640 y x≈1450.
- **Cámara:** `cam.x = clamp(p.x - W / 2, 0, MAP_W - W)`. Se actualiza al final de `update()`.
- **Dibujo:** el cielo, las colinas y el sol se pintan en coordenadas de pantalla (no se mueven o con parallax suave `-cam.x * 0.25`); a partir de ahí `ctx.translate(-Math.round(cam.x) + ox, oy)` para todo el mundo: plataformas, props, enemigos, estela, partículas, slime, meta.
- **Meta:** al final del mapa (x≈2320).
- **Enemigos:** repartidos por tramos (por ejemplo cuadrado rojo en 880, slime con picos en 1330, lanzarrocas en 1850) y reiniciarlos al reaparecer.
- **`R`:** además de reiniciar la partida, `cam.x = 0`.
- **HUD:** se dibuja después del `restore()`, en coordenadas de pantalla.

### Mejoras asociadas (opcionales)

- Parallax en dos capas de colinas (0.15 y 0.35).
- Minimapa o barra de progreso del nivel.
- Puntos de control: al caer, reaparecer en la última plataforma pisada en vez de al principio.

### Criterio de listo

El slime puede recorrer 2400 px, la cámara no deja ver fuera del mapa, el HUD no se mueve y todos los enemigos y la meta se ven al llegar a su tramo.
