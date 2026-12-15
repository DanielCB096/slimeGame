# Slime Game

Juego de plataformas 2D en Canvas 2D con un slime de protagonista. El controlador está inspirado en el feel de Celeste (PICO-8): salto variable, coyote time, buffer, dash en 8 direcciones, paredes e impacto.

## Estado actual

Jugable de principio a fin con **siete mapas** de scroll horizontal, cámara con parallax, checkpoints, récords locales y sonido procedural: **correr, saltar, aplastarse, dash, paredes, enemigos con reacciones propias, trampas, vidas, estrellas coleccionables y meta**. El nivel 1 es un tutorial de 6 tramos con 30 estrellas, 2 banderitas, río, castillo que crece al fondo y puerta de meta. El nivel 2 (nuevo, del documento de diseño) es **Colinas de la Pradera**: puente de tablas frágiles, lanzarrocas con rocas que se asientan como puente, cuevita de cristales con piedras caedoras y meta en la boca de la cueva grande donde vive la Madre Lanzarrocas. El nivel 3 (nuevo, del documento de diseño) es **El Acantilado al Atardecer**, con Saltarines, Lanzadardos y el rodillo serrado, y su meta es la torre del Saltarín Mayor. El nivel 4 (nuevo, Mundo 2 · Nivel 1 del documento) es **El Bosque Sombrío**: noche, charcos de ácido, honguitos de esporas que duermen, lianas columpio y el rescate de Brisa en su jaula de ramas sobre el ácido. Cada jefe va precedido de sus niveles como en el documento: **Pradera → Rey Lancero → Colinas de la Pradera → Madre Lanzarrocas → El Acantilado al Atardecer → Saltarín Mayor → El Bosque Sombrío → Cueva luminosa → Ruinas del atardecer** El nivel 5 (nuevo, Mundo 2 · Nivel 2 del documento) es **La Cueva de la Marea Ácida**: cueva morada con cristales, marea de ácido rítmica en 4 zonas, 7 plataformas que se hunden, estalactitas, lanzarrocas con roca-puente y **Brisa jugable** con su planeo (se desbloquea al rescatarla en el Bosque). Mientras se implementa el resto del Mundo 2, tras la Cueva de la Marea se sigue con la Cueva luminosa. El **Piso de los jefes** (cadena 1→5) queda como modo extra en `escenaJefe.html?piso=1`.

## Jugar

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Abre <http://127.0.0.1:8000/>.

## Controles

- `←` `→` moverse
- `Espacio` o `Z` saltar (mantén para saltar más alto)
- `X` dash; con flechas, en 8 direcciones
- `Abajo` (o `S`) **aplastarse**: el slime se achata, corre más lento en el suelo y esquiva los dardos del lanzadardos (pasan por encima)
- `R` reiniciar el nivel
- `Enter` saltar la espera y pasar al siguiente nivel al llegar a la meta; si el nivel tiene jefe, entrar en su sala; tras el último mapa, volver al inicio
- `C` cambiar el color del slime (o clic en las muestras de color bajo el canvas)
- `P` cambiar de personaje: **Slime** o **Brisa** (la murciélaga planeadora; Brisa se desbloquea al rescatarla en El Bosque Sombrío y también se puede elegir en los botones bajo el canvas o con `?personaje=brisa`)
- `M` silenciar / activar sonido

## Mapas

1. **Pradera** (4900 px, 6 tramos): rediseño tutorial con nubes, sol dorado, árboles y castillo al horizonte que crece con el avance. **30 estrellas** (5+5+4+11+5) que dibujan la ruta buena, **2 banderitas** de punto de control (x=1330 y x=3330), **2 lanceros** (tramo 3 y 5), **1 casco de punta** (plataforma del tramo 4), **río con puente de madera** (caer al agua = −1 vida y vuelves a la banderita), **2 hoyos de pinchos**, un hueco ancho opcional con 3 estrellas que solo se recogen con dash, una plataforma alta opcional con 3 estrellas y una **cascada secreta** con una estrella grande escondida. Letreros de madera enseñan a moverse, saltar, «¡cuidado!», «CASTILLO →», «¡no le caigas encima!» y «dash →». Al final, puerta del castillo con atrio; resultados con tiempo, intentos, estrellitas y vidas: con **20 o más estrellitas** se obtiene la **estrella grande del nivel** (desbloquea protagonistas).
2. **Colinas de la Pradera** (4640 px, Mundo 1 · Nivel 2 del documento): 30 estrellas, 2 banderitas, 1 casco de punta, 2 lanceros, 3 lanzarrocas y 2 piedras caedoras; secreto con estrella grande tras los cristales de la cuevita. Seis tramos: colinas con escalones altos y un hoyo de pinchos; **puente roto** de 8 tablas que crujen y se caen 0,5 s después de pisarlas (con repisa secreta debajo); arena de los lanzarrocas con un hoyo donde la roca puede caer y hacer de puente; **cuevita de cristales** con el letrero «¡mira arriba!» y dos piedras caedoras; ladera con lancero y lanzarrocas; y atrio en la **boca de la cueva grande** (la cueva crece al fondo conforme avanzas y se oye el rugido de la Madre).
3. **El Acantilado al Atardecer** (4680 px, Mundo 1 · Nivel 3 del documento): 30 estrellas, 2 banderitas y 1 estrella grande secreta en la roca del lancero; **4 Saltarines**, **3 Lanzadardos**, **1 rodillo serrado**, 1 casco de punta, 1 lancero y 1 lanzarrocas, con 5 hoyos (2 con pinchos). El cielo pasa de azul a naranja y morado conforme avanzas, con el sol bajando y la torre del Saltarín Mayor creciendo al fondo. Seis tramos: salida de la cueva con el letrero «¡no saltes cerca de él!»; cornisa sobre el vacío con casco y lancero; plataforma larga del lanzadardos y arena de los saltarines; paso de pinchos y bajada con el rodillo; subida escalonada a la torre; y atrio con la **puerta de la torre del Saltarín Mayor** (meta).
4. **El Bosque Sombrío** (6120 px, Mundo 2 · Nivel 1 del documento): 30 estrellas, 2 banderitas (raíz grande del tramo 2 y rama ancha del tramo 4) y 1 estrella grande secreta en la ruta alta; **5 charcos de ácido** (el 4.º mide 220 px, imposible de saltar), **3 honguitos de esporas**, **3 lianas columpio** (1 de práctica sobre suelo seguro y 2 encadenadas sobre el charco grande), **1 casco**, **1 lancero** (con un tronco contra el que se estrella), **1 saltarín** y **1 lanzadardos** (que dispara a la altura de la liana). Seis tramos: entrada al bosque con el primer charco y el letrero «¡no toques lo morado!»; raíces con la ruta alta de 4 estrellas y el secreto; el honguito (uno solo, otro junto a un charco y otro con un saltarín cerca); las lianas; el claro de Brisa, con su jaula de ramas colgando sobre el 5.º charco; y la boca de la cueva del ácido con un resplandor morado que crece conforme avanzas y burbujeo grave. Fondo de noche con luna, estrellas, tres capas de árboles en silueta, niebla baja y luciérnagas.
5. **La Cueva de la Marea Ácida** (6900 px, Mundo 2 · Nivel 2 del documento): 30 estrellas, 2 banderitas (repisa de las estalactitas y primera repisa de refugio) y 1 estrella grande secreta en una repisa alta a la que solo se llega **planeando con Brisa**; **4 zonas de marea**, **7 plataformas que se hunden**, 3 honguitos, 5 estalactitas, 2 lagos de ácido, 1 lanzarrocas (su roca puede caer al lago y flotar como puente temporal), 1 saltarín (sobre la plataforma del medio de la cadena, que hunde el doble), 1 lancero en la repisa baja de la marea alta y 1 lanzadardos que dispara sobre las plataformas de la compuerta. Seis tramos: entrada con la marea T1 bajo un puente seguro (letrero «¡el ácido respira!») y hongo en la orilla; estalactitas con la ruta alta de Brisa; paso de la marea T2 y cadena de 4 plataformas que se hunden sobre el lago; **sala de la marea alta y rápida (3/1,5/3 s)** con repisas de refugio, bandera 2 y hongo en el refugio; compuerta con la marea T4, 3 plataformas que se hunden y una plataforma fija como refugio; y atrio de la **compuerta grande de piedra con tres válvulas** (meta) con resplandor morado y burbujas.
6. **Cueva luminosa** (2200 px): todo el nivel dentro de la cueva procedural repetida como pared lejana, bloques de piedra y ambiente de cascada/gotas. Dos lanceros, dos cascos con punta, un lanzadardos, un lanzarrocas y un saltarín, más trampas del techo y de suelo.
7. **Ruinas del atardecer** (2600 px): cielo de atardecer con sol bajo y colinas violetas; la ruta más larga y con más enemigos (dos lanceros, dos cascos con punta, dos lanzadardos, dos lanzarrocas y un saltarín).

## Mecánicas nuevas

- **Aplastarse** (mantener abajo): el slime se aplasta (hitbox de 16 px de alto en vez de 38), corre a 40 px/s en el suelo y los dardos del lanzadardos pasan por encima. El dash lo desaplasta.
- **Tablas frágiles**: las del puente de Colinas aguantan firmes hasta que se pisan; entonces crujen 0,5 s y se caen (dejan de ser sólidas). Se reinician al reaparecer o recargar el nivel.
- **Rocas asentadas**: las rocas del lanzarrocas ya no desaparecen al caer: se asientan 8 s como plataforma temporal (se pueden pisar; si caen en un hueco sin suelo quedan a la altura del suelo y sirven de puente). El lancero que embiste contra una roca asentada se estrella y queda cansado.
- **Dardos clavados**: los dardos del lanzadardos se clavan ~6 s en paredes y plataformas y hacen de escalón temporal.
- **Reglas de enemigos**: el **casco de punta** ya no se puede pisar ni atravesar con dash (siempre daña: se esquiva saltándolo o rodeándolo); el **lancero** es inofensivo mientras está cansado y, si se queda sin suelo durante la embestida, se cae; el **saltarín** sigue interceptando en el aire; el lanzarrocas tarda en asentarse y su roca asentada ya no daña.
- **Honguito de esporas** (Bosque Sombrío): hongo morado que brilla y cada ~3 s se infla 0,45 s (aviso «!») y suelta una nube de esporas de 1,7 s. Si las esporas tocan al slime, se duerme 1 s (sin perder vida y sin poder moverse ni saltar: dormirse no dispara al saltarín). Recibir daño lo despierta.
- **Lianas columpio** (Bosque Sombrío): péndulo de cuerda con nudo. En el aire, si las manos del slime pasan cerca del nudo, se agarra solo; mientras cuelga, izquierda/derecha bombean el columpio y un salto nuevo lo suelta con la velocidad tangencial. Si un dardo (u otro daño) te da colgado, te suelta. Tras soltarse hay 0,45 s de enfriamiento antes de poder volver a agarrarla.
- **Jaula de Brisa** (Bosque Sombrío): el nudo de la cuerda es sólido mientras está cerrada; si caes encima con **abajo** pulsado (aplastado y a velocidad de caída), la cuerda se rompe, Brisa sale volando y la jaula vacía cae hacia el ácido. Sin abajo solo te apoyas en la cuerda. Es el adelanto de las válvulas del Guardián del Ácido. Al rescatarla queda desbloqueada para siempre (`localStorage slime-brisa`).
- **Brisa jugable** (desde la Cueva de la Marea Ácida): murciélaga morada con el mismo salto, dash y aplastarse que el slime, pero si **mantiene salto en el aire mientras cae, planea** a 55 px/s (en vez de caer a 170 px/s), lo que le permite cruzar huecos anchos por arriba y llegar a repisas altas (como la repisa secreta del tramo 2). Se elige con `P`, con los botones «Slime / Brisa» o con `?personaje=brisa`; la elección se recuerda en `localStorage slime-personaje`.
- **Marea ácida** (Cueva de la Marea): 4 zonas con ciclo propio `sube → alta → baja → reposo`. En la entrada sube 4 s, se queda 2 s y baja 4 s; en la sala alta es más alta y rápida (3 / 1,5 / 3 s). El nivel del ácido cubre las plataformas bajas cuando sube (dañan al tocarlas, como un charco) y deja ver los bancos de roca del fondo cuando baja. El HUD y `__njEstado()` muestran la fase y el nivel de cada marea.
- **Plataformas que se hunden** (Cueva de la Marea): 7 losas flotantes que aguantan 2 s desde que se pisan (avisan con runas naranjas, se hunden 26 px y desaparecen); la del medio de la cadena lleva un Saltarín encima y se hunde el doble de rápido (1 s). Reaparecen a los 2,6 s.
- **Lagos de ácido y corrientes**: los lagos estáticos de la cueva cuestan 1 vida y te devuelven a la banderita al caer; la compuerta tiene una plataforma fija (P) que queda por encima de la marea alta para esperar el ritmo.

## Objetivo

Llegar a la **estrella dorada** al final de cada mapa. Al tocarla suena la melodía, se guarda el mejor tiempo del nivel (en `localStorage`) y se pasa automáticamente al siguiente (`Enter` lo salta al instante; en el nivel 1 la pantalla de resultados dura 4.5 s para leer estrellitas y récord). Al ganar un mapa con jefe (**Pradera → Rey Lancero**; **Colinas de la Pradera → Madre Lanzarrocas**; **El Acantilado al Atardecer → Saltarín Mayor**) los resultados anuncian su sala y `Enter` (o la espera de 4,5 s) entra en `escenaJefe.html?jefe=...&historia=1&volver=N`; al vencer al jefe se vuelve a los niveles en el mapa siguiente (`index.html?nivel=N`). Tras el último mapa se muestra «¡Juego completado!» y `Enter` vuelve al inicio. `R` repite el nivel actual desde el principio (en el nivel 1 también reinicia estrellas y banderitas).

En el nivel 1 las estrellas se recogen tocándolas con el centro del slime; las banderitas activan el punto de control y al caer en un hoyo o al río se pierde 1 vida y se reaparece en la última banderita. Si pierdes todas las vidas también vuelves a la banderita con 3 corazones. En los otros mapas se reaparece en el último sitio pisado.

El HUD (en coordenadas de pantalla) muestra nivel y nombre del mapa, contador `★ X/30` (y `✦` si se encontró el secreto) en el nivel 1, dashes, velocidad vertical, coyote, intentos, tiempo, corazones y una barra de progreso con la marca del último checkpoint. El slime hace una animación de festejo al ganar.

Para probar un mapa directo: `index.html?nivel=N` (1 a 7) o desde la consola `__njNivel(1)`..`__njNivel(7)`. Estado del nivel: `__njEstado()` (incluye además `dormido`, `sleepT`, `colgando`, `brisa`, `jaula`, `lianas`, `hongos`, `personaje`, `brisaDesbloqueada`, `mareas` y `hundibles`).

## Piso de los jefes

El recorrido normal sigue el documento de diseño: antes de cada jefe se pasa su nivel. **Nivel 1 Pradera → Rey Lancero** (sala del castillo), **Nivel 2 Colinas de la Pradera → Madre Lanzarrocas** (cueva de cristales) y **Nivel 3 El Acantilado al Atardecer → Saltarín Mayor** (torre al atardecer, que devuelve al nivel 4, Cueva luminosa); al vencer a cada jefe se continúa en el siguiente mapa. El **Piso de los jefes** es un modo extra (no está en el recorrido normal): se abre con `escenaJefe.html?piso=1` y encadena los cinco jefes: **Rey Lancero**, **Madre Lanzarrocas**, Saltarín Mayor, Guardián del Ácido y Capitán Cerbatana (de momento Rey Lancero, Madre Lanzarrocas y Saltarín Mayor tienen pelea completa; Guardián del Ácido y Capitán Cerbatana son marcadores hasta su implementación). El progreso se guarda en `localStorage` (`slime-jefes`): al volver a entrar se continúa por el primer jefe pendiente, y al completar los cinco se muestra «¡Piso de los jefes completado!» y `Enter` regresa a los niveles. Si ya están todos superados, entrar de nuevo reinicia la cadena desde el Rey Lancero.

El **Rey Lancero** se juega con las mismas teclas (mover, saltar, dash; `R` reinicia el intento, `M` silencia). Patrulla el centro, avisa 0,6 s (se coloca a 125 px de ti), embiste a 280 px/s y si saltas por encima se estrella contra los pinchos: pierde 1 de sus 5 puntos de vida. Al perder el 3.º se enoja (fase 2): corona chueca, embestida un 10 % más rápida y a veces **finta** el aviso con un «¡JA!» (no saltes). Al 5.º golpe queda derrotado con la corona en el suelo. Los pinchos de las paredes también te hacen daño.

La **Madre Lanzarrocas** (Jefe 2) está en una cueva de cristales, sobre una plataforma alta sostenida por dos pilares de 4 puntos cada uno. Su ciclo es reposo → apunta (una sombra pulsante en el suelo sigue tu x) → lanza una roca gigante en parábola → recupera. La roca rueda por el suelo hacia el pilar vivo más cercano y le quita 1 punto; tú puedes saltarla (34 px de alto de choque) o colocarte para que caiga donde convenga. Al caer el primer pilar se enoja (fase 2: tiempos más cortos y lanza más seguido, ojos rojos y vapor); al caer los dos, la plataforma se desploma con ella y el puente cae. El HUD muestra dos indicadores de pilar con 4 marcas cada uno. Se abre también suelto con `escenaJefe.html?jefe=lanzarrocas` y el jefe de prueba con `?dummy=1`; hooks de consola: `__njJefe`, `__njGanar`, `__njEstado`, `__njAvanzar(seg)`.

El **Saltarín Mayor** (Jefe 3) es un slime naranja gigante con seis resortes en una arena fija al atardecer (800×450, suelo en y=390) con un techo de pinchos por tramos (x=100..290, 370..520 y 600..760) y **huecos lisos** entre ellos. Mientras está en `sigue` camina hacia tu x a 55 px/s y se para a 40 px; **cada vez que saltas, salta al instante** en su x actual, sin perseguirte en el aire, y su altura crece con el contador `n`: 90, 140, 190, 240 y 300 px (máximo 5). Con `n=5` su coronilla alcanza el techo: si estás bajo un tramo de pinchos queda **pinchado** (pierde 1 de sus 3 resortes, se queda colgado 0,6 s, se suelta, cae y reinicia `n`); si el techo es liso solo hace «¡bonk!». Su cuerpo te daña al tocarlo salvo mientras está pinchado o derrotado. El HUD muestra 3 resortes de vida, un indicador `saltos: n/5` y marcas de resorte sobre su cabeza; cada salto, caída, aterrizaje, bonk, pinchazo y derrota tiene sonido y partículas propios. Se abre también suelto con `escenaJefe.html?jefe=saltarin` y el jefe de prueba con `?dummy=1`; hooks de consola: `__njJefe`, `__njGanar`, `__njIr`, `__njEstado`, `__njAvanzar(seg)`.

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

**Reglas actualizadas (documento de diseño):** el casco de punta ya no se vence con dash ni pisándolo (siempre daña; se esquiva saltándolo o rodeándolo); el lancero es inofensivo durante su cansancio y puede caer al vacío si pierde el suelo mientras embiste; las rocas del lanzarrocas se asientan 8 s como plataformas temporales (también si caen en un hoyo); los dardos del lanzadardos se clavan 6 s como escalones; y el slime puede **aplastarse** con abajo para esquivar los dardos.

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

- `controller.js` — física y feel (constantes en `C`), incluido el planeo de Brisa (`GLIDE_FALL`, `GLIDE_DECEL`). `controller.test.js` — 11 pruebas.
- `puente.js` + `puente.test.js` — tablas frágiles del puente (aviso 0,5 s, caída, solidez y reinicio). 3 pruebas.
- `nivel2.test.js` — 4 pruebas del nivel Colinas de la Pradera (conteos, saltos obligatorios con la física real, cruce del puente corriendo y caída si te quedas encima).
- `nivel3.test.js` — 4 pruebas del nivel El Acantilado al Atardecer (conteos, 13 saltos obligatorios con la física real, colocación de Saltarines y Lanzadardos y flujo nivel 3 → Saltarín Mayor → nivel 4).
- `bosque.js` + `bosque.test.js` — mecánicas del Mundo 2 (honguito de esporas y nube que duerme 1 s, lianas columpio con péndulo y soltado por impulso o por daño, jaula de Brisa con nudo sólido que se rompe cayendo con abajo). 4 pruebas.
- `nivel4.test.js` — 5 pruebas de El Bosque Sombrío (conteos, 17 saltos obligatorios con la física real, contexto de hongos/lanzadardos, cruce del charco grande con las dos lianas encadenadas mediante el controlador y la jaula de Brisa con y sin abajo).
- `marea.js` + `marea.test.js` — mecánicas de La Cueva de la Marea Ácida: marea rítmica (sube/alta/baja/reposo, retraso inicial y daño por zona) y plataformas que se hunden (2 s, 1 s con peso doble del Saltarín, 2,6 s de reaparición). 4 pruebas.
- `nivel5.test.js` — 6 pruebas de La Cueva de la Marea Ácida (conteos, 26 saltos obligatorios, contexto de mareas/refugios/hongos/dardos, cruce de la cadena de 4 plataformas que se hunden con el controlador y la marea, cruce de la compuerta esperando en el refugio P y salto de la repisa secreta con Brisa frente al slime).
- `enemies.js` — lógica de los cinco enemigos (patrulla, aviso/embestida/recuperación, apuntado/recarga, salto reflejo, línea de visión y dardos del lanzadardos). `enemies.test.js` — 14 pruebas.
- `trampas.js` — lógica de las trampas del techo: estalactitas y piedras caedoras (aviso, caída, impacto, rotura y reaparición). `trampas.test.js` — 7 pruebas.
- `peligros.js` — lógica de las trampas de suelo: pinchos con ciclo, rodillo serrado que patrulla y charco ácido con burbujas. `peligros.test.js` — 6 pruebas.
- `camara.js` — cámara horizontal con clamp al mapa. `camara.test.js` — 1 prueba.
- `escena.js` — motor de niveles: datos de los siete mapas (plataformas, enemigos, meta, tema), nivel 1 con estrellas, banderitas, letreros, río/puente, hoyos, castillo creciente, puerta de meta y resultados; fondos por tema (nubes, sol, árboles, castillo procedural, atardecer del acantilado y bosque nocturno con luna, luciérnagas y resplandor morado), progresión, récords, slime con squash & stretch y festejo, estela por estado, HUD y disparo de sonidos. Incluye el movimiento especial del Bosque Sombrío (sueño por esporas, lianas columpio y jaula de Brisa), la marea y las plataformas que se hunden de la Cueva de la Marea (con su fondo de cueva morada, cristales, lagos, compuerta de tres válvulas y selector de personaje Slime/Brisa) y el dibujo procedural de hongos, esporas, lianas, jaula con Brisa, boca de la cueva del ácido y compuerta.
- `nivel1.test.js` — 4 pruebas de regresión del nivel 1: conteos, saltos obligatorios alcanzables, arcos de estrellas y estrellas solo con dash.
- `generar_estrellas.py` → `estrella.png` (32×32, 6 frames de destellos) y `estrella_grande.png` (48×48, 4 frames). Vistas: `_preview_estrella.png`, `_preview_estrella_grande.png`.
- `sonido.js` — sonidos procedurales con Web Audio API (sin archivos): voz propia para el slime, cada enemigo y el nivel (viento exterior que se cruza con la cascada y las gotas de la cueva, checkpoint y meta). El audio arranca con la primera tecla o clic; `M` silencia y recuerda la preferencia.
- `index.html` — página con el canvas (carga también `bosque.js` y `marea.js`, y tiene el selector de personaje Slime / Brisa).
- `generar_slime.py` → `slime.png` (10 paletas × 9 frames de 48×48: verde, azul, rosa, naranja, morado, rojo, amarillo, turquesa, blanco y negro; contorno grueso, ojos grandes con brillos, boca con lengua y destellos). El color elegido se guarda en `localStorage` (`slime-color`) y tiñe también la estela en el suelo. Vista: `_preview_slime.png`.
- `generar_bloques.py` → `bloques.png` (6 bloques de 32×32). Vista: `_preview_bloques.png`.
- `generar_enemigos.py` → `enemigos.png` (20 frames de 48×48 con el diseño del arte conceptual: lancero rojo furioso, slime morado con casco de acero, gólem de piedra, saltarín naranja y lanzadardos turquesa con carcaj y cerbatana, más el dardo en vuelo; incluye guardia, aviso/embestida, cansancio, apuntado, disparo con fogonazo, recarga y salto). Vista: `_preview_enemigos.png`.
- `generar_trampas.py` → `trampas.png` (12 frames de 48×48: estalactita 0-5 y piedra caedora 6-11), `pinchos.png` (5 frames), `rodillo.png` (8 frames de giro) y `acido.png` (4 frames de burbujeo). Vistas: `_preview_trampas.png`, `_preview_pinchos.png`, `_preview_rodillo.png`, `_preview_acido.png`.
- `cueva.html` + `cueva.js` — arte de la cueva luminosa procedural; `cueva.js` expone `dibujarCueva(ctx, W, H)` y `cueva.html` es su vista previa. En el nivel se usa como fondo del tramo final.
- `jefes.js` + `jefes.test.js` — lógica pura de las arenas de jefes: `ARENA_PRUEBA`, `ARENA_LANCERO` (Rey Lancero completo) y `ARENA_LANZARROCAS` (Madre Lanzarrocas: sombra que sigue al jugador, roca en parábola, elección de pilar, pilares de 4 HP, fase 2, derrota del puente, contacto con rocas) y `ARENA_SALTARIN` (Saltarín Mayor: techo de pinchos por tramos y huecos, seguimiento a 55 px/s con parada a 40 px, copia de saltos con tabla de alturas 90/140/190/240/300, bonk en hueco liso, pinchado con reinicio de `n` y derrota a los 3 pinchazos, contacto con el cuerpo); 29 pruebas.
- `particulas.js` + `particulas.test.js` — partículas de las arenas (polvo, líneas de velocidad, chispas, astillas, estrellas orbitales). 7 pruebas.
- `generar_madre.py` → `jefe_lanzarrocas.png` (4×6 cuadros de 112×112: reposo, apunta, lanza, recupera, enojo, derrota), `roca_gigante.png` (8 frames de 64×64), `pilar.png` (5 frames de 32×252) y `_preview_madre.png`.
- `generar_saltarin.py` → `jefe_saltarin.png` (6×7 cuadros de 96×96: sigue, salta, cae, aterriza, pinchado, aturdido y derrota; ancla pies (48, 90)), `techo_pinchos.png` (2 frames de 48×48 de viga con pinchos metálicos) y `_preview_saltarin.png`.
- `generar_brisa.py` → `brisa.png` (10 cuadros de 48×48 en una fila: idle 2, correr 4, salto, caída, planeo y dash; ancla pies (24, 44)) y `_preview_brisa.png`.
- `escenaJefe.js` + `escenaJefe.html` — arenas de jefes jugables: castillo del Rey Lancero (`ARENA_LANCERO`), cueva de cristales de la Madre Lanzarrocas (`ARENA_LANZARROCAS`, con pilares que se agrietan, plataforma que se inclina y se desploma, sombra del objetivo y HUD con dos indicadores de pilar) y torre del Saltarín Mayor (`ARENA_SALTARIN`, con cielo de atardecer que se oscurece, techo de pinchos por tramos, arena con huecos lisos, marcas de altura `n` sobre la cabeza, squash & stretch de la hoja y HUD con 3 resortes e indicador `saltos: n/5`). Piso de los jefes con progreso en `localStorage` (`slime-jefes`) y regreso con `Enter` a los niveles; `?piso=1`, `?jefe=saltarin`, `?dummy=1` y hooks `__njJefe`, `__njGanar`, `__njIr`, `__njEstado`, `__njAvanzar`.
- `generar_jefes.py` → `jefe_lancero.png` (hoja 1280×1440), `jefe_lancero.json`, `_preview_rey.png` y `arena_castillo.png` (tiles de 32×32 del castillo). `generar_pared_pinchos.py` → `pared_pinchos.png` (2 cuadros de 48×48) y `_preview_pared_pinchos.png`.
- `sonido.js` incluye además los sonidos de la Madre Lanzarrocas (`madreApunta`, `madreLanza`, `rocaCae`, `rocaRueda`, `pilarGolpe`, `pilarCae`, `madreEnojo`, `puenteCae`), los de las tablas (`tablaCruje`, `tablaCae`), los `rey*` del Rey Lancero (`reyAviso`, `reyCarga`, `reyPaso`, `reyFinta`, `reyEstrella`, `reyAturdido`, `reyEnojo`, `reyDerrota`), los `mayor*` del Saltarín Mayor (`mayorSalta(n)`, `mayorCae`, `mayorAterriza`, `mayorBonk`, `mayorPinchado`, `mayorAturdido`, `mayorDerrota`) los del Bosque Sombrío (`hongoAviso`, `hongoEsporas`, `slimeDuerme`, `slimeDespierta`, `lianaAgarra`, `lianaSuelta`, `cuerdaRompe`, `brisaRescate`) y los de la Cueva de la Marea (`mareaSube`, `mareaBaja`, `plataformaAviso`, `plataformaHunde`, `plataformaReaparece`, `brisaPlaneo`) y `sonido.test.js` (8 pruebas).
- `IDEAS.md` — ideas y conceptos pendientes (incluye los 5 jefes finales). `JEFES_TAREAS.md` — plan detallado de tareas, movimiento y animaciones para crear a los 5 jefes uno por uno (Jefes 1 a 3 implementados: Rey Lancero, Madre Lanzarrocas y Saltarín Mayor; faltan Guardián del Ácido y Capitán Cerbatana).

## Pruebas

```powershell
node --test controller.test.js enemies.test.js camara.test.js trampas.test.js peligros.test.js puente.test.js bosque.test.js marea.test.js nivel1.test.js nivel2.test.js nivel3.test.js nivel4.test.js nivel5.test.js jefes.test.js particulas.test.js sonido.test.js
```

## Pendiente

Siguiente en el documento: Mundo 2 · Nivel 3 (El Lago de Ácido: balsas, válvula de práctica y rescate de Ruperto) y el Jefe 4 Guardián del Ácido; después el Mundo 3 (El Camino a la Fortaleza con Tula, El Interior de la Fortaleza, Las Torres y el Tejado) y el Capitán Cerbatana; y el protagonista jugable Ruperto (lengua-gancho) y Tula (caparazón). Pulido opcional pendiente del Nivel 2: corrientes de aire caliente que descontrolen a Brisa, el lanzadardos que acelera el hundimiento al dar y el lancero que reaparece aturdido tras llevárselo la marea. Ideas menores en `IDEAS.md`.
