# Ideas

## Cámara con scroll horizontal (mapa tipo Mario)

**Estado:** implementado en `escena.js` + `camara.js`.

### Qué se quería

Un mapa mucho más ancho que la pantalla (por ejemplo 2400×450). La cámara sigue al slime en horizontal y el escenario avanza con él, como en Mario Bros. Sin scroll vertical: la altura sigue siendo 450.

### Cómo quedó

- **Mapa:** `MAP_W = 2400`. Suelo continuo de 0 a 2400. 15 plataformas repartidas a lo largo y dos pilares de piedra en x=640 y x=1450.
- **Cámara:** `cam.x = camaraX(p.x, W, MAP_W)` = `clamp(p.x - W / 2, 0, MAP_W - W)`. Se actualiza al final de `update()`.
- **Dibujo:** el cielo, el sol y las colinas (parallax en dos capas: 0.15 y 0.35) se pintan en coordenadas de pantalla. La cueva aparece con un fundido como fondo del tramo final. El mundo (plataformas, props, enemigos, estela, partículas, slime, meta) va desplazado por `-cam.x` y la sacudida.
- **Meta:** al final del mapa (x=2320), sobre la última plataforma.
- **Enemigos:** repartidos por tramos (cuadrado rojo en 880, slime con picos en 1330, lanzarrocas en 1850) y se reinician al reaparecer.
- **`R`:** reinicia la partida y la cámara vuelve a 0.
- **HUD:** se dibuja después del `restore()`, en coordenadas de pantalla.

### Mejoras asociadas (opcionales)

- Parallax en dos capas de colinas (0.15 y 0.35) — hecho.
- Barra de progreso del nivel — hecho (incluye marca del checkpoint).
- Puntos de control: al caer o perder las vidas se reaparece en la última plataforma pisada — hecho.

### Criterio de listo

El slime puede recorrer 2400 px, la cámara no deja ver fuera del mapa, el HUD no se mueve y todos los enemigos y la meta se ven al llegar a su tramo.

## Implementado después

- Sonido procedural para slime, enemigos y ambiente (`sonido.js`).
- Tres mapas con progresión, temas de fondo, récords locales y sonido de nivel nuevo.
- Trampas del techo (estalactitas que avisan, caen, se rompen y reaparecen) con animación y sonido (`trampas.js`).
- Quinto enemigo: Lanzadardos, que dispara dardos horizontales sin límite de distancia mientras tenga al slime a la vista.
- Más trampas: piedra caedora con cadena, pinchos del suelo con ciclo, rodillo serrado y charco ácido.

## Jefes finales (ideas pendientes)

**Estado:** idea, sin implementar. Son cinco jefes. Concepto visual: tarjeta «Jefes finales» con los cuatro primeros (Rey Lancero rojo con corona, capa y lanza dorada; Madre Lanzarrocas, gólem de piedra gigante con una roca enorme sobre la cabeza; Saltarín Mayor, slime naranja gigante con resortes; Guardián del Ácido, monstruo morado con baba verde y burbujas con calaveras) y la guía «El Capitán Cerbatana — Guía del jefe» (slime turquesa musculoso con pañuelo azul de calavera, carcaj lleno de dardos y cerbatana gigante; el slime jugador solo salta y esquiva, no puede atacar). El desglose de tareas y animaciones está en `JEFES_TAREAS.md`.

### 1. El Rey Lancero

- Embiste como el Lancero normal, pero es gigante y lleva corona.
- La arena tiene **paredes con pinchos a los lados**.
- Te paras frente a la pared, él avisa ~0,6 s, embiste, tú saltas y se estrella contra los pinchos.
- A las **tres estrelladas** cae.
- **Segunda fase:** a veces finta (avisa y no embiste) para que no saltes antes de tiempo.

### 2. La Madre Lanzarrocas

- Está sobre una **plataforma alta** tirando rocas enormes que **ruedan por el suelo**.
- No se la alcanza directamente.
- Cada roca que esquivas **golpea los pilares** que sostienen su plataforma.
- Cada pilar aguanta **4 rocas**; cuando se cae el puente, ella cae con él.
- La gracia es **posicionarte** para que las rocas caigan donde te conviene.

### 3. El Saltarín Mayor

- Slime naranja gigante con resortes que **copia tus saltos**, como el Saltarín normal pero a lo bestia: cada vez que saltas, él salta más alto.
- El techo tiene **pinchos en algunas zonas y huecos en otras**.
- Se le vence haciendo que salte bajo los pinchos para que **se clave solo, 3 veces**.
- Es el jefe más chistoso: básicamente te persigue tu propio reflejo.

### 4. El Guardián del Ácido

- Monstruo morado que **va subiendo el nivel del ácido** de la sala, así que hay que ir trepando plataformas.
- Arriba hay **3 válvulas** que solo se activan cayéndoles encima con el movimiento hacia abajo, como aplastándolas.
- Cada válvula **baja el ácido un tramo y lo debilita**.
- Cuando se drena completo, el Guardián queda hecho un **charquito inofensivo**.

### 5. El Capitán Cerbatana

- **Jefe de plataformas — evítalo sin golpear, usa el entorno para vencer.**
- El slime jugador **solo salta y esquiva; no puede atacar**.
- **Ráfaga de dardos:** dispara 5 dardos que siguen la altura del slime.
- **Dardos escalón:** los dardos se clavan en la pared de madera y sirven de escalones por 6 segundos.
- **Ráfaga doble:** dispara 5 dardos altos y 5 dardos bajos.
- **Sin aire:** cada 10 segundos se cansa, se pone morado y deja de disparar 3 segundos.
- **Estrategia:** esperar a que entre en «Sin aire» (morado 3 s) y usar los dardos escalón para subir plataformas y avanzar sin golpearlo.

## Personajes principales seleccionables (ideas pendientes)

**Estado:** implementada: **Brisa** (planeo), **Ruperto** (lengua-gancho) y **Tula** (caparazón) son jugables y se eligen con `P`, con los botones o con `?personaje=brisa|ruperto|tula|slime`. Concepto visual: tarjeta «Candidatos a segundo protagonista — ¡Elige un compañero para el viaje!» con tres personajes (Brisa, murciélaga morada de alas grandes; Ruperto, rana turquesa con lengua rosa larga enrollada; Tula, tortuga marrón de caparazón) y el slime verde actual mirándolos con ojitos brillantes. La idea es que al empezar (o en un selector de personaje) el jugador elija entre el **Slime** actual y estos tres candidatos, cada uno con física y habilidad propias que cambian las rutas del juego.

### Slime (actual, referencia)

- Salto variable (~65 px), rápido (90 px/s), dash en 8 direcciones y salto de pared. Es el equilibrado.

### 1. Brisa, la murciélaga — habilidad: Planeo

- **Movimiento:** salta poquito, pero al caer abre las alas y **planea lento**, cruzando huecos larguísimos que el slime ni de broma.
- **Debilidad:** es frágil y el **viento la empuja**; el **Lanzadardos** y el **Capitán Cerbatana** se vuelven su pesadilla porque en el aire es un blanco fácil.
- **Cambio de juego:** rutas altas.

### 2. Ruperto, la rana — habilidad: Gancho con lengua (implementada)

- **Movimiento:** dispara la lengua hasta unos **4 metros** (≈336 px) y se **pega a techos y paredes para columpiarse**, como Tarzán. En el juego se apunta con las flechas (diagonal arriba-delante por defecto, arriba vertical o diagonal, abajo horizontal), se bombea con izquierda/derecha, se enrolla con abajo para subir hacia el agarre y se suelta con salto (con impulso extra) conservando la velocidad tangencial; tras soltar hay un breve enfriamiento.
- **Utilidad:** puede llegar a **palancas y válvulas sin trepar**, y **jalar objetos ligeros** hacia él: la lengua atrae las estrellas que toca.
- **Debilidad:** en el suelo es **lento** (72 px/s frente a 90) y su **salto es más bajo** que el del slime (~55 px frente a ~65–69), así que sin puntos de agarre sufre.
- **Cambio de juego:** rutas de balanceo y alcance a estrellas altas. Se desbloquea al rescatarlo en El Lago de Ácido (`localStorage slime-ruperto`) o se prueba con `?personaje=ruperto`.

### 3. Tula, la tortuga — habilidad: Escudo protector (implementada)

- **Movimiento:** con el movimiento **hacia abajo** se mete en su caparazón y **nada la lastima**: ni dardos, ni rocas, ni la embestida del Lancero, que **rebota** en ella. En el juego el caparazón para dardos, rocas y el contacto de enemigos (el Lancero queda cansado), no permite saltar y rueda a 34 px/s; el ácido, pinchos, rodillos y trampas del techo siguen dañando.
- **Debilidad:** es la **más lenta** de todos y **casi no salta**, así que los huecos y las plataformas altas son su problema; el **charco ácido** la obliga a rodear.
- **Cambio de juego:** aguantar y avanzar con paciencia.

### Notas para cuando se implemente

- Selector de personaje al inicio (Slime, Brisa, Ruperto, Tula) y guardar la elección en `localStorage`, como ya se hace con el color y el silencio.
- Física y habilidades por personaje en el controlador (`controller.js`): velocidad, salto, planeo, lengua/gancho y caparazón; sprites propios de 48×48 por personaje con frames de reposo, caminar, salto, caída y habilidad.
- Definir teclas de habilidad (p. ej. mantener abajo para planear con Brisa / caparazón con Tula; tecla dedicada para la lengua de Ruperto) y cómo interactúan con jefes y trampas existentes (viento, dardos, rocas, ácido, válvulas, palancas).
- Revisar que cada mapa y jefe siga siendo superable con los cuatro personajes o marcar rutas exclusivas por habilidad.

## Otras ideas futuras

- Minimapa.
- Implementar los jefes finales de arriba.
- Implementar el selector de personajes (Slime, Brisa, Ruperto y Tula).
- Editor o selector de niveles.
