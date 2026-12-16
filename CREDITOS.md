# Créditos de SlimeRun

**SlimeRun** — «La aventura de Slime, Brisa, Ruperto y Tula»

- **Autor, diseño y programación:** Daniel Bernal (Daniel Cuevas Bernal)
- **Año:** 2026
- **Contacto:** daniel.cb096@gmail.com · GitHub [@DanielCB096](https://github.com/DanielCB096)

## Qué hizo cada parte

| Parte | Autoría | Detalle |
| --- | --- | --- |
| Diseño del juego, niveles, jefes y mecánicas | Daniel Bernal | 11 niveles, 5 jefes, 4 protagonistas, modo Piso de los jefes |
| Programación | Daniel Bernal | JavaScript vanilla sobre Canvas 2D, sin librerías externas en tiempo de ejecución |
| Sonido y música | Daniel Bernal | Síntesis procedural con Web Audio API (`sonido.js`): efectos, voces de cada personaje y ambientes; no usa grabaciones ni archivos de audio |
| Sprites, animaciones, tiles, fondos y jefes | Daniel Bernal | Arte pixel art propio, generado con scripts de Python + Pillow incluidos en el proyecto (`generar_*.py`) |
| Ilustraciones de portada y del final | Material aportado por el autor | `pantalla_inicio.webp` y `final_juego.webp` |
| Icono de la app | Daniel Bernal | Recorte de la ilustración de portada centrado en Slime |
| App Android (WebView offline) | Daniel Bernal | Proyecto Android propio (`MainActivity.java`, Manifest, recursos e iconos) |
| Pruebas | Daniel Bernal | Suite de pruebas con `node --test` sobre los `*.test.js` |

## Tecnologías y herramientas

- **Juego web:** HTML, CSS y JavaScript (Canvas 2D y Web Audio API), sin dependencias de terceros.
- **Arte:** Python + Pillow (PIL) mediante los scripts `generar_*.py`.
- **Pruebas:** Node.js (`node --test`).
- **APK Android:** Android SDK (build-tools 36.0.0, plataforma android-36), JDK 17, WebView nativo; compilado con `aapt2`, `javac`, `d8`, `zipalign` y `apksigner`.
- **Tipografías:** fuentes del sistema (no se distribuyen fuentes externas).

## Inspiración

El control de Slime (salto variable, *coyote time*, *buffer* de salto, *dash* en 8 direcciones y deslizamiento por paredes) está inspirado en la sensación de juego de **Celeste** (Maddy Makes Games). SlimeRun es una obra original: no está afiliada a Celeste ni usa sus sprites, sonidos, nombres o códigos.

## Licencias

- **Código:** licencia MIT.
- **Arte original y sonido:** Creative Commons Atribución 4.0 Internacional (CC BY 4.0).

El texto completo está en [`LICENSE`](LICENSE).

## Notas para el autor

- Si alguna ilustración se generó con una herramienta de IA o externa, conviene confirmar que sus términos de uso permiten la distribución comercial (y, si aplica, la licencia CC BY 4.0) antes de publicar.
- Si participaron más personas (pruebas, ideas, arte), añadirlas a este archivo antes de publicar.
