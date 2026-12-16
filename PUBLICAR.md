# SlimeRun — lista para publicar

## Estado
- Nombre de trabajo: **SlimeRun** — «La aventura de Slime, Brisa, Ruperto y Tula».
- 11 niveles, 5 jefes, 4 protagonistas jugables.
- Portada, selector de personaje/color, HUD limpio, títulos de nivel, intros de jefe, secuencias de derrota, panel de resultados y pantalla final.
- Guardado de avance (`slime-progreso`) con **Continuar** y **Nueva partida** en la portada.
- Flujo final: niveles 1→11 y después **Capitán Cerbatana** (jefe final) → `final.html`.
- Controles táctiles para móvil/tablet (`controles_touch.js`).
- Pruebas: `node --test` sobre todos los `*.test.js` (224 pruebas).

## Empaquetar para itch.io / web
```powershell
cd nuevo-juego
.\empaquetar.ps1
```
Genera `dist\SlimeRun-itch.zip` solo con los archivos de ejecución (sin tests, generadores, previews ni documentación). En itch.io: crear proyecto tipo **HTML**, subir el zip y marcar «This file will be played in the browser». El `index.html` de la raíz redirige a la portada.

Para probar el zip localmente, descomprímelo y sirve la carpeta con un servidor estático (por ejemplo `python -m http.server 8000`). No requiere backend; los récords, desbloqueos y avance viven en `localStorage`.

## Antes de subirlo (checklist manual)
- [ ] Pasar los 11 niveles y los 5 jefes con Slime, Brisa, Ruperto y Tula.
- [ ] Probar **Continuar** y **Nueva partida** en un navegador limpio.
- [ ] Probar el flujo nivel 11 → Capitán → final → Jugar de nuevo.
- [ ] Probar en móvil real (o `?touch=1`): mover, saltar, dash, abajo/caparazón, arriba/apuntar, lengua.
- [ ] Pase rápido en Chrome, Firefox y Edge/Safari.
- [ ] Revisar textos y que no se corten en ventanas estrechas.

## Decisiones editoriales / legales
- **Título:** SlimeRun es un título de trabajo; comprobar que no choca con otro juego en itch.io antes de publicarlo.
- **Créditos y licencia:** decidir licencia (por ejemplo, código MIT y arte con derechos reservados, o la que se prefiera) y añadir un archivo `LICENSE`/`CREDITOS.md` con autoría del código y de las ilustraciones generadas.
- **Hooks de desarrollo:** `window.__nj*` (`__njGanar`, `__njNivel`, etc.) siguen disponibles en la build pública como atajos de prueba; si se quiere una build más limpia, gatearlos con `?dev=1` o eliminarlos en el empaquetado.
- **Accesibilidad pendiente opcional:** opción de reducir sacudida/destellos, remapeo de teclas y botón visible de silencio en pantalla (ahora `M`).
