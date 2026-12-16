# SlimeRun: La aventura de Slime, Brisa, Ruperto y Tula — lista para publicar

## Estado
- Título oficial: **SlimeRun: La aventura de Slime, Brisa, Ruperto y Tula**. «SlimeRun» queda como nombre corto para el icono, la URL y menciones informales; el subtítulo distingue el juego de otro «SlimeRun» ya publicado en itch.io.
- 11 niveles, 5 jefes, 4 protagonistas jugables.
- Portada, selector de personaje/color, HUD limpio, títulos de nivel, intros de jefe, secuencias de derrota, panel de resultados y pantalla final.
- Guardado de avance (`slime-progreso`) con **Continuar** y **Nueva partida** en la portada.
- Flujo final: niveles 1→11 y después **Capitán Cerbatana** (jefe final) → `final.html`.
- Controles táctiles para móvil/tablet (`controles_touch.js`).
- Pruebas: `node --test` sobre todos los `*.test.js` (225 pruebas).

## Empaquetar para itch.io / web
```powershell
cd nuevo-juego
.\empaquetar.ps1
```
Genera `dist\SlimeRun-itch.zip` solo con los archivos de ejecución (sin tests, generadores, previews ni documentación). En itch.io: crear proyecto tipo **HTML**, subir el zip y marcar «This file will be played in the browser». El `index.html` de la raíz redirige a la portada.

Para probar el zip localmente, descomprímelo y sirve la carpeta con un servidor estático (por ejemplo `python -m http.server 8000`). No requiere backend; los récords, desbloqueos y avance viven en `localStorage`.

## APK Android (WebView offline)

APK generado fuera del repo (no se versiona el binario): `C:\proyectos\InboxAll\SlimeRun.apk` y copia en `C:\Users\anxoD\Downloads\SlimeRun.apk`.

- Paquete `com.slimerun.game`, versión 1.0 (versionCode 1), **minSdk 24** (Android 7+), targetSdk 36, orientación horizontal (`sensorLandscape`), pantalla completa inmersiva y **botón Atrás** con `OnBackInvokedCallback`: dentro de un nivel o jefe vuelve a la pantalla anterior (portada); en portada o final cierra la app.
- Controles táctiles con **joystick** a la izquierda (4 direcciones) y botones **E / Dash / Saltar** a la derecha, separados de los bordes; el canvas ocupa todo el alto disponible.
- Lleva dentro `assets/www/` con los 54 archivos de ejecución (los mismos de `empaquetar.ps1`), así que funciona sin internet; `localStorage` guarda avance, récords y desbloqueos.
- El WebView añade `SlimeRunApp` al user-agent y `controles_touch.js` lo detecta para mostrar siempre los controles táctiles.
- Proyecto Android base (Manifest, `MainActivity.java`, recursos e iconos, sin assets) en `C:\proyectos\InboxAll\android_slimerun`.
- Firma: `android_slimerun\slimerun.keystore` (alias `slimerun`, contraseña `slimerun123`). **No subir el keystore a repos públicos** y guardarlo: hace falta el mismo para actualizar la app manteniendo el paquete.
- Instalación: pasar el APK al móvil y permitir «instalar apps desconocidas», o por USB con `adb install -r SlimeRun.apk`.
- Para publicar en Google Play habría que generar un **AAB** firmado con un keystore propio y subir la ficha; este APK sirve para instalación directa y pruebas.

## Antes de subirlo (checklist manual)
- [ ] Pasar los 11 niveles y los 5 jefes con Slime, Brisa, Ruperto y Tula.
- [ ] Probar **Continuar** y **Nueva partida** en un navegador limpio.
- [ ] Probar el flujo nivel 11 → Capitán → final → Jugar de nuevo.
- [ ] Probar en móvil real (o `?touch=1`): mover, saltar, dash, abajo/caparazón, arriba/apuntar, lengua.
- [ ] Pase rápido en Chrome, Firefox y Edge/Safari.
- [ ] Revisar textos y que no se corten en ventanas estrechas.

## Paquete de publicación
- `LICENSE`: código con licencia MIT; arte, sonido e ilustraciones con **todos los derechos reservados** (se permite jugar, grabar vídeos, reseñas y fan art no comercial con atribución; no se permite redistribuir ni reutilizar los recursos sin permiso). Incluye una nota sobre las ilustraciones generadas con IA.
- `CREDITOS.md`: autoría, herramientas, inspiración y licencias; indica que las ilustraciones de portada y final se crearon con IA generativa.
- `PRIVACIDAD.md`: política de privacidad en español (con resumen en inglés); no se recogen datos personales y todo el avance vive en `localStorage`/almacenamiento de la app.
- `FICHA_ITCH.md`: textos listos para la página de itch.io (descripción corta y larga en español e inglés, etiquetas, controles, capturas, pasos de subida y ficha de referencia para Google Play).
- `publicacion/portada_itch_630x500.png`, `publicacion/icono_512.png` y `publicacion/capturas/*.png` (9 capturas 1280×720).

## Decisiones editoriales / legales
- **Título:** se publica como **SlimeRun: La aventura de Slime, Brisa, Ruperto y Tula** para distinguirlo del «SlimeRun» de Zebbie que ya existe en itch.io. Usar ese título completo en la ficha y una URL propia disponible (por ejemplo `slimerun-brisa-tula`).
- **Ilustraciones de portada y final:** son creadas con IA generativa; queda anotado en `CREDITOS.md` y `LICENSE`. Antes de publicar, confirmar los términos de la herramienta usada y guardar una captura de esos términos (la mayoría de chats de IA permiten uso comercial; algunos planes gratuitos de herramientas de imagen lo restringen).
- **Hooks de desarrollo:** `window.__nj*` (`__njGanar`, `__njNivel`, etc.) siguen disponibles en la build pública como atajos de prueba; si se quiere una build más limpia, gatearlos con `?dev=1` o eliminarlos en el empaquetado.
- **Accesibilidad pendiente opcional:** opción de reducir sacudida/destellos, remapeo de teclas y botón visible de silencio en pantalla (ahora `M`).
