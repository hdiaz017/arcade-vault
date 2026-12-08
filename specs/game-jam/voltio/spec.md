# SPEC GAME JAM — Juego Voltio jugable con leaderboard

> **Status:** approved
> **Depends on:** SPEC 05, SPEC 06, SPEC 07
> **Date:** 2026-12-07
> **Tema:** Laberinto-circuito: recoge cargas y frena a los cazadores con fusibles (muros temporales).
> **Objective:** Hacer jugable VOLTIO en `/juegos/voltio/jugar`, un juego original sobre el tema "Laberinto-circuito: recoge cargas y frena a los cazadores con fusibles (muros temporales)", y registrar sus puntuaciones en el leaderboard.

---

## Por qué existe este spec

VOLTIO es un diseño propio. Sale de la sugerencia `voltio` de `references/suggested-games.md` (ARCADE, `green`, esfuerzo M). El jugador es un impulso que recorre las pistas de una placa de circuito, recoge cargas y levanta fusibles para cortar el paso a los cazadores.

La interpretación pone el peso en dos decisiones del jugador. La ruta: encadenar cargas antes de 3 segundos multiplica los puntos. El fusible: un muro temporal que aturde a quien intenta cruzarlo, pero que también bloquea al propio jugador y que vale puntos si se guarda.

La base común de juegos ya existe desde el SPEC 07, así que este spec solo añade el juego. No usa ratón ni assets. El catálogo visible se arma con `lib/catalog.ts` a partir de la tabla `games`. Un juego sin fila en esa tabla no aparece y su ruta responde 404. Por eso la migración va antes de las pruebas jugando.

---

## Scope

**In:**

- Ficha nueva `voltio` / `VOLTIO` (categoría `ARCADE`, color `green`) al final de `GAMES`.
- Portada CSS `.cover-voltio`.
- Laberinto en rejilla de 19 columnas × 13 filas, sin callejones sin salida.
- 3 placas distintas que se repiten en bucle, con 20 cargas cada una.
- Movimiento continuo en rejilla con giro anticipado y media vuelta inmediata.
- Cargas que puntúan según el nivel y una cadena con multiplicador hasta ×5.
- Fusibles: muros temporales de 4000 ms, con reserva de 3 y recarga de 1 cada 10 000 ms.
- Cazadores que se aturden al topar con un fusible.
- 3 tipos de cazador (rastreador, centinela y errante), de 2 a 4 a la vez según el nivel.
- Bono por placa completada y por fusibles en reserva.
- Niveles sin límite, con cazadores más rápidos hasta el nivel 10.
- 3 vidas.
- Fin de partida al perder la tercera vida.
- Resolución lógica 800×600, estética de placa de circuito dibujada por completo en el canvas.
- Panel inferior en el canvas con la recarga de fusibles y la cadena.
- Mensajes `PREPARADO` y `PLACA CARGADA` dentro del canvas.
- HUD de React (`Jugador`, `Puntuación`, `Fusibles`, `Vidas`, `Nivel`) alimentado por el motor.
- Modal "FIN DEL JUEGO" al terminar la partida o al pulsar "FIN".
- Pausa con el botón, con la tecla `P` y automática al ocultar la pestaña o perder el foco.
- Aviso "ESTE JUEGO NECESITA TECLADO" en dispositivos táctiles.
- En el Detalle, la etiqueta de controles dice `TECLADO`.
- Fila `voltio` / `VOLTIO` en la tabla `games` mediante una migración versionada.
- Guardado de la puntuación en Supabase y ranking real en el Detalle y el Salón.

**Out of scope (para futuros specs):**

- Autenticación y protección contra trampas.
- Cambios en el esquema de la base de datos.
- Estadísticas reales de `best` y `plays`.
- Cambios en los demás juegos.
- Cambios en `GamePlayer`, `GameCanvas`, `Hud`, `GameCard` y el modal.
- Tests automatizados.
- Controles táctiles, gamepad y ratón.
- Sonido y música.
- Power-ups, objetos que permitan eliminar cazadores y vidas extra.
- Puntos por aturdir o encerrar cazadores.
- Bono por tiempo.
- Pasillos que conectan un borde del tablero con el opuesto.
- Placas generadas al azar, editor de placas y selector de nivel.
- Botón `.btn.green` para las tarjetas.

---

## Data model

### Catálogo

```ts
// lib/games.ts, al final de GAMES
{
  id: "voltio",
  title: "VOLTIO",
  short: "Recoge las cargas y corta el paso a los cazadores con fusibles.",
  long: "Eres un impulso suelto en una placa de circuito. Recoge las 20 cargas encadenándolas para multiplicar los puntos y esquiva a los cazadores. Cuando te acorralen, planta un fusible: un muro temporal que los aturde, pero que también te cierra el paso. Los fusibles que guardes valen puntos al completar la placa.",
  cat: "ARCADE",
  cover: "cover-voltio",
  color: "green",
  best: 18400,
  plays: "0.9K",
}
```

La portada `.cover-voltio` es CSS puro con un SVG en `data:` de `viewBox` 400×300, como `.cover-arkanoid`. Muestra:

- Fondo `#04120d`.
- Pistas `#1f6f4a` en ángulo recto y chips `#0b2e20` con borde `#00ff88`.
- El impulso `#00f5ff` en el centro.
- Un fusible `#ffb000` detrás del impulso.
- Un cazador hexagonal `#ff006e` detenido contra el fusible.
- 4 cargas `#f5ff00`.

Todo lo importante queda entre `x = 70` y `x = 330` y entre `y = 40` y `y = 260`, porque las portadas recortan a 4:3, 16:10 y 1:1.

### Motor

Usa el contrato de `lib/engine/types.ts` sin cambios.

```ts
// lib/voltio/engine.ts
export const createVoltioGame: CreateGame;

// lib/voltio/board.ts
export type Cell = { col: number; row: number };
export type Direction = 'up' | 'left' | 'down' | 'right';

// lib/voltio/entities.ts
export type Mover = {
   from: Cell;
   to: Cell;
   progress: number;
   dir: Direction | null;
};
export type HunterKind = 'tracker' | 'sentry' | 'drifter';
export type Fuse = { cell: Cell; remaining: number }; // ms
```

Snapshot inicial: `{ score: 0, level: 1, lives: 3, extra: { label: "Fusibles", value: "3" } }`.

Entrada en `lib/engine/meta.ts`:

| Campo           | `voltio`                                                          |
| --------------- | ----------------------------------------------------------------- |
| `controls`      | `TECLADO`                                                         |
| `initial`       | puntos 0, nivel 1, vidas `START_LIVES`, `FUSES_LABEL` `MAX_FUSES` |
| `pauseHint`     | `PULSA REANUDAR O LA TECLA P`                                     |
| `needsKeyboard` | `true`                                                            |
| `touchNotice`   | `ESTE JUEGO NECESITA TECLADO`                                     |

`meta.ts` importa `START_LIVES`, `FUSES_LABEL` y `MAX_FUSES` de `lib/voltio/constants.ts`.

El estado de una partida guarda:

- Fase: `ready`, `playing`, `dying`, `cleared` o `gameover`.
- Tiempo restante de la fase.
- Nivel, puntos y vidas.
- Cargas pendientes.
- Jugador: su `Mover` y la dirección pedida.
- Cazadores: `Mover`, tipo, retardo de salida, tiempo de aturdimiento y fusibles que ya lo frenaron.
- Fusibles activos, reserva y tiempo acumulado de recarga.
- Cadena y tiempo restante de la cadena.

### Controles

| Tecla (`event.code`) | Acción                     | Se repite al mantener |
| -------------------- | -------------------------- | --------------------- |
| `ArrowUp`, `KeyW`    | Pide ir hacia arriba       | No hace falta         |
| `ArrowLeft`, `KeyA`  | Pide ir hacia la izquierda | No hace falta         |
| `ArrowDown`, `KeyS`  | Pide ir hacia abajo        | No hace falta         |
| `ArrowRight`, `KeyD` | Pide ir hacia la derecha   | No hace falta         |
| `Space`              | Planta un fusible          | No                    |
| `KeyP`               | Pausa (reproductor)        | No                    |

- El teclado sale de `createKeyboard`, con su `onKeyDown`.
- Las pulsaciones se guardan en una cola y `update` las consume en orden de llegada.
- La última dirección pulsada es la dirección pedida. Se conserva hasta que se pulsa otra.
- La cola se vacía al pausar, reiniciar, terminar y perder el foco la ventana.

### Reglas de movimiento y fusibles

**Movimiento del impulso**

- El impulso avanza solo, sin mantener la tecla.
- Al llegar al centro de una celda toma la dirección pedida si la celda vecina está libre.
- Si no está libre, sigue en la dirección actual. Si tampoco puede, se detiene en el centro.
- La dirección opuesta a la actual se aplica al instante, también entre dos celdas.
- La distancia sobrante al llegar a un centro se usa en el mismo frame.
- Una celda libre es una celda que no es pared y no tiene fusible.
- Un movimiento ya iniciado hacia una celda nunca se corta para el impulso.

**Fusibles**

- `Space` planta el fusible en la celda cuyo centro está más cerca del impulso.
- No se planta sin reserva, sobre otro fusible ni fuera de la fase `playing`.
- Plantar resta 1 de la reserva.
- El impulso puede salir de la celda del fusible, pero no volver a entrar mientras dure.
- El fusible dura 4000 ms y parpadea durante sus últimos 1000 ms.
- Con menos de 3 en reserva, la recarga suma 1 cada 10 000 ms de fase `playing`.
- Con la reserva llena, el tiempo de recarga acumulado vuelve a 0.

**Cazadores contra fusibles**

- Si se planta un fusible en la celda a la que va un cazador, el cazador da media vuelta y regresa a su celda de origen.
- En cada centro de celda, el cazador calcula su paso preferido mirando solo las paredes.
- Si el paso preferido es un fusible que todavía no lo ha frenado, queda aturdido 1000 ms.
- Cada fusible aturde a cada cazador una sola vez.
- Tras el aturdimiento recalcula con los fusibles como paredes y puede dar media vuelta.
- Si ninguna celda vecina está libre, espera en el centro.
- Un cazador aturdido sigue quitando una vida al tocarlo.

### Cazadores

| Tipo       | Nombre interno | Objetivo                                                                                                                      |
| ---------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Rastreador | `tracker`      | La celda del impulso. En cada cruce de 3 o más salidas elige al azar con probabilidad 0,15                                    |
| Centinela  | `sentry`       | La carga pendiente más cercana al impulso. Si está a 4 pasos o menos del impulso, o ya está en esa carga, va a por el impulso |
| Errante    | `drifter`      | A 6 pasos o menos va a por el impulso. Más lejos elige al azar                                                                |

- La distancia es la del camino más corto por celdas, calculada con búsqueda en anchura.
- En un empate se prefiere, en este orden: arriba, izquierda, abajo y derecha.
- Un cazador no da media vuelta salvo tras un aturdimiento, por un fusible en su destino o porque no tiene otra salida.
- Si los fusibles dejan el objetivo inalcanzable, elige al azar entre las celdas vecinas libres.

| Orden | Tipo       | Salida (columna, fila) | Aparece desde | Retardo de salida |
| ----- | ---------- | ---------------------- | ------------- | ----------------- |
| 1     | Rastreador | (1, 1)                 | Nivel 1       | 0 ms              |
| 2     | Centinela  | (17, 1)                | Nivel 1       | 2000 ms           |
| 3     | Errante    | (9, 1)                 | Nivel 3       | 4000 ms           |
| 4     | Rastreador | (9, 3)                 | Nivel 6       | 6000 ms           |

El retardo cuenta en fase `playing` desde el inicio de la placa y tras cada vida perdida.

### Valores de jugabilidad

Todos son diseño propio.

| Valor                   | Detalle                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------- |
| Lienzo                  | 800×600                                                                                           |
| Rejilla                 | 19 × 13 celdas de 40 px, origen (20, 16)                                                          |
| Centro de una celda     | `x = 40 + 40 × columna`, `y = 36 + 40 × fila`                                                     |
| Salida del impulso      | Celda (9, 11), detenido                                                                           |
| Velocidad del impulso   | 160 px/s                                                                                          |
| Velocidad de un cazador | `min(150, 96 + (nivel - 1) × 6)` px/s                                                             |
| Radio de impacto        | Se pierde una vida con los centros a menos de 24 px                                               |
| Recogida de una carga   | Con los centros a 12 px o menos                                                                   |
| Cargas por placa        | 20                                                                                                |
| Puntos por carga        | `10 × nivel × multiplicador`                                                                      |
| Cadena                  | La primera carga vale ×1. Otra antes de 3000 ms sube la cadena en 1                               |
| Multiplicador           | `min(cadena, 5)`                                                                                  |
| Fin de la cadena        | 3000 ms sin recoger, perder una vida o cambiar de placa                                           |
| Bono de placa           | `500 × nivel`                                                                                     |
| Bono de fusibles        | `100 × nivel × fusibles en reserva`                                                               |
| Reserva de fusibles     | Máximo 3; vuelve a 3, con recarga a 0, en cada placa nueva                                        |
| Duración del fusible    | 4000 ms                                                                                           |
| Recarga                 | 1 fusible cada 10 000 ms                                                                          |
| Aturdimiento            | 1000 ms                                                                                           |
| Vidas                   | 3, sin vidas extra                                                                                |
| Fase `ready`            | 1500 ms, al empezar, en cada placa y tras perder una vida                                         |
| Fase `dying`            | 1000 ms                                                                                           |
| Fase `cleared`          | 1500 ms                                                                                           |
| Pérdida de vida         | Resta 1 al instante, retira los fusibles y conserva las cargas recogidas, la reserva y la recarga |
| Tras perder una vida    | Impulso y cazadores vuelven a sus salidas; la dirección pedida se borra                           |
| Placa completada        | Al recoger la carga 20; suma los dos bonos y pasa a `cleared`                                     |
| Nivel siguiente         | Tras `cleared`: nivel + 1, placa nueva, sin fusibles activos y posiciones iniciales               |
| Derrota                 | Al terminar la fase `dying` con 0 vidas                                                           |
| Delta máximo            | 50 ms por frame                                                                                   |
| Orden de cada frame     | Entrada, temporizadores, impulso, cargas, cazadores e impacto                                     |

- Si la carga 20 se recoge, la placa se completa en ese frame y no se evalúa el impacto.
- En `ready` el juego está quieto. Solo se guarda la dirección pedida.
- En `dying` y `cleared` no se mueve nada.

### Niveles

La placa del nivel `n` es la `((n - 1) mod 3) + 1`. En los mapas, `#` es pared, `.` es pista y `o` es pista con una carga. Cada mapa tiene 19 columnas, 13 filas, simetría izquierda-derecha, 126 celdas de pista, 20 cargas y ningún callejón sin salida.

Placa 1:

```text
###################
#...o.........o...#
#.##.###.#.###.##.#
#o....o.....o....o#
#.##.#.#####.#.##.#
#..o.#.o.#.o.#.o..#
#.##.###.#.###.##.#
#o......o.o......o#
#.##.#.#####.#.##.#
#....#o..#..o#....#
#.##.###.#.###.##.#
#o..o.........o..o#
###################
```

Placa 2:

```text
###################
#..o...........o..#
#.#.####.#.####.#.#
#o#.....o.o.....#o#
#.#.##.##.##.##.#.#
#....o.#o.o#.o....#
#.####.#.#.#.####.#
#o...o.#...#.o...o#
#.#.##.##.##.##.#.#
#.#...o.....o...#.#
#.#.####.#.####.#.#
#o.o...........o.o#
###################
```

Placa 3:

```text
###################
#....o.......o....#
#.###.##.#.##.###.#
#o#....o...o....#o#
#.#.#.###.###.#.#.#
#..o#...o.o...#o..#
###.#.##.#.##.#.###
#o..#.o.....o.#..o#
#.#.#.###.###.#.#.#
#.#o...........o#.#
#.###.##.#.##.###.#
#o...o.......o...o#
###################
```

### Dibujo

El orden es: fondo, pistas, paredes, cargas, fusibles, cazadores, impulso, panel y mensaje.

| Elemento                | Posición y estilo sobre el lienzo de 800×600                                                                                                 |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Fondo                   | `#04120d`                                                                                                                                    |
| Pistas                  | Líneas `#1f6f4a` de 2 px entre centros de celdas libres vecinas, con un punto de radio 3 en cada centro                                      |
| Paredes                 | Cuadrado de 40×40 `#0b2e20`; borde `#00ff88` de 1,5 px solo en los lados que dan a una pista                                                 |
| Carga                   | Círculo `#f5ff00` de radio 6, con `shadowBlur` 10                                                                                            |
| Fusible                 | Cuadrado de 32×32 centrado, relleno `#3a2a00`, borde `#ffb000` de 3 px y un zigzag `#ffb000` de 2 px                                         |
| Fusible por agotarse    | En sus últimos 1000 ms alterna visible y oculto cada 125 ms                                                                                  |
| Impulso                 | Círculo `#00f5ff` de radio 14, con `shadowBlur` 14 y un rayo `#04120d` en el centro                                                          |
| Rastreador              | Hexágono `#ff006e` de radio 14                                                                                                               |
| Centinela               | Cuadrado `#ff8a00` de 24×24                                                                                                                  |
| Errante                 | Triángulo equilátero `#c77dff` de radio 15, con la punta arriba                                                                              |
| Núcleo del cazador      | Círculo `#04120d` de radio 4                                                                                                                 |
| Cazador aturdido        | Contorno `#ffffff` de 2 px que alterna cada 100 ms                                                                                           |
| Impulso en `dying`      | Alterna visible y oculto cada 100 ms                                                                                                         |
| Etiqueta `RECARGA`      | Línea base en (20, 572), `bold 14px monospace`, `#8fbfa8`                                                                                    |
| Barra de recarga        | 160×10 en (100, 562), borde `#1f6f4a`, relleno `#ffb000` según el tiempo acumulado; llena con 3 en reserva                                   |
| Etiqueta `CADENA`       | Línea base en (560, 572), mismo estilo que `RECARGA`                                                                                         |
| Multiplicador           | `×1` a `×5` con línea base en (630, 572), `bold 14px monospace`, `#f5ff00`; sin cadena, `—`                                                  |
| Barra de cadena         | 100×10 en (680, 562), borde `#1f6f4a`, relleno `#f5ff00` según el tiempo restante                                                            |
| Mensaje `PREPARADO`     | Fase `ready`: centrado en (400, 276), `bold 32px monospace`, `#00ff88`, sobre una banda `rgba(4,18,13,0.85)` de 800×60 centrada en `y = 276` |
| Mensaje `PLACA CARGADA` | Fase `cleared`: mismo estilo y posición que `PREPARADO`                                                                                      |
| Derrota o "FIN"         | Último frame, sin mensaje                                                                                                                    |

### Base de datos

```sql
insert into public.games (id, title) values ('voltio', 'VOLTIO');
```

Usa las tablas `games` y `scores` del SPEC 06 sin cambios.

La puntuación es la suma de tres conceptos: cargas (`10 × nivel × multiplicador`), bono de placa (`500 × nivel`) y bono de fusibles (`100 × nivel × reserva`).

- El máximo de la placa de nivel `n` es `1700 × n`: 900 `× n` en cargas, 500 `× n` de placa y 300 `× n` de fusibles.
- El máximo acumulado hasta el nivel `L` es `850 × L × (L + 1)`. En el nivel 12 son 132 600 puntos.
- El tope de 10 000 000 exige superar el nivel 107. El motor limita la puntuación a 10 000 000.
- Una partida de 0 puntos no se puede guardar.

### Archivos

| Archivo                                                  | Contenido                                                                  |
| -------------------------------------------------------- | -------------------------------------------------------------------------- |
| `lib/games.ts`                                           | Cambia: ficha `voltio`                                                     |
| `app/globals.css`                                        | Cambia: portada `.cover-voltio`                                            |
| `lib/voltio/constants.ts`                                | Nuevo: medidas, velocidades, tiempos, puntos, colores y textos             |
| `lib/voltio/levels.ts`                                   | Nuevo: las 3 placas como cadenas de texto                                  |
| `lib/voltio/board.ts`                                    | Nuevo: tipos de celda, lectura de una placa, vecinos y búsqueda en anchura |
| `lib/voltio/entities.ts`                                 | Nuevo: movimiento del impulso, cazadores y fusibles                        |
| `lib/voltio/draw.ts`                                     | Nuevo: escena, panel y mensajes                                            |
| `lib/voltio/engine.ts`                                   | Nuevo: estado, reglas, entrada, bucle y `createVoltioGame`                 |
| `lib/engine/meta.ts`                                     | Cambia: alta de `voltio`                                                   |
| `lib/engine/registry.ts`                                 | Cambia: alta de `createVoltioGame`                                         |
| `supabase/migrations/<version>_register_game_voltio.sql` | Nuevo: fila `voltio`                                                       |

Convenciones:

- El motor no importa React ni Next y no tiene estado mutable a nivel de módulo.
- Las funciones reciben el contexto 2D y el estado por parámetro.
- Todos los temporizadores avanzan en `update` por delta, sin `setTimeout` ni `setInterval`.
- `onChange` se llama al crear y al reiniciar, y después solo cuando cambian puntos, vidas, nivel o fusibles.
- `onGameOver` se llama una sola vez por partida.
- La derrota y `end()` desembocan en el mismo flujo de fin de partida.
- Terminada la partida, el teclado se ignora y el bucle se detiene con el último frame dibujado.
- Al reanudar no se acumula el tiempo en pausa.
- `preventDefault()` en flechas y `Space` solo con la partida en curso y sin pausa.
- `destroy()` cancela el frame y quita todos los listeners.
- El canvas no dibuja puntuación, vidas, nivel ni "GAME OVER".

---

## Implementation plan

Antes del paso 1: leer en `node_modules/next/dist/docs/01-app` las guías `01-getting-started/05-server-and-client-components.md` y `02-guides/preserving-ui-state.md`, tal como exige `AGENTS.md`. Aplicar `/frontend-design` según `CLAUDE.md`, respetando el estilo actual de la plataforma. Este archivo se llama `spec.md`, así que la rama de trabajo es `spec-game-jam-voltio`.

1. **Catálogo.** Añadir la ficha `voltio` y `.cover-voltio`. Verificación: `pnpm exec tsc --noEmit` pasa y la Biblioteca sigue mostrando solo los juegos registrados.
2. **Constantes.** Crear `lib/voltio/constants.ts`. Verificación: `tsc` pasa.
3. **Placas.** Crear `lib/voltio/levels.ts` con los 3 mapas. Verificación: `tsc` y `pnpm run lint` pasan.
4. **Tablero.** Crear `lib/voltio/board.ts` con los tipos, la lectura de una placa, los vecinos y la búsqueda en anchura. Verificación: `tsc` y `lint` pasan.
5. **Impulso.** Crear `lib/voltio/entities.ts` con el movimiento en rejilla, el giro anticipado y la media vuelta. Verificación: `tsc` y `lint` pasan.
6. **Fusibles.** Añadir a `entities.ts` el plantado, la duración, la reserva y la recarga. Verificación: `tsc` y `lint` pasan.
7. **Cazadores.** Añadir a `entities.ts` los 3 objetivos, la elección de paso, el aturdimiento y la media vuelta. Verificación: `tsc` y `lint` pasan.
8. **Dibujo.** Crear `lib/voltio/draw.ts` con la escena, el panel y los dos mensajes. Verificación: `tsc` y `lint` pasan.
9. **Reglas.** Crear `lib/voltio/engine.ts` con el estado inicial, las fases, el orden del frame, las cargas, la cadena, los bonos, las vidas y los niveles. Verificación: `tsc` y `lint` pasan.
10.   **Bucle, entrada y API.** Completar `engine.ts` con la cola de teclado, el bucle, los avisos y `createVoltioGame`. Verificación: `tsc` y `lint` pasan.
11.   **Registro del motor.** Dar de alta `voltio` en `meta.ts` y `registry.ts`. Verificación: `tsc`, `lint` y `pnpm run build` pasan.
12.   **Migración.** Escribir el SQL en `supabase/migrations/` con el comentario `-- SPEC GAME JAM: registro de VOLTIO en el leaderboard.`, pedir confirmación, aplicarlo con `apply_migration` con nombre `register_game_voltio` y nombrar el archivo con la versión de `list_migrations`. Revisar `get_advisors`. Verificación: existe la fila `voltio` en `games`, y tras cerca de un minuto se juega en `/juegos/voltio/jugar` y el HUD refleja la partida.
13.   **Pausa, fin y ciclo de vida.** Comprobar y corregir pausa, "FIN", derrota, reinicio, aviso táctil y salida de la ruta. Verificación: salir y volver empieza una partida limpia; `pnpm run build` pasa.
14.   **Leaderboard y limpieza.** Guardar una puntuación de prueba desde el modal, listar las filas de prueba con su `id`, pedir confirmación y borrar solo esos `id`. Verificación: la puntuación aparece en el Detalle y en el Salón antes de borrarla.

---

## Acceptance criteria

**Catálogo**

- [ ] `pnpm run build`, `pnpm run lint` y `pnpm exec tsc --noEmit` terminan sin errores.
- [ ] La Biblioteca muestra 4 tarjetas y `VOLTIO` aparece al filtrar por "ARCADE".
- [ ] El Home muestra los 4 juegos en el orden ASTEROIDS, TETRIS, ARKANOID, VOLTIO y cuenta 4 juegos.
- [ ] La portada `.cover-voltio` muestra el impulso, el fusible y el cazador sin recortes en la Biblioteca, el Home y el Detalle.
- [ ] `/juegos/voltio` muestra la ficha con la etiqueta `TECLADO`.

**Jugabilidad**

- [ ] `/juegos/voltio/jugar` muestra la placa 1 con 20 cargas, el impulso en la celda (9, 11), 2 cazadores arriba y `PREPARADO` durante 1500 ms.
- [ ] Flechas y `WASD` mueven el impulso, que sigue avanzando al soltar la tecla.
- [ ] El impulso no atraviesa paredes y se detiene en el centro de la celda cuando no puede seguir.
- [ ] Una dirección pulsada antes de un cruce se aplica al llegar a él.
- [ ] La dirección opuesta se aplica al instante entre dos celdas.
- [ ] `Space` planta un fusible, resta 1 en el HUD y mantener `Space` no planta más.
- [ ] El impulso sale de la celda de su fusible y no puede volver a entrar mientras dure.
- [ ] El fusible desaparece a los 4000 ms y parpadea desde los 3000 ms.
- [ ] Con 0 en reserva o sobre otro fusible, `Space` no hace nada.
- [ ] Con menos de 3 fusibles, la reserva sube 1 cada 10 000 ms y la barra `RECARGA` lo refleja.
- [ ] Un cazador que iba hacia la celda donde se planta un fusible da media vuelta.
- [ ] Un cazador cuyo paso preferido es un fusible queda quieto 1000 ms y después busca otro camino.
- [ ] El mismo fusible no aturde dos veces al mismo cazador.
- [ ] El segundo cazador empieza a moverse 2000 ms después que el primero.
- [ ] Los niveles 1 y 2 tienen 2 cazadores, los niveles 3 a 5 tienen 3 y desde el 6 hay 4.
- [ ] Los cazadores van a 96 px/s en el nivel 1, a 102 en el nivel 2 y a 150 desde el nivel 10.
- [ ] En el nivel 1, una carga suelta suma 10 puntos.
- [ ] Cargas encadenadas con menos de 3000 ms entre ellas suman 10, 20, 30, 40, 50 y 50 en el nivel 1.
- [ ] Pasados 3000 ms sin recoger, la siguiente carga vuelve a valer ×1.
- [ ] En el nivel 2, los puntos por carga son el doble que en el nivel 1.
- [ ] Completar el nivel 1 con 3 fusibles en reserva suma 500 puntos de placa y 300 de fusibles.
- [ ] Al completar una placa se ve `PLACA CARGADA` y empieza el nivel siguiente con 3 fusibles y 20 cargas.
- [ ] Los niveles 1, 2 y 3 usan las placas 1, 2 y 3, y el nivel 4 vuelve a la placa 1.
- [ ] Tocar un cazador, aturdido o no, resta una vida.
- [ ] Tras perder una vida, las cargas recogidas no vuelven, los fusibles activos desaparecen y todos regresan a sus salidas.

**Reproductor**

- [ ] El HUD muestra jugador, puntuación, fusibles, vidas y nivel iguales a los de la partida.
- [ ] El canvas no dibuja puntuación, vidas, nivel ni "GAME OVER".
- [ ] El botón "PAUSA" y la tecla `P` congelan el juego y muestran "EN PAUSA"; ambos lo reanudan.
- [ ] En pausa no avanzan fusibles, recarga, cadena ni retardos de salida.
- [ ] Las teclas pulsadas durante la pausa no actúan al reanudar.
- [ ] Cambiar de pestaña o de ventana deja el juego en pausa.
- [ ] Al reanudar, nada salta de posición.
- [ ] Perder la tercera vida abre "FIN DEL JUEGO" con la puntuación actual y las vidas como `—`.
- [ ] "FIN" abre el mismo modal con la puntuación actual y detiene la partida.
- [ ] En el modal se pueden escribir iniciales, incluidos espacios, `P`, `W`, `A`, `S` y `D`, sin controlar el juego ni pausar.
- [ ] "JUGAR DE NUEVO" reinicia con puntuación 0, 3 vidas, 3 fusibles, nivel 1 y la placa 1 completa.
- [ ] Las flechas y `Space` no desplazan la página durante la partida.
- [ ] Tras pulsar un botón del HUD, `Space` planta un fusible y no vuelve a activar ese botón.
- [ ] El canvas se ve sin deformarse con anchos de ventana de 1280 px y 700 px.
- [ ] En un dispositivo táctil emulado se muestra "ESTE JUEGO NECESITA TECLADO" y no corre la partida.
- [ ] Tras salir de la ruta no quedan listeners ni bucles, y volver empieza una partida limpia.

**Base de datos**

- [ ] `list_migrations` muestra la migración y su SQL coincide con el archivo de `supabase/migrations/`.
- [ ] `games` contiene la fila `voltio` / `VOLTIO` y conserva `asteroids`, `tetris` y `arkanoid`.
- [ ] `games` y `scores` siguen con RLS activado y `get_advisors` no reporta errores de seguridad sobre ellas.
- [ ] La migración no cambia el esquema ni los permisos.

**Leaderboard**

- [ ] Guardar crea exactamente una fila con el nombre, la puntuación final y `game_id = 'voltio'`.
- [ ] El botón está deshabilitado con el nombre vacío y con 0 puntos.
- [ ] Mientras guarda se ve `GUARDANDO…`, y pulsar repetidamente no crea más filas.
- [ ] Sin conexión aparece el error y, al recuperarla, el mismo botón guarda.
- [ ] "JUGAR DE NUEVO" durante un guardado deja la partida siguiente sin estado de guardado ni error.
- [ ] `/juegos/voltio` muestra como máximo 10 puntuaciones, de mayor a menor, sin recargar el navegador tras guardar.
- [ ] `/salon` muestra la pestaña `VOLTIO` después de `ARKANOID`, con sus puntuaciones, podio y "TU MEJOR MARCA".
- [ ] Las filas de prueba se borran y las puntuaciones anteriores siguen intactas.

**Integración**

- [ ] ASTEROIDS, TETRIS y ARKANOID se juegan y guardan como antes.
- [ ] Navegar de VOLTIO a otro juego no arrastra puntuación, pausa ni modal.
- [ ] La consola no muestra errores ni warnings de hydration.
- [ ] `package.json` no suma dependencias.
- [ ] `references/` no tiene cambios hechos por este spec.

---

## Decisions

- **Sí:** interpretar el tema como un impulso en una placa que recoge cargas y planta fusibles. Mantiene el concepto pedido sin cambiarlo.
- **Sí:** `id` `voltio`, título `VOLTIO`, categoría `ARCADE` y color `green`. Son los de la sugerencia registrada y `green` no lo usa ningún juego.
- **No:** categoría `VERSUS`. Los cazadores son obstáculos, no un rival en un duelo.
- **Sí:** aceptar que el botón "JUGAR" de la tarjeta use el estilo por defecto. `GameCard` solo tiene variantes `magenta` y `yellow`.
- **No:** añadir `.btn.green`. Cambiaría un componente común.
- **No:** color `cyan` para evitarlo. El verde identifica la placa de circuito.
- **Sí:** diseño propio dentro del género de recoger en un laberinto. Placas, cazadores, formas y reglas son nuevos.
- **No:** llenar todas las pistas de puntos, objetos para comerse a los perseguidores, fantasmas ni túneles laterales. Acercarían el juego a un título concreto.
- **Sí:** 20 cargas sueltas por placa. Hacen que la ruta sea una decisión y dan placas de cerca de 1 minuto.
- **Sí:** cadena de 3000 ms hasta ×5. Premia la ruta y el riesgo, y deshace empates en el ranking.
- **Sí:** el fusible bloquea también al jugador. Sin ese coste no habría decisión.
- **No:** fusibles que solo bloquean cazadores.
- **Sí:** aturdimiento de 1000 ms. Hace visible que el fusible "frena" y no solo desvía.
- **Sí:** reserva de 3 con recarga por tiempo. El fusible se usa a menudo sin poder encadenar muros sin fin.
- **No:** número fijo de fusibles por placa. La mecánica central aparecería muy poco.
- **No:** puntos por aturdir cazadores. Con la recarga permitirían sumar sin recoger cargas.
- **Sí:** bono por fusibles en reserva, como en la sugerencia.
- **No:** perder los fusibles gastados al morir ni rellenar la reserva. Morir no debe dar ventaja.
- **Sí:** 3 placas dibujadas a mano en bucle, sin límite de niveles. La partida termina por dificultad.
- **No:** placas al azar. Un mapa fijo permite aprender rutas y comparar puntuaciones.
- **No:** pantalla de victoria.
- **Sí:** 3 tipos de cazador distintos por objetivo y forma. Evita que se muevan en fila y se distinguen sin depender del color.
- **Sí:** velocidad máxima de 150 px/s, algo menor que la del jugador (160 px/s).
- **Sí:** movimiento continuo con giro anticipado. Es más preciso en pasillos que mantener la tecla.
- **Sí:** flechas y `WASD`, `Space` para el fusible y `P` para la pausa.
- **Sí:** aviso en táctil, sin controles en pantalla.
- **Sí:** fusibles como dato `extra` del HUD. La recarga y la cadena van dentro del canvas porque el HUD no las contempla.
- **No:** mostrar las cargas restantes en el HUD. Se ven en la placa.
- **Sí:** lienzo de 800×600 y todo dibujado en el canvas, sin assets.
- **No:** sonido. El tema no lo pide.
- **Sí:** migración antes de las pruebas jugando. Sin la fila, la ruta responde 404.
- **Sí:** reutilizar las tablas del SPEC 06 y añadir solo la fila del juego.
- Este spec reemplaza los criterios de specs anteriores que dan por hecho 3 juegos en la Biblioteca, el Home y el Salón.

---

## Risks

| Riesgo                                                                      | Mitigación                                                                                   |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| La migración se aplica directamente al proyecto remoto                      | Revisar el SQL, pedir confirmación y consultar `get_advisors`.                               |
| Cualquiera puede insertar puntajes falsos con la clave publishable          | Aceptado desde el SPEC 06.                                                                   |
| "Mejor global" de muestra no coincide con el ranking real                   | Aceptado hasta un spec posterior.                                                            |
| Las decisiones del spec las tomó el agente `game-jam` sin preguntar         | Revisar Decisions antes de pasar a `approved`.                                               |
| La pestaña `VOLTIO` del Salón aparece antes de probar el juego              | Aplicar la migración solo con `build` y `lint` en verde.                                     |
| El catálogo en caché sigue respondiendo 404 justo después de la migración   | Esperar cerca de un minuto, o reconstruir si se prueba con `pnpm start`.                     |
| Velocidades, tiempos y número de cazadores no están probados jugando        | Dejarlos en `constants.ts` y proponer ajustes como cambio del spec tras probarlo.            |
| Dos cazadores se superponen y parecen uno                                   | Salidas separadas, retardos distintos, objetivos distintos y azar del 15 % en el rastreador. |
| Un jugador encadena fusibles para quedar a salvo                            | La reserva máxima es 3, cada fusible dura 4000 ms y la recarga tarda 10 000 ms.              |
| Un jugador espera a recargar fusibles antes de la última carga para el bono | Aceptado: el bono máximo es `300 × nivel` y esperar expone a los cazadores.                  |
| El jugador se encierra entre sus propios fusibles                           | Aceptado: es el coste de la mecánica y duran 4000 ms.                                        |
| La pista y los textos tenues se pierden bajo las capas del CRT              | Subir el contraste de los colores del canvas, sin tocar el marco común.                      |
| `/spec-impl` deriva el nombre de la rama del archivo `spec.md`              | Pasar la ruta completa y usar la rama `spec-game-jam-voltio`.                                |

---

## What is **not** in this spec

- Autenticación y protección contra trampas.
- Cambios en el esquema de la base de datos.
- Estadísticas reales de `best` y `plays`.
- Cambios en los demás juegos y en los componentes comunes.
- Controles táctiles, gamepad y ratón.
- Sonido y música.
- Power-ups, vidas extra, puntos por aturdir y bono por tiempo.
- Placas nuevas o al azar, editor y selector de nivel.
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
