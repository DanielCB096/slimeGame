# Créditos de SlimeRun

**SlimeRun: La aventura de Slime, Brisa, Ruperto y Tula**

- **Autor, diseño y programación:** Daniel Bernal (Daniel Cuevas Bernal)
- **Año:** 2026
- **Contacto:** daniel.cb096@gmail.com · GitHub [@DanielCB096](https://github.com/DanielCB096)

## Qué hizo cada parte

| Parte | Autoría | Detalle |
| --- | --- | --- |
| Diseño del juego, niveles, jefes y mecánicas | Daniel Bernal | 11 niveles, 5 jefes, 4 protagonistas, modo Piso de los jefes |
| Programación | Daniel Bernal (dirección, pruebas y revisión), con ayuda de un asistente de programación con IA | JavaScript vanilla sobre Canvas 2D, sin librerías externas en tiempo de ejecución |
| Textos y diálogos del juego | Redactados con ayuda de IA y revisados por el autor | Letreros, avisos, descripciones, textos de la interfaz |
| Sonido y música | Daniel Bernal | Síntesis procedural con Web Audio API (`sonido.js`): efectos, voces de cada personaje y ambientes; no usa grabaciones ni archivos de audio ni modelos de audio generativo |
| Sprites, animaciones, tiles, fondos y jefes | Daniel Bernal | Arte pixel art propio, generado con scripts de Python + Pillow incluidos en el proyecto (`generar_*.py`); no es salida directa de un modelo de IA generativo |
| Ilustraciones de portada y del final | Creadas con **inteligencia artificial generativa** a partir de indicaciones del autor | `pantalla_inicio.webp` y `final_juego.webp` |
| Icono de la app | Daniel Bernal | Recorte de la ilustración de portada centrado en Slime |
| App Android (WebView offline) | Daniel Bernal | Proyecto Android propio (`MainActivity.java`, Manifest, recursos e iconos) |
| Pruebas | Daniel Bernal | Suite de pruebas con `node --test` sobre los `*.test.js` |

## Uso de inteligencia artificial

- **Gráficos:** las ilustraciones de portada y del final (`pantalla_inicio.webp`, `final_juego.webp`) se crearon con herramientas de IA generativa a partir de indicaciones del autor. El resto del arte (sprites, animaciones, tiles, fondos, jefes e icono) es pixel art generado con scripts propios de Python/Pillow, no con modelos de IA generativa.
- **Código:** el código HTML, CSS, JavaScript y el proyecto Android se desarrollaron con ayuda de un asistente de programación con IA, bajo la dirección, las pruebas y la revisión del autor.
- **Texto y diálogos:** los textos del juego se redactaron con ayuda de IA y se revisaron a mano.
- **Sonido:** no se usó IA generativa; es síntesis procedural propia con Web Audio API.

En itch.io el proyecto está marcado en la sección **Generative AI disclosure** como que contiene salida de IA generativa (gráficos, código y texto).

## Tecnologías y herramientas

- **Juego web:** HTML, CSS y JavaScript (Canvas 2D y Web Audio API), sin dependencias de terceros.
- **Arte:** Python + Pillow (PIL) mediante los scripts `generar_*.py`; las dos ilustraciones grandes (portada y final) se generaron con herramientas de IA generativa.
- **Pruebas:** Node.js (`node --test`).
- **APK Android:** Android SDK (build-tools 36.0.0, plataforma android-36), JDK 17, WebView nativo; compilado con `aapt2`, `javac`, `d8`, `zipalign` y `apksigner`.
- **Tipografías:** fuentes del sistema (no se distribuyen fuentes externas).

## Inspiración

El control de Slime (salto variable, *coyote time*, *buffer* de salto, *dash* en 8 direcciones y deslizamiento por paredes) está inspirado en la sensación de juego de **Celeste** (Maddy Makes Games). SlimeRun es una obra original: no está afiliada a Celeste ni usa sus sprites, sonidos, nombres o códigos.

## Licencias

- **Código:** licencia MIT.
- **Arte, sonido e ilustraciones:** todos los derechos reservados (se permite jugar, grabar vídeos, hacer reseñas y fan art no comercial con atribución).

El texto completo está en [`LICENSE`](LICENSE).

## Notas para el autor

- Las ilustraciones de portada y final son de IA generativa: anota con qué herramienta y fecha se hicieron y revisa sus términos de uso (la mayoría de chats de IA permiten uso comercial, pero algunos planes gratuitos de herramientas de imagen lo restringen). No hace falta publicar esa nota, pero sí conservarla.
- Mantén la divulgación de IA de itch.io sincronizada con este archivo si cambia algo (por ejemplo, si se añade arte o sonido hecho con IA).
- Si participaron más personas (pruebas, ideas, arte), añadirlas a este archivo antes de publicar.
