# Slime Game

Juego de plataformas 2D en Canvas 2D con un slime de protagonista. El controlador está inspirado en el feel de Celeste (PICO-8): salto variable, coyote time, buffer, dash en 8 direcciones, paredes e impacto.

## Estado actual

Jugable de principio a fin con **tres mapas** de scroll horizontal, cámara con parallax, checkpoints, récords locales y sonido procedural: **correr, saltar, dash, paredes, cinco enemigos con reacciones propias, trampas, vidas, estrellas coleccionables y meta**. El nivel 1 es un tutorial de 6 tramos con 30 estrellas, 2 banderitas, río, castillo que crece al fondo y puerta de meta.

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
- `Enter` saltar la espera y pasar al siguiente nivel al llegar a la meta
- `C` cambiar el color del slime (o clic en las muestras de color bajo el canvas)
- `M` silenciar / activar sonido

## Mapas

1. **Pradera** (4900 px, 6 tramos): rediseño tutorial con nubes, sol dorado, árboles y castillo al horizonte que crece con el avance. **30 estrellas** (5+5+4+11+5) que dibujan la ruta buena, **2 banderitas** de punto de control (x=1330 y x=3330), **2 lanceros** (tramo 3 y 5), **1 casco de punta** (plataforma del tramo 4), **río con puente de madera** (caer al agua = −1 vida y vuelves a la banderita), **2 hoyos de pinchos**, un hueco ancho opcional con 3 estrellas que solo se recogen con dash, una plataforma alta opcional con 3 estrellas y una **cascada secreta** con una estrella grande escondida. Letreros de madera enseñan a moverse, saltar, «¡cuidado!», «CASTILLO →», «¡no le caigas encima!» y «dash →». Al final, puerta del castillo con atrio; resultados con tiempo, intentos, estrellitas y vidas: con **20 o más estrellitas** se obtiene la **estrella grande del nivel** (desbloquea protagonistas).
2. **Cueva luminosa** (2200 px): todo el nivel dentro de la cueva procedural repetida como pared lejana, bloques de piedra y ambiente de cascada/gotas. Dos lanceros, dos cascos con punta, un lanzadardos, un lanzarrocas y un saltarín, más trampas del techo y de suelo.
3. **Ruinas del atardecer** (2600 px): cielo de atardecer con sol bajo y colinas violetas; la ruta más larga y con más enemigos (dos lanceros, dos cascos con punta, dos lanzadardos, dos lanzarrocas y un saltarín).

## Objetivo

Llegar a la **estrella dorada** al final de cada mapa. Al tocarla suena la melodía, se guarda el mejor tiempo del nivel (en `localStorage`) y se pasa automáticamente al siguiente (`Enter` lo salta al instante; en el nivel 1 la pantalla de resultados dura 4.5 s para leer estrellitas y récord). Tras el tercer mapa se muestra «¡Juego completado!» y `Enter` vuelve al inicio. `R` repite el nivel actual desde el principio (en el nivel 1 también reinicia estrellas y banderitas).

En el nivel 1 las estrellas se recogen tocándolas con el centro del slime; las banderitas activan el punto de control y al caer en un hoyo o al río se pierde 1 vida y se reaparece en la última banderita. Si pierdes todas las vidas también vuelves a la banderita con 3 corazones. En los otros mapas se reaparece en el último sitio pisado.

El HUD (en coordenadas de pantalla) muestra nivel y nombre del mapa, contador `★ X/30` (y `✦` si se encontró el secreto) en el nivel 1, dashes, velocidad vertical, coyote, intentos, tiempo, corazones y una barra de progreso con la marca del último checkpoint. El slime hace una animación de festejo al ganar.

Para probar un mapa directo desde la consola del navegador: `__njNivel(1)`, `__njNivel(2)` o `__njNivel(3)`. Estado del nivel 1: `__njEstado()`.

## Enemigos

Orden de presentación en el mapa: lancero, slime con casco de punta, lanzadardos, lanzarrocas y saltarín.

| Enemigo | Comportamiento | Cómo se le vence |
|---|---|---|
| **Lancero** (cuadrado rojo con lanza) | Patrulla su plataforma; si te ve de frente y a su altura (4.5 m), se agacha, le brillan los ojos y avisa 0.4 s; luego embiste a 2.75× la velocidad de patrulla hasta donde estabas, chocar con una pared o el borde. Queda cansado 0.8 s y vuelve a patrullar. | Pisarlo por arriba o dash. Se evita saltando la embestida, acercándose por la espalda o pasando durante la recuperación. |
| **Slime con casco de punta** | Slime morado dormilón que patrulla lento de un lado a otro de su plataforma, sin perseguir. Lleva un casco de acero con una punta que brilla. | **Solo dash**: caerle encima o tocarlo por los lados daña. |
| **Lanzarrocas** | Gólem de piedra fijo. En reposo a más de 5 m; dentro del radio levanta la roca y apunta 0.5 s, luego la lanza en arco hacia el punto donde estabas (con sombra marcando la caída) y recarga 1.75 s. Si sales de 5 m, cancela y vuelve a reposo. | Pisarlo o dash. Se evita entrando y saliendo del radio para gastar el lanzamiento. |
| **Saltarín** | Bolita naranja quieta en el suelo. Si saltas a menos de 2.5 m, salta al instante a tu altura para interceptarte sin perseguirte; al caer descansa 0.7 s. | Dash, o pisarlo solo cuando está en el suelo (en el aire te daña). Se evita corriendo por el suelo sin saltar o con un amago. |
| **Lanzadardos** | Slime turquesa con casco, carcaj y cerbatana. Quieto y mirando hacia un lado: **sin límite de distancia**, si estás a su frente, a la altura de su dardo (misma plataforma o salto a su nivel) y sin paredes ni plataformas en medio, apunta 0.5 s con un brillo en la boca del arma y dispara un dardo horizontal recto; recarga 1.6 s. Si sales de su vista antes de disparar, cancela el apuntado. | Pisarlo por arriba o dash (de lado daña). Se evita pasando por detrás, saltando el dardo o saliendo de su línea de tiro. |

Tienes 3 corazones. Al recibir daño: retroceso (salvo rocas), 1 s de invulnerabilidad con parpadeo, hit-stop y sacudida. Las distancias usan 1 m = 84 px (los 5 m del lanzarrocas son su alcance de 420 px).

## Trampas

### Del techo: estalactitas y piedras caedoras

Cuelgan del borde superior del mapa: **estalactitas** de piedra (5 en Cueva luminosa y 5 en Ruinas del atardecer) y **piedras caedoras**, bolas de piedra con púas y cara enojada sujetas por una cadena (2 en cada uno de esos mapas). El nivel 1 Pradera no usa trampas del techo: sus peligros son el río, los hoyos de pinchos y los enemigos. Comparten el mismo ciclo:

1. **Aviso (0.45 s)**: tiembla, se agrieta o tensa la cadena con chispas, suelta piedritas y suena su propio aviso (crujido de piedra o cascabeleo de cadena); aparece una sombra en el punto de impacto.
2. **Caída**: se suelta y acelera con líneas de velocidad y un silbo descendente.
3. **Impacto**: se rompe en escombros con polvo, sacudida de cámara y golpe grave; si te pilla cayendo te quita un corazón con retroceso e invulnerabilidad.
4. **Reaparición**: a los 3.5 s vuelve a colgarse del techo (y se reactiva si sigues debajo).

Se esquivan siguiendo en movimiento: si cruzas la zona sin detenerte, caen detrás de ti.

### Pinchos del suelo

Trampa de tablón de madera con tres pinchos dorados (3 en Cueva y 3 en Ruinas; Pradera no tiene). Ciclo repetido con fases desfasadas entre trampas: **recogidos 1.6 s** → **aviso 0.35 s** (asoman las puntas, saltan chispas y suena un clic) → **activos 1.1 s** (salen con un “shink” metálico; dañan de pie o al caer encima) → **recogiéndose 0.15 s**. Se saltan por encima; al golpear empujan hacia atrás y hacia arriba.

### Rodillo serrado

Tronco con púas de metal que rueda de un lado a otro por su plataforma (2 en Cueva y 2 en Ruinas, por el suelo; Pradera no tiene). Gira con animación de 8 frames, da la vuelta en sus límites o antes de caerse del borde y suena un traqueteo cuando está cerca. Se salta por encima; al golpear empuja en la dirección en que rueda.

### Charco ácido

Charco morado burbujeante (3 en Cueva y 3 en Ruinas; Pradera no tiene) con 4 frames de animación, vapor, burbujas que suben y un gorgoteo suave cuando estás cerca. Daña al pisarlo o al caer dentro con un siseo y empuje hacia arriba; se salta por encima.

Al reaparecer o reiniciar el nivel, todas las trampas vuelven a su estado inicial. En el nivel 1 Pradera los **hoyos de pinchos** (2) son fosos con pinchos en el fondo: caer en ellos o en el río cuesta 1 vida y devuelve a la última banderita.

## Archivos

- `controller.js` — física y feel (constantes en `C`). `controller.test.js` — 8 pruebas.
- `enemies.js` — lógica de los cinco enemigos (patrulla, aviso/embestida/recuperación, apuntado/recarga, salto reflejo, línea de visión y dardos del lanzadardos). `enemies.test.js` — 14 pruebas.
- `trampas.js` — lógica de las trampas del techo: estalactitas y piedras caedoras (aviso, caída, impacto, rotura y reaparición). `trampas.test.js` — 7 pruebas.
- `peligros.js` — lógica de las trampas de suelo: pinchos con ciclo, rodillo serrado que patrulla y charco ácido con burbujas. `peligros.test.js` — 6 pruebas.
- `camara.js` — cámara horizontal con clamp al mapa. `camara.test.js` — 1 prueba.
- `escena.js` — motor de niveles: datos de los tres mapas (plataformas, enemigos, meta, tema), nivel 1 con estrellas, banderitas, letreros, río/puente, hoyos, castillo creciente, puerta de meta y resultados; fondos por tema (nubes, sol, árboles, castillo procedural), progresión, récords, slime con squash & stretch y festejo, estela por estado, HUD y disparo de sonidos.
- `nivel1.test.js` — 4 pruebas de regresión del nivel 1: conteos, saltos obligatorios alcanzables, arcos de estrellas y estrellas solo con dash.
- `generar_estrellas.py` → `estrella.png` (32×32, 6 frames de destellos) y `estrella_grande.png` (48×48, 4 frames). Vistas: `_preview_estrella.png`, `_preview_estrella_grande.png`.
- `sonido.js` — sonidos procedurales con Web Audio API (sin archivos): voz propia para el slime, cada enemigo y el nivel (viento exterior que se cruza con la cascada y las gotas de la cueva, checkpoint y meta). El audio arranca con la primera tecla o clic; `M` silencia y recuerda la preferencia.
- `index.html` — página con el canvas.
- `generar_slime.py` → `slime.png` (10 paletas × 9 frames de 48×48: verde, azul, rosa, naranja, morado, rojo, amarillo, turquesa, blanco y negro; contorno grueso, ojos grandes con brillos, boca con lengua y destellos). El color elegido se guarda en `localStorage` (`slime-color`) y tiñe también la estela en el suelo. Vista: `_preview_slime.png`.
- `generar_bloques.py` → `bloques.png` (6 bloques de 32×32). Vista: `_preview_bloques.png`.
- `generar_enemigos.py` → `enemigos.png` (20 frames de 48×48 con el diseño del arte conceptual: lancero rojo furioso, slime morado con casco de acero, gólem de piedra, saltarín naranja y lanzadardos turquesa con carcaj y cerbatana, más el dardo en vuelo; incluye guardia, aviso/embestida, cansancio, apuntado, disparo con fogonazo, recarga y salto). Vista: `_preview_enemigos.png`.
- `generar_trampas.py` → `trampas.png` (12 frames de 48×48: estalactita 0-5 y piedra caedora 6-11), `pinchos.png` (5 frames), `rodillo.png` (8 frames de giro) y `acido.png` (4 frames de burbujeo). Vistas: `_preview_trampas.png`, `_preview_pinchos.png`, `_preview_rodillo.png`, `_preview_acido.png`.
- `cueva.html` + `cueva.js` — arte de la cueva luminosa procedural; `cueva.js` expone `dibujarCueva(ctx, W, H)` y `cueva.html` es su vista previa. En el nivel se usa como fondo del tramo final.
- `IDEAS.md` — ideas y conceptos pendientes (incluye los 5 jefes finales). `JEFES_TAREAS.md` — plan detallado de tareas, movimiento y animaciones para crear a los 5 jefes uno por uno (aún sin implementar).

## Pruebas

```powershell
node --test controller.test.js enemies.test.js camara.test.js trampas.test.js peligros.test.js nivel1.test.js
```

## Pendiente

Sin pendientes de la lista anterior. Siguientes ideas en `IDEAS.md`.
