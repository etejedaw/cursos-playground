# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto

Clon de **Arkanoid** con HTML + CSS + JS puro y cero dependencias. Es un ejercicio del curso "Claude Code: Guía completa para desarrolladores de software" dentro del monorepo `cursos-playground`: cada carpeta numerada de `22-CCGC` es un ejercicio independiente, así que no compartas código con `02-asteroids`, `03-claude-tetris` ni otros hermanos.

El juego está implementado según las SPEC 01 y 02 (ver [Specs](#specs)): un único nivel de 6 filas × 15 columnas, 3 vidas, 10 puntos por bloque, control solo con teclado y efectos de rotura con sonido. No hay `package.json`, bundler, tests ni linter, y no debes introducir tooling salvo petición explícita.

## Correr

Abre `index.html` en el navegador o sirve la carpeta (necesario si el navegador bloquea la carga de assets desde `file://`):

```bash
npx serve .                  # http://localhost:3000
```

No hay paso de build ni tests automáticos: los cambios se ven recargando la página y se verifican a mano contra los criterios de aceptación de la spec.

## Arquitectura

Tres archivos en la raíz: `index.html` (canvas `#game` de 480×640, carga `assets/spritesheet.js` y después `game.js`), `style.css` (centrado y escalado visual del canvas) y `game.js` (toda la lógica).

`game.js` es un script clásico, no un módulo ES, que usa las globales de `spritesheet.js`:

- **Estado único:** todo vive en el objeto `state` (`phase`, `lives`, `score`, `paddle`, `ball`, `blocks`, `explosions`, `particles`, `soundEnabled`, `keys`). Coordenadas en píxeles del canvas con origen arriba a la izquierda y velocidades en px/s.
- **Fases:** `start` → `ready` (bola pegada a la pala) → `playing` ⇄ `paused`, y desde `playing` vuelve a `ready` al perder una vida (`loseLife`) o pasa a `gameover` (0 vidas) o `won` (90 bloques rotos). `Espacio` avanza (`handleActionKey`), `P`/`Esc` pausan (`togglePause`) y `M` alterna el sonido (`toggleSound`) en cualquier fase. `resetGame` restaura vidas, puntos, bloques y vacía los efectos.
- **Bucle:** `loadSpritesheet(startLoop)` arranca `requestAnimationFrame`; `frame` calcula `dt` en segundos limitado a `MAX_DELTA_SECONDS` (1/30) para evitar el efecto túnel, y llama a `update(dt)` y `draw()`. Todo movimiento se integra con `dt` para que la velocidad no dependa de la frecuencia del monitor.
- **Física:** rebote especular simple en paredes, pala y bloques (la bola rebota sobre el eje de menor penetración). La bola se lanza a 30° de la vertical (`LAUNCH_ANGLE_FROM_VERTICAL`). No hay ángulo según el punto de impacto en la pala.
- **Efectos de rotura (SPEC 02):** `state.explosions` y `state.particles` acumulan su tiempo en `elapsedMs` con el `dt` del bucle, nunca con `performance.now()`. `advanceEffects` los hace avanzar en todas las fases salvo `paused`, así que se congelan en pausa y terminan sobre las pantallas de victoria y game over. La explosión dura `BLOCK_EXPLOSION_DURATION_MS` (300 ms) y no usa el `EXPLOSION_DURATION` de `spritesheet.js`; cada bloque suelta `PARTICLES_PER_BLOCK` (8) cuadrados de 3×3 px con gravedad, color de `PARTICLE_COLORS` y opacidad decreciente durante 500 ms. Velocidad y gravedad de las partículas son ajustables; número, tamaño y duración los fija la spec.
- **Orden de pintado:** HUD, bloques, explosiones, partículas, pala, bola (salvo en `start`) y overlay de fase (`OVERLAY_MESSAGES`). El HUD muestra `SILENCIO` cuando el sonido está desactivado.

## Specs

El diseño está documentado en `specs/`, y cada spec incluye modelo de datos, plan, criterios de aceptación y decisiones con su motivo. Antes de cambiar comportamiento, lee la spec que lo definió: sus decisiones **Sí/No** son restricciones vigentes salvo que una spec posterior las revierta.

| Spec | Estado | Qué define |
| --- | --- | --- |
| `01-mvp-jugable.md` | Implementado | Estructura de archivos, nivel único, pala, bola, bloques, vidas, puntuación, fases, explosiones y delta time. Prohibía el sonido. |
| `02-destruccion-animada-con-sonido.md` | Implementado | Explosión de 300 ms, partículas, `break-sound.mp3` y tecla `M`. Revierte la prohibición de sonido de la SPEC 01 solo para la rotura de bloques. |

Fuera de alcance según las specs, y por tanto candidatos a una spec nueva en lugar de un cambio directo: varios niveles, récord y cualquier persistencia (`localStorage`, incluida la preferencia de sonido), ratón o táctil, power-ups y bloques de varios golpes o indestructibles, ángulo de rebote según el impacto en la pala, `ball-bounce.mp3` y música, volumen o menú de opciones, y destello, temblor de pantalla o puntos flotantes.

Restricciones que comparten ambas specs: no modificar `assets/spritesheet.js` ni `assets/spritesheet-breakout.png`, y no añadir dependencias ni tooling.

## Flujo spec-driven

El trabajo se organiza con dos skills de `Klerith/fernando-skills` (versionadas en `skills-lock.json`, fuente real en `.agents/skills/`, enlazadas con symlinks desde `.claude/skills/`):

- `/spec <descripción>` diseña una spec de forma guiada (hace preguntas, sin escribir código) y la guarda en `specs/NN-slug.md` con la estructura de `.agents/skills/spec/template.md`.
- `/spec-impl <NN-slug>` implementa una spec **solo si su estado significa "Aprobado"**, crea una rama git con el nombre de la spec y avanza paso a paso pausando para revisar diffs. `specs/.spec-config.yml` tiene `AutoCreateBranch: true`, así que la rama `spec-NN-slug` se crea sin preguntar.

Cada spec implementada sigue el mismo ciclo, visible en el historial de git: un commit por paso del plan, un commit que actualiza `README.md` y `CLAUDE.md`, otro que marca los criterios de aceptación con `[X]`, el merge de la rama a `main` y un último commit que cambia el estado de la spec a `Implementado`. Si te piden implementar algo grande, el camino previsto es spec primero, código después.

`.claude/commands/SKILL.md` es la skill `alfred` (responder como el mayordomo de Batman); solo se activa si el usuario la invoca.

## Assets

- `assets/spritesheet-breakout.png` es la hoja de sprites única y `assets/spritesheet.js` su cargador. Es un script clásico que declara globales: `SPRITES` (`paddle`, `ball` y `blocks` por color: `gray`, `red`, `yellow`, `cyan`, `magenta`, `hotpink`, `green`), `EXPLOSION_FRAMES` (4 fotogramas de 32×16 por color; `gray` reutiliza los de `red`) y `EXPLOSION_DURATION` (150 ms, sin uso desde la SPEC 02).
- Para usarlo: `loadSpritesheet(cb)` carga la imagen en un canvas fuera de pantalla y ejecuta los callbacks cuando está lista (varias llamadas se encolan); `drawSprite(ctx, name, x, y, w, h)` acepta `'paddle'`, `'ball'` o `'block_<color>'`; `drawFrame(ctx, frame, x, y, w, h)` pinta un fotograma suelto (explosiones). Ambas funciones no hacen nada hasta que la hoja ha cargado, así que el bucle de juego debe arrancar desde el callback de `loadSpritesheet`. La ruta `assets/spritesheet-breakout.png` es relativa al HTML.
- Tamaños de dibujo: los bloques a su tamaño nativo (32×16, 15 columnas llenan los 480 px), la pala (sprite de 162×14) escalada a 96×14 y la bola (16×16) a 12×12. Las filas van de arriba abajo en `red`, `yellow`, `cyan`, `magenta`, `hotpink`, `green` (`gray` no se usa).
- `assets/sounds/` contiene `ball-bounce.mp3` y `break-sound.mp3`. Solo se usa `break-sound.mp3`: `game.js` lo reproduce con `BREAK_SOUND.cloneNode()` en cada rotura para que los sonidos se solapen (se descartaron Web Audio API, que falla desde `file://`, y un único `<audio>` rebobinado, que corta el anterior), ignora el rechazo de `play()` y respeta `state.soundEnabled`, que vuelve a `true` al recargar.

## Notas

- Textos de UI y documentación en español; identificadores en inglés.
- Al cerrar una spec, actualiza `README.md` (archivos, controles, reglas) y este `CLAUDE.md`.
