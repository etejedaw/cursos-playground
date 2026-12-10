# SPEC 02 — Destrucción de bloques animada y con sonido

> **Status:** Implementado
> **Depends on:** SPEC 01
> **Date:** 2026-12-09
> **Objective:** Hacer más visible la destrucción de un bloque con una explosión de 300 ms, partículas del color del bloque y el sonido `break-sound.mp3`, que se puede silenciar con `M`.

## Why this spec exists

La SPEC 01 ya muestra una explosión de 4 fotogramas al romper un bloque, pero dura 150 ms y casi no se aprecia. Además, avanza con `performance.now()`, así que sigue corriendo con el juego en pausa. Esta spec amplía ese efecto y revierte la decisión de la SPEC 01 de no tener sonido, solo para la rotura de bloques.

## Scope

**In:**

- Explosión de sprites de 300 ms, con una constante propia en `game.js` en lugar de `EXPLOSION_DURATION`.
- 8 partículas por bloque roto: cuadrados de 3×3 px del color del bloque, con dirección aleatoria, gravedad y desvanecimiento durante 500 ms.
- Explosiones y partículas avanzan con el delta time del bucle: se congelan en `paused` y siguen avanzando en el resto de fases.
- Reproducir `assets/sounds/break-sound.mp3` en cada rotura; roturas seguidas se solapan.
- Tecla `M` para alternar el sonido en cualquier fase, sin persistencia, con el indicador `SILENCIO` en el HUD cuando está desactivado.
- Pista `M: sonido` en la pantalla de inicio.
- Actualizar `README.md` y `CLAUDE.md`.

**Out of scope (for future specs):**

- Sonido de rebote (`ball-bounce.mp3`) y música de fondo.
- Persistencia de la preferencia de sonido (`localStorage`).
- Control de volumen o menú de opciones.
- Destello del bloque, temblor de pantalla y puntos flotantes (`+10`).
- Bloques de varios golpes o con grietas.
- Modificar `assets/spritesheet.js` o `assets/spritesheet-breakout.png`.

## Data model

```js
const BLOCK_EXPLOSION_DURATION_MS = 300;
const PARTICLES_PER_BLOCK = 8;
const PARTICLE_LIFETIME_MS = 500;
const PARTICLE_SIZE = 3;
const PARTICLE_SPEED = { min: 60, max: 160 };
const PARTICLE_GRAVITY = 600;
const PARTICLE_COLORS = {
  red: '#e53935',
  yellow: '#fdd835',
  cyan: '#00bcd4',
  magenta: '#d500f9',
  hotpink: '#ff4081',
  green: '#43a047',
};
const BREAK_SOUND = new Audio('assets/sounds/break-sound.mp3');

const state = {
  // ...campos de la SPEC 01
  explosions: [],
  particles: [],
  soundEnabled: true,
};

const explosion = { x: 0, y: 0, color: 'red', elapsedMs: 0 };
const particle = { x: 0, y: 0, vx: 0, vy: 0, color: '#e53935', elapsedMs: 0 };
```

Convenciones:

- `explosion.startedAt` desaparece: el tiempo transcurrido se acumula en `elapsedMs` con el `dt` de `update`.
- Las partículas nacen en el centro del bloque roto; velocidad en px/s y gravedad en px/s², integradas con `dt`.
- La opacidad de una partícula es `1 - elapsedMs / PARTICLE_LIFETIME_MS`.
- Velocidad y gravedad de las partículas son valores iniciales ajustables durante la implementación; el número, el tamaño y la duración no.
- `soundEnabled` vuelve a `true` al recargar la página y no cambia al reiniciar partida.

## Implementation plan

1. Migrar las explosiones a `elapsedMs` avanzado con `dt` y usar `BLOCK_EXPLOSION_DURATION_MS`. `update` hace avanzar los efectos en todas las fases salvo `paused`. Prueba manual: la explosión dura visiblemente más, se congela al pausar y la del último bloque termina sobre la pantalla de victoria.
2. Crear `PARTICLES_PER_BLOCK` partículas al romper un bloque, moverlas con gravedad, dibujarlas con `fillRect` y opacidad decreciente, y eliminarlas al cumplir `PARTICLE_LIFETIME_MS`. `resetGame` vacía `state.particles`. Prueba manual: cada rotura suelta 8 fragmentos del color del bloque que caen y se desvanecen.
3. Reproducir `BREAK_SOUND` con `cloneNode()` en cada rotura si `soundEnabled` es `true`, ignorando el rechazo de la promesa de `play()`. Prueba manual: cada bloque suena y dos roturas seguidas se oyen superpuestas.
4. Tecla `M` que alterna `state.soundEnabled`, indicador `SILENCIO` centrado en el HUD y pista `M: sonido` en la pantalla de inicio. Prueba manual: `M` silencia y reactiva el sonido en cualquier fase.
5. Actualizar `README.md` (controles y sonido) y `CLAUDE.md` (sonido, partículas y tiempo de los efectos).

## Acceptance criteria

- [X] Abrir `index.html` (directamente o con `npx serve .`) carga el juego sin errores en la consola.
- [X] Romper un bloque muestra su explosión de sprites durante 300 ms.
- [X] Romper un bloque suelta exactamente 8 partículas de 3×3 px del color del bloque que caen y desaparecen a los 500 ms.
- [X] En pausa, explosiones y partículas quedan inmóviles y reanudan desde el mismo punto al continuar.
- [X] La explosión y las partículas del último bloque terminan su animación sobre la pantalla de victoria.
- [X] Reiniciar la partida no deja explosiones ni partículas de la partida anterior.
- [X] Cada bloque roto reproduce `break-sound.mp3` una vez y dos roturas seguidas se oyen superpuestas.
- [X] `M` alterna el sonido en cualquier fase y el HUD muestra `SILENCIO` solo cuando está desactivado.
- [X] Con el sonido desactivado, romper bloques no reproduce audio.
- [X] Recargar la página deja el sonido activado.
- [X] No se reproduce `ball-bounce.mp3` ni ningún otro audio.
- [X] Si el audio no se puede cargar o reproducir, el juego sigue funcionando sin errores no capturados.
- [X] `assets/spritesheet.js` y `assets/spritesheet-breakout.png` no cambian.
- [X] El repositorio no contiene `package.json`, bundler ni dependencias nuevas.

## Decisions

- **Sí:** constante `BLOCK_EXPLOSION_DURATION_MS = 300` en `game.js`. `EXPLOSION_DURATION` vive en `spritesheet.js`, que no se modifica.
- **No:** mantener 150 ms. La explosión pasa casi desapercibida.
- **No:** 500 ms. Con roturas seguidas satura la pantalla.
- **Sí:** tiempo de los efectos acumulado con `dt`. Así se congelan en pausa y respetan el delta time máximo del bucle.
- **Sí:** los efectos siguen avanzando en `won` y `gameover`. Si no, la explosión del último bloque quedaría congelada sobre la pantalla final.
- **Sí:** partículas dibujadas con `fillRect` y un mapa `PARTICLE_COLORS`. No requieren assets nuevos.
- **No:** destello, temblor de pantalla y puntos flotantes. Se dejaron fuera para contener el alcance.
- **Sí:** solo `break-sound.mp3`. Es el sonido de la destrucción; el rebote va en otra spec de audio.
- **Sí:** se revierte la decisión de la SPEC 01 de no tener sonido, solo para la rotura de bloques. El criterio de la SPEC 01 que prohíbe el audio queda superado por esta spec.
- **Sí:** `HTMLAudioElement` con `cloneNode()` por rotura. Permite solapar sonidos y funciona desde `file://`.
- **No:** Web Audio API con `fetch` y `decodeAudioData`. Falla desde `file://` y es más código para un solo efecto.
- **No:** un único `<audio>` rebobinado. Corta el sonido anterior en roturas seguidas.
- **Sí:** tecla `M` sin persistencia. Da control al jugador sin introducir `localStorage`.
- **Sí:** el primer `Espacio` del jugador es el gesto que habilita el audio. Antes de lanzar la bola no se rompe ningún bloque, así que la política de autoplay no bloquea el sonido.

## Risks

| Risk | Mitigation |
| --- | --- |
| `play()` rechaza la promesa por la política de autoplay o porque el archivo falta | Capturar el rechazo y seguir sin sonido; el juego no depende del audio |
| Muchos clones de audio simultáneos en una racha de roturas | Cada clon se libera al terminar; como la bola rompe un bloque por colisión, el número de sonidos simultáneos queda acotado |
| Ráfagas de partículas degradan el rendimiento | 8 partículas por bloque y vida de 500 ms acotan el total a unas decenas en pantalla |

## What is **not** in this spec

- Sonido de rebote y música de fondo.
- Persistencia de la preferencia de sonido.
- Control de volumen y menú de opciones.
- Destello del bloque, temblor de pantalla y puntos flotantes.
- Bloques de varios golpes.

Cada uno de estos puntos, si se aborda, va en su propia spec.
