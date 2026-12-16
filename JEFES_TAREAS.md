# Tareas para crear a los 5 jefes finales

**Estado:** planificación (nada implementado todavía). Las ideas están en `IDEAS.md`.

Este documento desglosa el trabajo para construir a los cinco jefes **uno por uno**, con el detalle de arenas, movimiento, estados, animaciones, sonidos, pruebas y criterios de aceptación. Los números (velocidades, tiempos, distancias) son **valores iniciales propuestos** para ajustar al probar.

---

## Convenciones del juego (base para el diseño)

- Lienzo lógico **800×450**, paso fijo **1/30 s**, 1 m = 84 px.
- Slime jugador: sprite 48×48; cuerpo ≈ 38 px de alto y ±10 px de ancho; correr 90 px/s; salto 230 px/s (gravedad 405 al subir manteniendo y 900 al bajar) → altura máxima ≈ 65 px; dash 240 px/s durante 0.15 s (36 px) en 8 direcciones, 1 carga que se recarga en el suelo.
- Los jefes **no reciben daño por dash ni por pisotón** (el jugador no los ataca con el cuerpo: el contacto con el jefe daña al slime, salvo en estados indicados). Se vencen usando el entorno, como dice cada concepto.
- El jugador tiene 3 corazones; al recibir daño: retroceso, 1 s de invulnerabilidad con parpadeo, hit-stop y sacudida.
- Cámara fija en las arenas de jefe (pantalla única, `cam.x = 0`).
- Sonido procedural con `sonido.js` (Web Audio, sin archivos), con `M` para silenciar.
- Sprites generados con Python/PIL (patrón de `generar_enemigos.py` / `generar_trampas.py`), con preview `_preview_*.png`.
- Pruebas de lógica pura con `node --test` (patrón de `enemies.test.js`, `trampas.test.js`, `peligros.test.js`).

---

## Fase 0 — Base común de jefes (hacer antes que cualquier jefe)

### Tareas

- [ ] **T0-01 — Formato de arena de jefe.** Definir en datos una arena de pantalla fija (800×450): suelo, plataformas, paredes, hazards propios, spawn del jugador, punto de salida. Sin scroll de cámara.
- [ ] **T0-02 — Módulo `jefes.js` (lógica pura).** API base: `crearJefe(tipo, arena)`, `actualizarJefe(j, player, dt, solidAt)`, `tocaJefe(j, player)`, `estadoJefe(j)`. Cada jefe tendrá su propia función de actualización y pruebas sin DOM.
- [ ] **T0-03 — Modo jefe en escena (`escenaJefe.js` o modo dentro de `escena.js`).** Reutilizar `controller.js`, `sonido.js` y el dibujo del slime; desactivar enemigos normales, trampas de nivel, meta y récords mientras dure el jefe. `R` reinicia el jefe; respawn al morir = reinicio limpio de la arena.
- [ ] **T0-04 — Acceso y progresión.** Decidir cómo se entra: propuesta → tras superar el mapa 3 se abre el «Piso de los jefes» y se encadenan 1→5; añadir hook de consola `__njJefe(n)` para probar cada jefe directo.
- [ ] **T0-05 — HUD de jefe.** Nombre del jefe, indicador de salud/fases (estrellas, pilares, pinchazos, válvulas o avances), mensaje de victoria/derrota y pista de estrategia la primera vez.
- [ ] **T0-06 — Generador `generar_jefes.py`.** Un PNG por jefe (`jefe_lancero.png`, `jefe_lanzarrocas.png`, `jefe_saltarin.png`, `jefe_guardian.png`, `jefe_capitan.png`) con frames de 96×96 (Guardián 144×144), ancla en los pies (centro-abajo), más previews y hojas auxiliares (rocas, dardos, válvulas, techo con pinchos, pilares).
- [ ] **T0-07 — Piezas reutilizables.** Pinchos (suelo/techo/pared), charco ácido, rocas gigantes, dardos y válvulas comparten estilo visual y helpers de dibujo/partículas con las trampas existentes.
- [ ] **T0-08 — Sonidos de jefe.** Convención de nombres `jefeX...` en `sonido.js`; reutilizar `slimeDano`, `impactoDash`, etc. Bocinas, golpes grandes, crujidos y jingles de derrota con la misma mezcla maestra.
- [ ] **T0-09 — Partículas y feedback.** Ampliar `particles` para aceptar colores, gravedad y formas (estrellas, polvo, astillas, plumas) y helpers de sacudida/hit-stop/flash reutilizables.
- [ ] **T0-10 — Pruebas base y checklist de aceptación por jefe.** Un archivo `jefes.test.js` con una sección por jefe; correr toda la suite existente + la nueva.
- [ ] **T0-11 — Ajuste de dificultad.** Registro de tiempos/daño recibido y teclas de debug (`__njJefe`, `__njIr`) para probar rápido cada estado.

**Listo cuando:** existe una arena de prueba con un jefe dummy (sin ataques) que se integra, se dibuja con sprite, suena, se reinicia con `R` y no rompe los 3 mapas ni los tests existentes.

---

## Orden recomendado de implementación

1. **El Rey Lancero** (jefe de embestida y finta; enseña el ritmo de aviso→castigo).
2. **La Madre Lanzarrocas** (posicionamiento con rocas y pilares).
3. **El Saltarín Mayor** (espejo de saltos y techo con pinchos).
4. **El Guardián del Ácido** (arena vertical con líquido que sube y válvulas).
5. **El Capitán Cerbatana** (el más complejo: patrones de ráfagas, escalones temporales y estado sin aire).

Cada jefe se termina (arte + lógica + escena + sonido + pruebas + pulido) antes de empezar el siguiente.

---

## Jefe 1 — El Rey Lancero

**Idea:** embiste como el Lancero normal, pero gigante y con corona. Arena con paredes con pinchos a los lados; el jugador se para frente a la pared, el rey avisa ~0.6 s, embiste, el jugador salta y el rey se estrella contra los pinchos. Tres estrelladas y cae. En la segunda fase a veces finta.

### Arena propuesta

- Pantalla fija 800×450; suelo continuo en y=390.
- **Pinchos en las dos paredes laterales**: zonas x=0..38 y x=762..800, desde y≈300 hasta el suelo; dañan al jugador si las toca (1 corazón, empuje hacia el centro).
- El rey patrulla el centro (x≈300..500) y siempre mira hacia donde está el jugador.

### Movimiento y estados

| Estado | Duración / disparo | Movimiento | Sale a |
|---|---|---|---|
| `patrulla` | continua | Camina lento (30 px/s) entre x=320 y x=480; se gira hacia el jugador | `aviso` si el jugador está en el suelo a ≤520 px |
| `aviso` | 0.6 s | Quieto, se agacha y baja la lanza; tiembla; ojos brillan | `embestida` (si es aviso real) o `finta` (solo fase 2) |
| `finta` | 0.45 s | Se incorpora con burla, se ríe; no se mueve | `patrulla` |
| `embestida` | hasta chocar con la pared | Corre a 240 px/s en línea recta hacia la pared del lado del jugador (dirección fijada al iniciar); deja estela y polvo | `estrellada` al tocar pinchos de pared o `aturdido` si algo la detiene |
| `estrellada` | 0.5 s | Se aplasta contra los pinchos, rebota 30 px hacia el centro; salen estrellas y chispas | `aturdido` |
| `aturdido` | 1.1 s | Tambaleándose con ojos de espiral y estrellas girando; no daña al tocarlo | `vuelve` |
| `vuelve` | hasta x∈[360,440] | Camina de vuelta al centro a 55 px/s | `patrulla` |
| `derrota` | 1.8 s (one-shot) | Se cae de espaldas, la corona sale rodando, estrellas y polvo | fin (victoria) |

- **Golpes:** `golpes` empieza en 0; cada `estrellada` suma 1; con `golpes >= 3` → `derrota`.
- **Fases:** fase 1 con `golpes < 1` (o `< 2`, ajustar); fase 2 desde el primer choque: corona torcida, capa rota, velocidad de embestida +10 % y **finta** con probabilidad 35 % en cada aviso (nunca dos fintas seguidas para que sea justo).
- **Choque con el jugador:** si el cuerpo del rey (hitbox 44×42 px anclada a sus pies) toca al slime durante cualquier estado salvo `aturdido`/`vuelve`/`derrota`, daña con retroceso lateral. El hitbox de 42 px de alto permite saltar por encima (salto máximo ≈65 px).
- **Pared con pinchos:** al llegar a la zona de pinchos laterales durante `embestida` → `estrellada`; el jugador no puede refugiarse dentro de los pinchos (esas zonas lo dañan).

### Animaciones (hoja `jefe_lancero.png`, frames 96×96, ancla pies en (48, 90))

| Animación | Frames | Reproducción | Detalle |
|---|---|---|---|
| `patrulla` | 4 | loop 8 fps | Cuerpo rojo grande con corona dorada, capa ondeando (2 posiciones), lanza dorada al hombro; pasos pesados |
| `aviso` | 3 | one-shot 0.6 s (5 fps) | Se agacha, lanza baja apuntando al frente, cejas más fruncidas, ojos con brillo amarillo, corona vibra |
| `finta` | 2 | one-shot 0.45 s | Se endereza con sonrisa burlona y ceja levantada; la capa se acomoda |
| `embestida` | 4 | loop 12 fps | Inclinado hacia delante, lanza al frente, chispas amarillas y líneas de velocidad, polvo en los pies |
| `estrellada` | 4 | one-shot 0.5 s | Aplastado contra la pared, ojos en X, estrellas amarillas orbitando, pinchos de la pared vibran, corona saltando |
| `aturdido` | 2 | loop 6 fps | Sentado/tambaleante, ojos de espiral, estrellas girando alrededor de la corona |
| `vuelve` | 4 | loop 8 fps | Caminata lenta de espaldas/girado hacia el centro, corona torcida, capa rasgada |
| `derrota` | 6 | one-shot 12 fps | Cae de espaldas, la corona rueda por el suelo, polvo y estrellas, la lanza cae al lado |

### Sonidos

- `reyAviso`: corneta grave corta + tintineo de corona.
- `reyCarga`: pisada fuerte + ráfaga grave; pasos pesados cada 0.15 s mientras embiste.
- `reyFinta`: resoplido burlón ascendente.
- `reyEstrella`: choque metálico contra pinchos + cascabeleo de estrellas.
- `reyAturdido`: pío descendente de mareo.
- `reyDerrota`: golpe al caer + redoble de corona + jingle de victoria.

### Tareas

- [ ] **T1-01** Datos de arena: suelo, pinchos laterales y spawn.
- [ ] **T1-02** Sprites de pared con pinchos (tile 48×48 reutilizando estilo `pinchos.png`).
- [ ] **T1-03** Lógica en `jefes.js`: estados, aviso 0.6 s, embestida, choque con pared, contador `golpes`.
- [ ] **T1-04** Fase 2: cambio visual + finta con probabilidad y regla de no repetir finta.
- [ ] **T1-05** Hitbox del rey y daño al jugador (salvo aturdido/vuelve/derrota); pinchos laterales dañan.
- [ ] **T1-06** Hoja de sprites `jefe_lancero.png` completa con las 8 animaciones + preview.
- [ ] **T1-07** Efectos: polvo de pisadas, líneas de velocidad, estrellas orbitando (partículas) y sacudida en `estrellada`.
- [ ] **T1-08** Sonidos `rey*` en `sonido.js`.
- [ ] **T1-09** Escena de la arena, HUD con 3 estrellas de golpes y mensaje de victoria/derrota.
- [ ] **T1-10** Pruebas `jefes.test.js`: aviso dura 0.6 s; embestida llega a pared y suma golpe; 3 golpes → derrota; finta no mueve ni suma; fase 2 activa fintas; contacto daña; `R` reinicia.
- [ ] **T1-11** Prueba de salto: con el hitbox de 42 px el slime pasa por encima en el punto justo.
- [ ] **T1-12** Pulido: ajustar velocidad/aviso y revisar que se entienda la finta a la primera.

**Listo cuando:** se puede ganar el jefe saltando sus embestidas para que se estrelle 3 veces contra los pinchos, la finta de la fase 2 se lee, y no se puede ganar quedándose quieto ni tocando los pinchos.

---

## Jefe 2 — La Madre Lanzarrocas

**Idea:** está sobre una plataforma alta tirando rocas enormes que ruedan por el suelo. No se la alcanza; cada roca que esquivas golpea los pilares que sostienen su plataforma. Cada pilar aguanta 4 rocas; cuando se caen los dos, el puente se derrumba y ella cae con él. La gracia es posicionarse para que las rocas caigan donde conviene.

### Arena propuesta

- Pantalla fija 800×450; suelo continuo y=390.
- Plataforma alta de la Madre: y=120, de x=300 a x=740 (inalcanzable para el jugador; sin plataformas que suban hasta ella).
- **Dos pilares** que la sostienen, de suelo a plataforma: pilar A en x=430 y pilar B en x=610 (ancho ≈24 px, y=120..390). Cada uno con 4 puntos de vida.
- El jugador juega en el suelo (x=20..780), bajo la lluvia de rocas.

### Movimiento y estados de la Madre

| Estado | Duración | Acción | Sale a |
|---|---|---|---|
| `reposo` | 0.6 s (fase 2: 0.3 s) | Respira, acomoda la roca sobre la plataforma | `apunta` |
| `apunta` | 0.8 s (fase 2: 0.55 s) | Levanta una roca gigante sobre su cabeza; una sombra en el suelo sigue la x del jugador; cruje la plataforma | `lanza` |
| `lanza` | 0.3 s | Suelta la roca con esfuerzo; el objetivo queda fijado en la x del jugador en ese instante | `recupera` |
| `recupera` | 0.5 s | Se limpia las manos / mira el resultado | `reposo` |
| `fase2` (enojo) | continuo | Ojos rojos, golpea la plataforma; se activa cuando un pilar se derrumba | — |
| `derrota` | 2.0 s | El puente se inclina, ella pierde el equilibrio y cae con polvo y estrellas | fin (victoria) |

### Roca gigante (proyectil)

| Fase | Comportamiento |
|---|---|
| Apunte | Sombra elíptica pulsante en el suelo en `x = jugador.x` (se actualiza mientras apunta). |
| Vuelo | Sale de la plataforma (x≈520, y≈100) en parábola hacia la sombra; ~0.85 s de vuelo; roca de 56 px girando (8 frames). |
| Aterrizaje | Impacto: se aplasta 0.15 s, polvo, sacudida de 4; **elige dirección**: hacia el pilar vivo más cercano a su x (empate → hacia el centro). |
| Rodadura | Rueda por el suelo a 190 px/s (6 frames de giro + polvo). El jugador puede saltarla (alto de choque 34 px). |
| Choque con pilar | Si su borde toca un pilar vivo: pilar −1 vida, la roca se rompe en escombros, sacudida 6 y sonido de impacto. |
| Salida | Si sale por el borde de la pantalla sin chocar (solo pasa si no queda ningún pilar), desaparece. |
| Daño al jugador | El impacto directo de la roca que cae o el cuerpo de la roca rodando quitan 1 corazón con retroceso (invulnerabilidad 1 s). |

- Si el jugador está justo encima de un pilar cuando cae una roca, la roca golpea el pilar igualmente (el jugador debe esquivar).
- **Pilar destruido:** queda escombros en la base (sin colisión para el jugador, o montón bajo); la plataforma se inclina un poco hacia ese lado (visual). Pilar restante sigue recibiendo rocas.
- **Segunda fase:** al caer el primer pilar, la Madre se enoja (aim/recuperación más cortos) y tira más seguido.
- **Derrota:** con los 2 pilares a 0, la plataforma se parte, cae la Madre; gran polvo, sacudida 8 y jingle.

### Animaciones (`jefe_lanzarrocas.png`, frames 112×112, ancla pies (56, 106))

| Animación | Frames | Reproducción | Detalle |
|---|---|---|---|
| `reposo` | 2 | loop 5 fps | Gólem de piedra gigante con musgo, corona pequeña, manos en jarra; respiración sutil (hombros 1–2 px) |
| `apunta` (roca arriba) | 4 | one-shot 0.8 s | Levanta una roca enorme sobre la cabeza con las dos manos; se agacha un poco por el peso; polvillo de la plataforma |
| `lanza` | 3 | one-shot 0.3 s | Empuje hacia delante, suelta la roca, se inclina; la roca sale del frame |
| `recupera` | 2 | one-shot 0.5 s | Sacude las manos, mira hacia abajo con ceño |
| `enojo` (fase 2) | 2 | loop 8 fps | Ojos rojos, vapor/polvo por la nariz, puño contra la plataforma |
| `derrota` | 6 | one-shot 12 fps | Ojos en X, pierde equilibrio, cae junto con la plataforma y desaparece entre polvo |

**Hojas auxiliares:**

- `roca_gigante.png`: 8 frames 64×64 de roca girando (rodadura) + frame de impacto/rotura.
- `pilar.png`: 4 estados de daño (grietas crecientes) + 4 frames de derrumbe. Se puede construir con bloques de piedra + overlay de grietas.
- `plataforma_madre.png`: intacta, inclinada a la izquierda/derecha, rota.
- Sombra de objetivo: elipse procedural pulsante en el suelo.

### Sonidos

- `madreApunta`: gruñido grave + roca raspando.
- `madreLanza`: esfuerzo corto + silbido de roca pesada.
- `rocaCae`: impacto grave con polvo y crujido de suelo.
- `rocaRueda`: traqueteo bajo periódico mientras rueda cerca.
- `pilarGolpe`: crujido de piedra/madera con astillas.
- `pilarCae`: derrumbe con escombros y polvo.
- `puenteCae`: estruendo grande + caída de la Madre + jingle de victoria.
- `madreEnojo`: resoplido/rugido al entrar en fase 2.

### Tareas

- [ ] **T2-01** Arena: suelo, plataforma alta, dos pilares con HP y zona de juego.
- [ ] **T2-02** Lógica de la Madre en `jefes.js`: ciclo reposo→apunta→lanza→recupera, objetivo que sigue al jugador durante el apunte.
- [ ] **T2-03** Física de la roca: parábola al objetivo, impacto, elección de dirección al pilar vivo más cercano, rodadura, choque con pilares y salida de pantalla.
- [ ] **T2-04** Daño de pilar, estados visuales 0..4 grietas, derrumbe y condición de derrota con 2 pilares caídos.
- [ ] **T2-05** Fase 2 al caer el primer pilar (tiempos más cortos + ojos rojos).
- [ ] **T2-06** Colisiones roca–jugador (cayendo y rodando) con invulnerabilidad y retroceso.
- [ ] **T2-07** Arte: `jefe_lanzarrocas.png` (6 animaciones), `roca_gigante.png`, `pilar.png`, `plataforma_madre.png` y previews.
- [ ] **T2-08** Efectos: sombra de objetivo pulsante, polvo al aterrizar/rodar, escombros y sacudidas.
- [ ] **T2-09** Sonidos `madre*`, `rocaCae`, `rocaRueda`, `pilar*`, `puenteCae`.
- [ ] **T2-10** Escena y HUD: dos indicadores de pilar con 4 marcas cada uno; mensaje de victoria.
- [ ] **T2-11** Pruebas `jefes.test.js`: 4 rocas en un pilar lo derriban; la roca elige bien su dirección; el puente cae solo con ambos pilares en 0; una roca que sale de pantalla no daña; contacto con roca daña al jugador.
- [ ] **T2-12** Prueba de posicionamiento: desde el lado izquierdo la roca rueda al pilar izquierdo; desde el derecho, al derecho; desde el centro, al más cercano.
- [ ] **T2-13** Pulido: legibilidad de la sombra y del sentido de rodadura; ajustar tiempos de apunte/recuperación.

**Listo cuando:** el jugador puede ganar en ~8 impactos de roca (4 por pilar) colocándose a los lados, y perder si se queda quieto o bajo una roca.

---

## Jefe 3 — El Saltarín Mayor

**Idea:** slime naranja gigante con resortes que copia tus saltos, como el Saltarín normal pero a lo bestia: cada vez que saltas, él salta más alto. El techo tiene pinchos en algunas zonas y huecos en otras. Se le vence saltando bajo los pinchos para que él se clave solo, 3 veces. Es el jefe más chistoso: básicamente te persigue tu propio reflejo.

### Arena propuesta

- Pantalla fija 800×450; suelo continuo y=390.
- **Techo** en y=0..34 dividido en tramos:
  - Pinchos colgando (dañan al jefe al golpearlos): por ejemplo x=100..290, x=370..520, x=600..760.
  - Huecos seguros (techo liso o cielo abierto): x=0..100, x=290..370, x=520..600, x=760..800.
- El Saltarín Mayor (≈84×80 px visuales) se mueve por el suelo siguiendo la x del jugador.

### Movimiento y estados

| Estado | Duración | Movimiento | Sale a |
|---|---|---|---|
| `sigue` | continua | Camina hacia la x del jugador a 55 px/s (más lento que el slime); sus resortes rebotan suavemente; se detiene si ya está a ≤10 px | `salta` cuando el jugador inicia un salto |
| `salta` | según altura | Salto vertical puro en su x actual, sin perseguir en el aire; altura según contador `n` | `cae` al llegar al vértice o `pinchado` si toca pinchos del techo |
| `cae` | hasta tocar suelo | Cae con gravedad 900; los resortes se estiran hacia abajo | `aterriza` al tocar suelo, `pinchado` si toca pinchos |
| `aterriza` | 0.25 s | Aplastado contra el suelo, polvo y onda de choque | `sigue` |
| `pinchado` | 1.2 s | Se queda colgado un instante de los pinchos, se suelta y cae al suelo; ojos en X, resortes enredados, estrellas | `aturdido` → `sigue` |
| `derrota` | 1.8 s (one-shot) | Se desinfla como globo, los resortes salen volando, estrellas | fin (victoria) |

- **Copia de saltos:** cuando el jugador pasa de suelo a aire con `vy < 0` y el jefe está en `sigue`, el jefe salta al instante e incrementa `n` (máximo 5).
- **Altura del salto (creciente):** `n=1` → 90 px; `n=2` → 140 px; `n=3` → 190 px; `n=4` → 240 px; `n=5+` → 300 px (con gravedad 900: `vy = -sqrt(2·900·h)`). Se reinicia a 1 tras cada `pinchado` (y opcionalmente baja 1 si pasan 4 s sin saltar).
- **Golpe con pinchos:** durante `salta`/`cae`, si la parte superior del jefe (cabeza) entra en una zona de pinchos del techo (x dentro del tramo y su altura cruza y≈34) → `pinchado`, `pinchazos += 1`. Con 3 → `derrota`.
- **Huecos del techo:** si el salto alcanza el techo en una zona sin pinchos, solo se oye un «bonk» y una sacudida visual; no suma pinchazo (el contador de altura sigue o se reduce, a ajustar).
- **Contacto con el jugador:** el cuerpo del jefe daña al tocarlo (empuje), salvo en `pinchado` (aturdido) y `derrota`; mientras cae desde lo alto también daña si te pilla debajo.
- **Truco de diseño:** como el jefe tarda en alcanzar tu x, el jugador puede llevarlo bajo una zona de pinchos y saltar allí; en el 5.º salto (o cuando toque) se clave.

### Animaciones (`jefe_saltarin.png`, frames 96×96, ancla pies (48, 90))

| Animación | Frames | Reproducción | Detalle |
|---|---|---|---|
| `sigue` | 4 | loop 8 fps | Slime naranja gigante con 6 resortes metálicos alrededor (2 brazos, 2 laterales, 2 pies), cara simpática de ojos grandes; rebote suave de resortes al caminar |
| `salta` | 2 | loop 12 fps | Estirado hacia arriba, ojos ilusionados, boca abierta, resortes extendidos al máximo, gotitas de sudor |
| `cae` | 2 | loop 10 fps | Achatado por el aire, mejillas infladas, resortes colgando hacia abajo, líneas de velocidad |
| `aterriza` | 3 | one-shot 0.25 s | Aplastado como panqueque, resortes comprimidos, polvo en la base |
| `pinchado` | 4 | one-shot 0.4 s + loop colgado 0.8 s | Ojos en X, lengua fuera, pinchos clavados en la cabeza, resortes enredados; estrellas amarillas girando |
| `aturdido` | 2 | loop 6 fps | En el suelo, resortes flojos, ojos de espiral |
| `derrota` | 6 | one-shot 12 fps | Se desinfla arrugándose, los resortes salen disparados en arco, explosión de estrellas y polvo |

**Hojas auxiliares:**

- `techo_pinchos.png` (o tiles): banda de techo de piedra/madera con pinchos metálicos colgando (48×48 por tile, 2 frames de brillo).
- Indicador opcional de altura: pequeñas marcas de resorte o barra sobre el jefe según `n` (para leer cuándo va a llegar al techo).

### Sonidos

- `mayorSalta`: «boing» de resorte que sube de tono con `n` (1→5).
- `mayorCae`: silbido descendente corto.
- `mayorAterriza`: boop grave + traqueteo de resortes.
- `mayorBonk`: golpe hueco contra techo liso + estrellitas.
- `mayorPinchado`: «sproing» metálico + desinflado cómico + cascabeleo.
- `mayorAturdido`: pío de mareo.
- `mayorDerrota`: resorte gigante soltándose + jingle de victoria.

### Tareas

- [x] **T3-01** Arena: suelo, tramos de techo con pinchos y huecos; definir zonas de daño.
- [x] **T3-02** Lógica en `jefes.js`: seguimiento horizontal, detección de salto del jugador, contador `n` y tabla de alturas.
- [x] **T3-03** Física del salto/aterrizaje y detección de cabeza en pinchos vs hueco (bonk).
- [x] **T3-04** `pinchado`: 3 golpes → derrota; reinicio del contador; aturdimiento sin daño al jugador.
- [x] **T3-05** Colisión jefe–jugador con daño y empuje (salvo aturdido/derrota).
- [x] **T3-06** Arte: `jefe_saltarin.png` con 7 animaciones + preview; techo con pinchos y huecos.
- [x] **T3-07** Efectos: polvo al aterrizar, estrellas de pinchazo/bonk, resortes volando en la derrota, squash & stretch del jefe.
- [x] **T3-08** Sonidos `mayor*` con tono escalado por número de salto.
- [x] **T3-09** Escena y HUD: 3 resortes/estrellas de salud, contador de altura opcional y mensaje de victoria.
- [x] **T3-10** Pruebas `jefes.test.js`: cada salto del jugador dispara un salto del jefe; altura crece según tabla; pinchar en zona de pinchos suma golpe; en hueco no; 3 pinchazos → derrota; el contador se reinicia.
- [x] **T3-11** Prueba de trayectoria: con `n=5` (300 px) la cabeza alcanza el techo con pinchos; con `n≤3` no llega.
- [x] **T3-12** Pulido: que el jugador pueda llevar al jefe bajo los pinchos sin que sea frustrante (velocidad de seguimiento, aviso visual de altura).

**Listo cuando:** el jugador puede engañar al jefe para que salte bajo los pinchos 3 veces y el jefe se vea gracioso y legible en cada salto.

---

## Jefe 4 — El Guardián del Ácido

**Idea:** monstruo morado que va subiendo el nivel del ácido de la sala, así que hay que ir trepando plataformas. Arriba hay 3 válvulas que solo se activan cayendo encima con el movimiento hacia abajo (como aplastándolas). Cada válvula baja el ácido un tramo y lo debilita; cuando se drena completo queda hecho un charquito inofensivo.

### Arena propuesta (vertical, pantalla fija 800×450)

- Sala de escalada: sin suelo continuo; una plataforma inicial y una red de plataformas de 16 px de alto para subir (desniveles ≤ 55 px y huecos ≤ 60 px, validados con la física del slime).
- **Distribución inicial sugerida** (ajustar al validar saltos):

  | Plataforma | x, y | Uso |
  |---|---|---|
  | Inicio | 40..170, y=390 | Spawn del slime (x=90, y=390) |
  | P1 | 220..330, y=345 | Primer salto |
  | P2 | 380..490, y=300 | Segundo salto |
  | P3 | 220..330, y=255 | Subiendo a la izquierda |
  | P4 (válvula 1) | 40..160, y=210 | **Válvula 1** |
  | P5 | 380..500, y=245 | Ruta central |
  | P6 | 560..680, y=300 | Ruta derecha |
  | P7 (válvula 2) | 690..790, y=240 | **Válvula 2** |
  | P8 | 560..680, y=185 | Subiendo a la derecha |
  | P9 | 330..470, y=145 | Tramo alto |
  | P10 (válvula 3) | 120..260, y=110 | **Válvula 3** |
  | P11 | 520..680, y=100 | Plataforma alta decorativa / salida |

- **Ácido:** capa líquida que cubre desde `acidY` hasta el fondo (450). Empieza en `acidY = 420` (debajo de la plataforma inicial) y sube a **9 px/s** mientras el jefe no esté derrotado. Tope máximo: `acidY = 20` (casi llena la sala).
- **Daño del ácido:** si los pies del slime bajan de `acidY - 4` (tocan el líquido) y no está invulnerable: −1 corazón, empuje hacia arriba (vy = −200) e invulnerabilidad de 1 s; una burbuja/ola visual y siseo. Si pierde todos los corazones, se reinicia el jefe.
- **Válvulas (3):** mecanismos de 48×48 sobre sus plataformas (P4, P7, P10). Se activan **solo** si el slime cae encima desde arriba: `vy > 0` al cruzar el borde superior de la válvula y solapamiento horizontal; pisarla caminando o saltar hacia arriba no cuenta.
  - Al activarse: se aplasta (animación de prensa), sale vapor verde, el ácido **baja 75 px** suavemente en 0.8 s (nuevo objetivo `acidY = max(acidY - 75, 440)`... ver abajo) y el Guardián pasa al siguiente estado de debilidad.
  - Cada válvula usada queda prensada y no se puede volver a activar.
- **Niveles de ácido por válvula (propuesta):**
  - Inicio: sube desde 420.
  - Válvula 1: baja 75 px y el Guardián pasa a `debilitado_1` (más pequeño, cara preocupada).
  - Válvula 2: baja otros 75 px y pasa a `debilitado_2` (se derrite, un ojo entrecerrado, babea).
  - Válvula 3: el ácido se drena por completo (baja a y=470 en 1.8 s) y el Guardián colapsa a `charquito` inofensivo → **derrota**.
- **Movimiento del Guardián:** no persigue ni ataca directamente; es el depósito/amenaza de fondo. Su sprite grande está anclado en la parte baja central (fondo, detrás de plataformas y jugador); sube/baja ligeramente con el nivel del ácido o con su respiración y sus brazos de baba verde se agitan. Al debilitarse cambia de frame/estado (más bajo y pequeño).
- **Victoria:** al activar la 3.ª válvula, el ácido desaparece, el Guardián queda como charquito con una última burbuja y un suspiro; banner de victoria.

### Animaciones

**Guardián (`jefe_guardian.png`, frames 144×144, ancla pies (72, 138)):**

| Animación | Frames | Reproducción | Detalle |
|---|---|---|---|
| `amenaza` | 4 | loop 6 fps | Monstruo morado enorme con baba verde escurriendo, brazos con garras, ojos furiosos, burbujas verdes alrededor y calaveras flotando; respira y se balancea |
| `sube_acid` | 2 | loop 6 fps (cuando el ácido sube y no está debilitado) | Se relame, ríe con ojos brillantes, agita los brazos |
| `debilitado_1` | 2 | loop 5 fps | Un poco más pequeño/encorvado, cejas caídas, sudor verde, una calavera se deshace |
| `debilitado_2` | 2 | loop 5 fps | Más derretido, un ojo cerrado, baba cayendo a chorros, brazos flojos |
| `derrota` | 5 | one-shot 8 fps | Se desmorona en un charco verde-morado, burbujea, queda un charquito con ojitos y una última burbuja |

**Otras hojas/efectos:**

- `valvula.png` (48×48, 4 frames): cerrada/en reposo, brillo/aviso de «písame», prensada con vapor, abierta/drenando.
- **Ácido procedural en canvas:** superficie con onda senoidal animada (2–3 capas de seno), brillo, burbujas que suben (como `acido.png` pero a escala de pantalla), destellos verdes/morados y burbujas con calaveras ocasionales. Transición suave al bajar el nivel.
- Vapor verde al activar válvula, gotas y polvo.

### Sonidos

- `guardianAmbiente`: gorgoteo grave/voz de burbujas en loop suave (ligado al nivel de ácido).
- `valvulaAviso` (opcional): tintineo/vapor cuando el slime está encima.
- `valvulaPrensa`: golpe metálico + fuga de vapor a presión + drenaje de líquido.
- `acidoSube` (opcional): borboteo ascendente al subir.
- `guardianDebil`: quejido grave que baja de tono según válvulas.
- `guardianDerrota`: desinflada/gorgoteo final + jingle de victoria.

### Tareas

- [x] **T4-01** Diseño y validación de la arena vertical (plataformas alcanzables con salto/dash; 3 plataformas de válvulas).
- [x] **T4-02** Lógica en `jefes.js`: `acidY` que sube con el tiempo, tope máximo, objetivo de drenaje suave.
- [x] **T4-03** Colisión del ácido con el jugador (daño, empuje hacia arriba, invulnerabilidad) y derrota si se queda sin vidas.
- [x] **T4-04** Lógica de válvulas: detección de caída desde arriba (`vy > 0` + cruce de borde), una sola activación por válvula, reducción de ácido y cambio de estado del Guardián.
- [x] **T4-05** Estados del Guardián (amenaza, sube_acid, debilitado_1, debilitado_2, derrota/charquito) y condición de victoria con la 3.ª válvula.
- [x] **T4-06** Dibujo del ácido procedural (ondas, color, burbujas, transparencia, transición de nivel).
- [x] **T4-07** Arte: `jefe_guardian.png` con las 5 animaciones, `valvula.png` (4 frames) y previews.
- [x] **T4-08** Efectos: vapor al prensar válvula, salpicaduras, burbujas, sacudida y flash en cada válvula.
- [x] **T4-09** Sonidos `guardian*`, `valvula*`, `acido*`.
- [x] **T4-10** Escena y HUD: 3 válvulas como salud del jefe (vacías/llenas), nivel de ácido visible y mensaje de victoria.
- [x] **T4-11** Pruebas `jefes.test.js`: el ácido sube con el tiempo; tocar ácido daña y empuja; válvula solo se activa cayendo desde arriba; cada válvula baja el ácido 75 px y avanza debilitamiento; 3 válvulas drenan y vencen; válvula ya usada no repite.
- [x] **T4-12** Prueba de ruta: con la física del jugador se puede pasar de inicio a P4, P7 y P10; con `acidY` máximo la ruta sigue siendo posible con margen.
- [x] **T4-13** Pulido: ritmo de subida del ácido, legibilidad de la válvula y de la superficie del ácido.

**Listo cuando:** se puede ganar trepando y aplastando las 3 válvulas antes de que el ácido te alcance, y al final el Guardián queda como charquito inofensivo.

---

## Jefe 5 — El Capitán Cerbatana (spec v1.0)

**Idea:** jefe de plataformas y puzle ambiental. El slime no puede dañarlo: esquiva ráfagas y especiales, espera «Sin aire», sube por los 4 dardos escalón y tira de la palanca para dejar caer la jaula sobre el Capitán. Tres avances (uno por fase) y victoria.

### Arena v1.0 (pantalla fija 800×450, suelo y=390, spawn (330,390))

- **Pared de madera izquierda** x=90..170, y=175..390; **plataforma de la palanca** x=170..300, y=175..193; **palanca** (258,160) por contacto; **zona de cebo** x=225..305 sobre el suelo (huellas/luz, no sólida).
- **Caja de cobertura** x=365..405, y=350..390: sólida, bloquea dardos bajos y se restaura al iniciar ciclo si se rompe.
- **Plataforma del Capitán** x=650..800, y=190..208 **sin daño**; **cuerpo** x=665..780, y=95..190 único que daña; **jaula** x=650..790, y=15..85 colgando sobre él con cuerda visible a la palanca.
- Se eliminan las plataformas flotantes y=282/228, la pared derecha x=620..700 y la zona dorada SALIDA; nunca se teletransporta al spawn como recompensa.
- **4 dardos escalón obligatorios** (abajo→arriba, one-way): [170..222,341..351], [170..214,297..307], [170..222,253..263], [170..214,209..219]; vida 7,0 s, aviso/parpadeo/crujido últimos 1,5 s; al recuperarse el Capitán tiemblan 0,5 s y caen. Visual de dardo grueso con plumas naranjas y banda blanca.

### Ciclo y fases

- 0,0 → telegrafía **aimed** 0,6 s (carril a pies−26 sobre la superficie bajo el slime) → ráfaga.
- 2,3 → telegrafía **doble** 0,6 s (carriles pies−28 y pies−5 fijados al telegrafiar) → 2,9 tanda 1 → pausa → tanda 2.
- 5,4 → **especial**; 7,4 → telegrafía de **cebo** 0,6 s → 8,0 ráfaga de **escalones** de abajo arriba.
- Si el slime permanece en la zona de cebo (tolera 0,35 s fuera acumulados) se clavan los 4 y al clavarse el 4.º empieza **«Sin aire»**. Si falla al empezar o sale >0,35 s se cancelan los escalones restantes, dispara una ráfaga aimed corta de 3 y vuelve a la telegrafía de cebo (no reinicia el ciclo completo).
- **«Sin aire»:** 4,2 / 4,0 / 3,6 s; Capitán morado, sin disparar, jadeando; al terminar, recuperación 0,6 s y los escalones restantes tiemblan 0,5 s y caen. La subida completa (~2,4–2,7 s) cabe con ≥0,9 s de margen en F3.

| Fase | Vel. | Intervalo | Sin aire | Pausa doble | Intervalo escalón | Aimed | Doble | Especial | Astillas |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 330 | 0,20 | 4,2 | 0,50 | 0,40 | 5 | 4+4 altos→bajos | ráfaga corta 3 | impactos 2 y 4 |
| 2 | 360 | 0,19 | 4,0 | 0,55 | 0,36 | 5 | 4+4 bajos→altos | barril | cada impacto |
| 3 | 390 | 0,18 | 3,6 | 0,45 | 0,32 | 3 + reapuntado 0,35 + 3 | 5+5 altos→bajos | barril + ráfaga corta 3 | cada impacto |

- **Barril:** sombra de aviso 0,6 s, rueda de derecha a izquierda a 190 px/s (radio ≈18), 1 corazón, se esquiva saltando o con dash, se rompe contra la pared izquierda o la caja; nunca durante la subida/Sin aire.
- **Astillas:** sombra de aviso 0,45 s, caída a 520 px/s, hitbox 10×18, 1 corazón; obligan a moverse dentro de la zona de cebo.
- **Slime:** hitbox 28×30 de pie y 36×16 aplastado; salto real ≥64 px (~65–69 px con el controlador); daño 1 corazón, empuje 180 px/s horizontal y −160 vertical, invulnerabilidad 1,2 s; los dardos que tocan durante la invulnerabilidad se rompen sin dañar.
- **Palanca → jaula:** bloquea al slime 0,35 s y lo jala; cuerda tensa; la jaula cae en 0,4 s con sacudida de 4 px durante 0,18 s, polvo y sonido metálico grave; suma 1 avance y cura 1 corazón (máx. 3). En F1/F2 el Capitán queda atrapado 1,6 s, rompe la jaula, la trampilla/rampa devuelve al slime al suelo sin daño (sin teletransporte) y la jaula se repone en 1,0 s antes de la fase siguiente. En F3 la jaula no se rompe: derrota 2,0 s y victoria.
- **Intro:** máximo 2,0 s, sin daño, el Capitán se ríe, se destacan jaula y palanca y Brisa/Ruperto/Tula reaccionan desde el balcón; el jugador tiene control antes de la primera telegrafía.
- **Muerte del slime:** reaparece en el spawn con 3 corazones conservando avances y fase; limpia dardos, astillas, barriles y escalones; la jaula vuelve a colgar.
- **HUD del jugador:** solo corazones, 3 iconos de jaula que se llenan con los avances y barra de aire del Capitán (destacada en «Sin aire»); ocultos «Jefe 1/1», intentos, cronómetro, controles permanentes y parámetros debug.

### Arte y sonido

- Capitán turquesa con **pañoleta roja grande** (~115×95 px), sprite `jefe_capitan.png` (5×7 de 96×96, ancla pies (48,90)), paleta morada en «Sin aire»/derrota.
- Fondo de torre al atardecer oscurecido/desaturado ~20 %, ventanal arqueado con torres lejanas, travesaños que no parecen plataformas, sin lámparas circulares grandes ni cráneo de pared; balcón con Brisa, Ruperto y Tula con reacciones; zona de cebo con huellas/luz (huellas solo el primer ciclo); pared de madera, palanca roja con cuerda, jaula, caja y plataforma del Capitán procedurales.
- Dardos normales finos con estela clara; dardo grueso distinto con plumas naranjas y banda blanca (`dardos_jefe.png`).
- Sonidos: `capitanRafaga`, `capitanDoble`, `capitanEscalon`, `dardoEscalonAviso`, `dardoEscalonRoto`, `capitanSinAire`, `capitanRecupera`, `capitanPalanca`, `capitanJaula`, `capitanDerrota`, más `dardoDisparo`/`dardoImpacto`/`dardoGolpe`/`barril*`.

### Tareas

- [x] **T5-01** Arena v1.0 y colisiones (pared izquierda, plataforma/palanca, cebo no sólido, caja, plataforma del Capitán sin daño, cuerpo, jaula).
- [x] **T5-02** Intro 2,0 s con control del jugador, risa, resaltado de jaula/palanca y balcón con Brisa/Ruperto/Tula.
- [x] **T5-03** Línea de ciclo 0,0/2,3/5,4/7,4/8,0, telegrafías con carriles fijados por superficie y aimed 3+reapuntado 0,35+3 en F3.
- [x] **T5-04** Ráfaga doble en dos tandas con pausa y orden por fase; esquiva con aplastado/salto.
- [x] **T5-05** Cuatro dardos escalón one-way con rectángulos exactos, 7 s, aviso 1,5 s, temblor 0,5 s y caída; ruta completa de subida con margen en F3.
- [x] **T5-06** «Sin aire» 4,2/4,0/3,6 s sin disparos, recuperación 0,6 s y caída de escalones.
- [x] **T5-07** Zona de cebo con tolerancia 0,35 s, éxito→Sin aire y fallo→castigo corto→vuelta a telegrafía de cebo.
- [x] **T5-08** Especiales por fase: ráfaga corta 3, barril (sombra 0,6 s, 190 px/s, radio 18, caja/pared), barril+ráfaga corta.
- [x] **T5-09** Astillas por impacto (0,45 s de sombra, 520 px/s, 10×18) e impacto por fase.
- [x] **T5-10** Daño 1 corazón, retroceso 180/−160, invulnerabilidad 1,2 s y rotura de dardos durante la invulnerabilidad.
- [x] **T5-11** Palanca (0,35 s), caída de jaula (0,4 s), avance+curación, atrapado 1,6 s, rotura/reposición 1,0 s, trampilla/rampa sin teletransporte, derrota 2,0 s en F3.
- [x] **T5-12** Muerte/respawn conservando avances y fase, limpieza de peligros y jaula colgada.
- [x] **T5-13** Caja destructible que bloquea dardos bajos y se restaura al iniciar ciclo; sin SALIDA ni teletransporte como recompensa.
- [x] **T5-14** Pruebas `jefes.test.js` (51 pruebas totales): geometría, fases, línea de tiempo, carriles, dobles, especiales, barril, astillas, escalones one-way y margen, palanca/jaula/rampa, respawn, caja y HUD/escena verificados en Chrome.
- [x] **T5-15** Arte: Capitán con pañoleta roja grande, dardo grueso naranja con banda blanca, fondo oscurecido, balcón, huellas/luz y previews regeneradas.
- [x] **T5-16** HUD mínimo del jugador (corazones, 3 jaulas, barra de aire), ocultación de controles/parámetros y verificación de flujo nivel 9↔Capitán y Piso de jefes 1→5.

**Listo cuando:** se completa el ciclo de 3 fases esquivando, esperando «Sin aire», subiendo por los 4 dardos escalón y tirando de la palanca para atrapar al Capitán con la jaula, sin teletransportes ni HUD de depuración.
---

## Cierre — Integración de los 5 jefes

- [ ] **TF-01** Progresión: encadenar los 5 jefes tras el mapa 3 (o desde el menú que se decida) y guardar récords/desbloqueo en `localStorage`.
- [ ] **TF-02** `__njJefe(n)` funcional para los 5 y documentado en README.
- [ ] **TF-03** Repaso de balance global (vidas, tiempos, daño, telegrafía) y accesibilidad (sonidos/avisos visuales, `M` sigue funcionando).
- [ ] **TF-04** Suite completa en verde: tests actuales (controller, enemies, camara, trampas, peligros) + `jefes.test.js`.
- [ ] **TF-05** Capturas/previews de cada jefe, README y `IDEAS.md` actualizados, ZIP regenerado.
- [ ] **TF-06** Partida manual completa de los 5 jefes para ajustar lo que la lógica no puede medir.

---

## Resumen de archivos que se tocarán al implementar

- `jefes.js` + `jefes.test.js` (nuevo): lógica pura de los 5 jefes.
- `generar_jefes.py` (nuevo) → `jefe_lancero.png`, `jefe_lanzarrocas.png`, `jefe_saltarin.png`, `jefe_guardian.png`, `jefe_capitan.png`, `roca_gigante.png`, `pilar.png`, `plataforma_madre.png`, `techo_pinchos.png`, `valvula.png`, `dardos_jefe.png`, `pared_madera.png`, `plataformas_capitan.png` y previews.
- `escena.js` (o `escenaJefe.js`): modo arena de jefe, HUD, integración de sonidos y dibujo.
- `sonido.js`: sonidos `rey*`, `madre*`, `mayor*`, `guardian*`/`valvula*`, `capitan*`.
- `index.html`: scripts nuevos.
- `README.md`, `IDEAS.md`, ZIP de descarga.
