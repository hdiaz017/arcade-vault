# SPEC 07 — Juego Tetris jugable con leaderboard

> **Status:** approved
> **Depends on:** SPEC 05, SPEC 06
> **Date:** 2026-11-30
> **Objective:** Hacer jugable TETRIS en `/juegos/tetris/jugar`, portando `references/started-games/03-tetris/` sobre una base común de juegos, y registrar sus puntuaciones en el leaderboard.

---

## Por qué existe este spec

TETRIS es el segundo juego real de la plataforma. Sale de `references/started-games/03-tetris/`, un juego en JavaScript global con un tablero de 10×20, una pieza extra llamada tuerca y puntuación por líneas.

La integración actual está atada a ASTEROIDS: `AsteroidsPlayer`, `AsteroidsCanvas` y comprobaciones `id === "asteroids"` en las páginas. El SPEC 05 dejó anotado que un registro de motores se justificaría con el segundo juego. Este spec crea esa base común y migra ASTEROIDS a ella antes de añadir TETRIS.

El original trae problemas propios. Usa dos canvas, un panel y un overlay en HTML, un tema claro/oscuro guardado en `localStorage` y depende de la autorrepetición del teclado. No tiene vidas y muestra un dato, las líneas, que el HUD actual no contempla.

---

## Scope

**In:**

- Base común de juegos: contrato, teclado, datos y registro de motores, canvas y reproductor genéricos.
- ASTEROIDS migrado a la base común, sin cambios de comportamiento.
- Entrada nueva `tetris` / `TETRIS` (categoría `PUZZLE`, color `magenta`) al final de `GAMES`.
- Portada CSS `.cover-tetris`.
- Tablero de 10 columnas por 20 filas.
- Las 8 piezas del original (I, O, T, S, Z, J, L y la tuerca), con la misma probabilidad.
- Movimiento lateral, rotación horaria con desplazamiento contra paredes, bajada suave y caída instantánea.
- Pieza fantasma que marca dónde caerá la pieza actual.
- Fijado de piezas y limpieza de líneas.
- Puntuación, líneas, niveles y velocidad de caída con los valores del original.
- Fin de partida cuando una pieza nueva no cabe.
- Autorrepetición del sistema solo al mover y bajar.
- Lienzo de 800×600 con el tablero centrado y, a su derecha, la pieza siguiente y la lista de controles.
- Colores del tema oscuro original.
- HUD de React (`Jugador`, `Puntuación`, `Líneas`, `Nivel`, sin vidas) alimentado por el motor.
- Modal "FIN DEL JUEGO" al terminar la partida o al pulsar "FIN".
- Pausa con el botón, con la tecla `P` y automática al ocultar la pestaña o perder el foco.
- Aviso "ESTE JUEGO NECESITA TECLADO" en dispositivos táctiles.
- En el Detalle, la etiqueta de controles dice `TECLADO`.
- Fila `tetris` / `TETRIS` en la tabla `games` mediante una migración versionada.
- Guardado de la puntuación en Supabase y ranking real en el Detalle y el Salón.

**Out of scope (para futuros specs):**

- Autenticación y protección contra trampas.
- Cambios en el esquema de la base de datos.
- Estadísticas reales de `best` y `plays`.
- Cambios en la demo `caida` y en los demás juegos.
- Tests automatizados.
- Controles táctiles y gamepad.
- Botón de tema claro/oscuro y la clave `tetris-theme` de `localStorage`.
- Overlay, botón "Reiniciar", título y panel HTML del original.
- Sonido y música.
- Mecánicas que no están en `game.js`: reserva de pieza, bolsa aleatoria, retardo de fijado, rotación antihoraria, giros especiales, combos y animación al limpiar líneas.
- Autorrepetición propia con tiempos configurables.
- Selector de nivel inicial.
- Arkanoid.

---

## Data model

### Catálogo

```ts
// lib/games.ts, al final de GAMES
{
  id: "tetris",
  title: "TETRIS",
  short: "Encaja piezas, limpia líneas y esquiva la tuerca.",
  long: "Las piezas caen en un pozo de 10 por 20. Muévelas, gíralas y suéltalas para completar líneas: cuatro de golpe valen mucho más. Cada 10 líneas sube el nivel y la caída se acelera. Entre las piezas clásicas se cuela una tuerca con un hueco en el centro.",
  cat: "PUZZLE",
  cover: "cover-tetris",
  color: "magenta",
  best: 48200,
  plays: "1.8K",
}
```

La portada `.cover-tetris` es CSS puro y se distingue de `.cover-tetro`. Muestra un pozo `#1a1a25` sobre fondo `#0f0f17`, piezas apiladas con los colores del original, la tuerca gris y una pieza T cayendo con su fantasma.

### Motor

Contrato genérico de la base común:

```ts
// lib/engine/types.ts
export type GameSnapshot = {
   score: number;
   level: number;
   lives: number | null; // null: el juego no tiene vidas
   extra?: { label: string; value: string };
};

export type GameCallbacks = {
   onChange: (snapshot: GameSnapshot) => void;
   onGameOver: (finalScore: number) => void;
};

export type GameHandle = {
   setPaused: (paused: boolean) => void;
   end: () => void; // termina la partida (botón FIN)
   restart: () => void;
   destroy: () => void;
};

export type CreateGame = (
   canvas: HTMLCanvasElement,
   callbacks: GameCallbacks,
) => GameHandle;
```

Datos por juego, importables desde el servidor:

```ts
// lib/engine/meta.ts
export type PlayableMeta = {
   controls: string; // etiqueta del Detalle
   initial: GameSnapshot; // HUD antes de que el motor envíe datos
   pauseHint: string; // texto bajo "EN PAUSA"
   needsKeyboard: boolean; // en táctil: aviso y no se crea el motor
   touchNotice: string;
};
```

| Campo           | `asteroids`                   | `tetris`                                    |
| --------------- | ----------------------------- | ------------------------------------------- |
| `controls`      | `TECLADO`                     | `TECLADO`                                   |
| `initial`       | puntos 0, nivel 1, vidas 3    | puntos 0, nivel 1, vidas `null`, `Líneas` 0 |
| `pauseHint`     | `PULSA REANUDAR O LA TECLA P` | `PULSA REANUDAR O LA TECLA P`               |
| `needsKeyboard` | `true`                        | `true`                                      |
| `touchNotice`   | `ESTE JUEGO NECESITA TECLADO` | `ESTE JUEGO NECESITA TECLADO`               |

- `meta.ts` exporta `getPlayableMeta(id)` y el tipo `PlayableId` con los ids que tienen datos. No importa motores.
- `registry.ts` asocia cada `PlayableId` con su `CreateGame` y exporta `getGameFactory(id)`. Solo lo importa código cliente.
- El tipado obliga a que `meta.ts` y `registry.ts` tengan los mismos ids.

Motor de TETRIS:

```ts
// lib/tetris/engine.ts
export const createTetrisGame: CreateGame;

// lib/tetris/board.ts
export type Board = number[][]; // 20 filas × 10 columnas; 0 = vacío
export type Piece = { type: number; shape: number[][]; x: number; y: number };
```

El estado de una partida guarda: fase (`playing` o `gameover`), tablero, pieza actual, pieza siguiente, puntos, líneas, nivel, tiempo acumulado de caída, intervalo de caída y si terminó por falta de espacio.

El snapshot de TETRIS lleva `lives: null` y `extra: { label: "Líneas", value }`.

### Teclado

```ts
// lib/engine/keyboard.ts
export function createKeyboard(
   isCapturing: () => boolean,
   onKeyDown?: (code: string, repeat: boolean) => void,
): Keyboard;
```

- `onKeyDown` es nuevo y opcional. ASTEROIDS no lo usa.
- Solo se llama con la partida en curso, sin pausa y fuera de un `input` o `textarea`.
- TETRIS guarda las pulsaciones en una cola de la partida. `update` la consume en orden de llegada, antes de aplicar la gravedad.
- La cola se vacía al pausar, reiniciar, terminar y perder el foco la ventana.

### Controles

| Tecla (`event.code`) | Acción                   | Se repite al mantener |
| -------------------- | ------------------------ | --------------------- |
| `ArrowLeft`          | Mover a la izquierda     | Sí                    |
| `ArrowRight`         | Mover a la derecha       | Sí                    |
| `ArrowDown`          | Bajada suave             | Sí                    |
| `ArrowUp`, `KeyX`    | Rotar en sentido horario | No                    |
| `Space`              | Caída instantánea        | No                    |
| `KeyP`               | Pausa (reproductor)      | No                    |

### Valores de jugabilidad

Salen de `references/started-games/03-tetris/game.js`.

| Valor                      | Detalle                                                              |
| -------------------------- | -------------------------------------------------------------------- |
| Tablero                    | 10 columnas × 20 filas, bloques de 30 px                             |
| Piezas                     | 8 tipos, probabilidad 1/8 cada uno, sin bolsa                        |
| I (tipo 1, `#4dd0e1`)      | Matriz 4×4: `0000 / 1111 / 0000 / 0000`                              |
| O (tipo 2, `#ffd54f`)      | Matriz 2×2: `22 / 22`                                                |
| T (tipo 3, `#ba68c8`)      | Matriz 3×3: `030 / 333 / 000`                                        |
| S (tipo 4, `#81c784`)      | Matriz 3×3: `044 / 440 / 000`                                        |
| Z (tipo 5, `#e57373`)      | Matriz 3×3: `550 / 055 / 000`                                        |
| J (tipo 6, `#90caf9`)      | Matriz 3×3: `600 / 666 / 000`                                        |
| L (tipo 7, `#ffb74d`)      | Matriz 3×3: `007 / 777 / 000`                                        |
| Tuerca (tipo 8, `#9e9e9e`) | Matriz 3×3: `888 / 808 / 888`                                        |
| Aparición                  | `x = 5 - floor(ancho de la matriz / 2)`, `y = 0`                     |
| Rotación                   | Horaria; prueba desplazamientos `0, -1, 1, -2, 2` y no sube la pieza |
| Rotación imposible         | La pieza queda como estaba                                           |
| Gravedad                   | 1 fila al superar el intervalo; el acumulador vuelve a 0             |
| Fijado por gravedad        | En el ciclo de gravedad en el que la pieza no puede bajar            |
| Bajada suave               | 1 fila y 1 punto; si no puede bajar, fija la pieza sin sumar         |
| Caída instantánea          | 2 puntos por fila recorrida y fija la pieza                          |
| Acumulador de gravedad     | La bajada suave y la caída instantánea no lo reinician               |
| Puntos por líneas          | 1 → 100, 2 → 300, 3 → 500, 4 → 800, multiplicados por el nivel       |
| Nivel del multiplicador    | El nivel anterior a sumar las líneas recién limpiadas                |
| Nivel                      | `floor(líneas / 10) + 1`                                             |
| Intervalo de caída         | `max(100, 1000 - (nivel - 1) × 90)` ms                               |
| Fin de partida             | La pieza que aparece choca con bloques fijados                       |
| Delta máximo               | 50 ms por frame, como ASTEROIDS (no está en el original)             |

### Dibujo

| Elemento             | Posición y estilo sobre el lienzo de 800×600                                            |
| -------------------- | --------------------------------------------------------------------------------------- |
| Fondo del lienzo     | `#0f0f17`                                                                               |
| Pozo                 | Rectángulo 300×600 en `x = 250`, `y = 0`, relleno `#1a1a25`, borde `#2a2a3a` 1 px       |
| Cuadrícula           | Líneas `#22222e` de 0,5 px                                                              |
| Bloque               | 28×28 con 1 px de margen y brillo `rgba(255,255,255,0.12)` de 4 px arriba               |
| Pieza fantasma       | El mismo bloque con opacidad 0,2                                                        |
| Etiqueta `SIGUIENTE` | Línea base en (600, 48), `600 12px system-ui, sans-serif`, color `#555570`              |
| Recuadro siguiente   | 120×120 en (600, 60), relleno `#1a1a25`, borde `#2a2a3a`                                |
| Pieza siguiente      | Desplazada `floor((4 - ancho) / 2)` y `floor((4 - alto) / 2)` bloques                   |
| Etiqueta `CONTROLES` | Línea base en (600, 232), mismo estilo que `SIGUIENTE`                                  |
| Lista de controles   | `13px system-ui, sans-serif`, color `#888`, líneas base en y = 260, 284, 308, 332 y 356 |
| Textos de la lista   | `← →  mover`, `↑  rotar`, `↓  bajar`, `Space  caída`, `P  pausa`                        |

Al terminar por falta de espacio, el pozo muestra los bloques fijados, sin la pieza que no cabe ni su fantasma. Al terminar con "FIN", la pieza actual y su fantasma siguen visibles.

### Base de datos

```sql
insert into public.games (id, title) values ('tetris', 'TETRIS');
```

Usa las tablas `games` y `scores` del SPEC 06 sin cambios. La puntuación es el entero del juego: puntos por líneas más puntos de bajada suave y caída instantánea. El esquema admite de 1 a 10 000 000 y gana el mayor.

### Archivos

| Archivo                                                  | Contenido                                                                   |
| -------------------------------------------------------- | --------------------------------------------------------------------------- |
| `lib/engine/types.ts`                                    | Nuevo: contrato genérico                                                    |
| `lib/engine/keyboard.ts`                                 | Nuevo: movido de `lib/asteroids/input.ts`, con `onKeyDown` opcional         |
| `lib/engine/meta.ts`                                     | Nuevo: datos de `asteroids` y `tetris`                                      |
| `lib/engine/registry.ts`                                 | Nuevo: motores de `asteroids` y `tetris`                                    |
| `components/game-canvas.tsx`                             | Nuevo: sale de `asteroids-canvas.tsx`; recibe `createGame` y `title`        |
| `components/game-player.tsx`                             | Nuevo: sale de `asteroids-player.tsx`; toma motor y datos por `gameId`      |
| `components/asteroids-canvas.tsx`                        | Se elimina                                                                  |
| `components/asteroids-player.tsx`                        | Se elimina                                                                  |
| `lib/asteroids/types.ts`                                 | Se elimina                                                                  |
| `lib/asteroids/input.ts`                                 | Se elimina                                                                  |
| `lib/asteroids/engine.ts`, `entities.ts`                 | Cambian: usan el contrato y el teclado comunes                              |
| `components/player-hud.tsx`                              | Cambia: `lives: number \| null` y estadística `extra` opcional              |
| `app/juegos/[id]/jugar/page.tsx`                         | Cambia: usa `GamePlayer` si `getPlayableMeta` devuelve datos                |
| `app/juegos/[id]/page.tsx`                               | Cambia: la etiqueta de controles sale de `meta.ts`                          |
| `app/globals.css`                                        | Cambia: `object-fit: contain` en `.game-canvas` y portada `.cover-tetris`   |
| `lib/games.ts`                                           | Cambia: entrada `tetris`                                                    |
| `lib/tetris/constants.ts`                                | Nuevo: medidas, piezas, puntos, tiempos y colores                           |
| `lib/tetris/board.ts`                                    | Nuevo: tipos, tablero, pieza al azar, colisión, rotación, líneas y fantasma |
| `lib/tetris/draw.ts`                                     | Nuevo: dibujo del pozo, las piezas y el panel                               |
| `lib/tetris/engine.ts`                                   | Nuevo: estado, reglas, bucle y `createTetrisGame`                           |
| `supabase/migrations/<version>_register_game_tetris.sql` | Nuevo: fila `tetris`                                                        |

Convenciones:

- El motor no importa React ni Next y no tiene estado mutable a nivel de módulo.
- Las funciones reciben el contexto 2D y el estado por parámetro.
- `onChange` se llama al crear y al reiniciar, y después solo cuando cambian puntos, nivel o líneas.
- `onGameOver` se llama una sola vez por partida.
- `end()` y la falta de espacio desembocan en el mismo flujo de fin de partida.
- Terminada la partida, el teclado se ignora y el bucle se detiene con el último frame dibujado.
- Al reanudar no se acumula el tiempo en pausa. El tiempo de caída acumulado antes de pausar se conserva.
- `destroy()` cancela el frame y quita todos los listeners.
- El canvas no dibuja puntos, líneas, nivel ni "GAME OVER".
- `preventDefault()` en flechas y `Space` solo con la partida en curso y sin pausa.
- `GamePlayer` se renderiza con `key={game.id}`.
- `GamePlayer` conserva el guardado con `saveScore`, la pausa, el aviso táctil, la liberación del foco y el descarte de respuestas de partidas anteriores.

---

## Implementation plan

Antes del paso 1: leer en `node_modules/next/dist/docs/01-app` las guías `01-getting-started/05-server-and-client-components.md` y `02-guides/preserving-ui-state.md`, tal como exige `AGENTS.md`. Aplicar `/frontend-design` según `CLAUDE.md`, con fidelidad al juego original y al estilo actual de la plataforma.

1. **Contrato, teclado y HUD.** Crear `lib/engine/types.ts`, mover el teclado a `lib/engine/keyboard.ts`, actualizar los imports de ASTEROIDS y hacer que `Hud` acepte vidas `null` y un dato `extra`. Verificación: `pnpm exec tsc --noEmit` pasa y ASTEROIDS y la demo se ven y se juegan igual.
2. **Canvas genérico.** Crear `components/game-canvas.tsx`, usarlo desde `asteroids-player.tsx`, eliminar `asteroids-canvas.tsx` y añadir `object-fit: contain`. Verificación: ASTEROIDS se juega igual.
3. **Datos y registro.** Crear `lib/engine/meta.ts` y `registry.ts` con `asteroids`, y leer la etiqueta de controles del Detalle desde `meta.ts`. Verificación: `/juegos/asteroids` dice `TECLADO` y `/juegos/rocas` dice `TECLADO / TÁCTIL`.
4. **Reproductor genérico.** Crear `components/game-player.tsx`, usarlo en la página de juego y eliminar `asteroids-player.tsx`. Verificación: ASTEROIDS se juega y guarda como antes; `pnpm run build` y `pnpm run lint` pasan.
5. **Catálogo.** Añadir la entrada `tetris` y `.cover-tetris`. Verificación: la Biblioteca muestra 10 juegos y `/juegos/tetris/jugar` carga la demo.
6. **Constantes.** Crear `lib/tetris/constants.ts`. Verificación: `tsc` pasa.
7. **Tablero.** Crear `lib/tetris/board.ts` con tipos, tablero vacío, pieza al azar, colisión y rotación. Verificación: `tsc` y `lint` pasan.
8. **Líneas y fantasma.** Añadir a `board.ts` el fijado, la limpieza de líneas y la posición fantasma. Verificación: `tsc` y `lint` pasan.
9. **Pulsaciones.** Añadir `onKeyDown` a `createKeyboard`. Verificación: `tsc` pasa y ASTEROIDS se juega igual.
10.   **Reglas.** Crear `lib/tetris/engine.ts` con el estado inicial, la aparición, las acciones, la puntuación, los niveles y la gravedad. Verificación: `tsc` y `lint` pasan.
11.   **Dibujo.** Crear `lib/tetris/draw.ts`. Verificación: `tsc` y `lint` pasan.
12.   **Bucle y API.** Completar `engine.ts` con la cola de teclado, el bucle, los avisos y `createTetrisGame`. Verificación: `tsc` y `lint` pasan.
13.   **Juego conectado.** Dar de alta `tetris` en `meta.ts` y `registry.ts`. Verificación: se juega en `/juegos/tetris/jugar` y el HUD refleja puntos, líneas y nivel.
14.   **Pausa, fin y ciclo de vida.** Comprobar y corregir pausa, "FIN", reinicio, aviso táctil y salida de la ruta. Verificación: salir y volver empieza una partida limpia; `pnpm run build` pasa.
15.   **Migración.** Escribir el SQL en `supabase/migrations/` con el comentario `-- SPEC 07: registro de TETRIS en el leaderboard.`, pedir confirmación, aplicarlo con `apply_migration` con nombre `register_game_tetris` y nombrar el archivo con la versión de `list_migrations`. Revisar `get_advisors`. Verificación: existe la fila `tetris` en `games`.
16.   **Leaderboard y limpieza.** Guardar una puntuación de prueba desde el modal, listar las filas de prueba con su `id`, pedir confirmación y borrar solo esos `id`. Verificación: la puntuación aparece en el Detalle y en el Salón antes de borrarla.

---

## Acceptance criteria

**Catálogo**

- [ ] `pnpm run build`, `pnpm run lint` y `pnpm exec tsc --noEmit` terminan sin errores.
- [ ] La Biblioteca muestra 10 tarjetas y `TETRIS` aparece al filtrar por "PUZZLE".
- [ ] La portada de `TETRIS` es distinta de la de `CAÍDA`.
- [ ] El Home sigue mostrando los mismos 6 juegos que antes.
- [ ] `/juegos/tetris` muestra la ficha con la etiqueta `TECLADO`.

**Jugabilidad**

- [ ] `/juegos/tetris/jugar` muestra un pozo vacío de 10×20 centrado, una pieza arriba, su fantasma, la pieza siguiente y la lista de controles.
- [ ] Aparecen las 8 piezas, cada una con su color, incluida la tuerca gris con hueco central.
- [ ] El fondo, el pozo, la cuadrícula, los bloques y el panel usan los colores de la tabla de dibujo.
- [ ] Al terminar por falta de espacio no se ven la pieza que no cabe ni su fantasma.
- [ ] La pieza que aparece es la que mostraba el recuadro `SIGUIENTE`.
- [ ] `←` y `→` mueven una columna y no atraviesan paredes ni bloques.
- [ ] Mantener `←`, `→` o `↓` repite la acción.
- [ ] `↑` y `X` rotan la pieza en sentido horario.
- [ ] Mantener `↑`, `X` o `Space` actúa una sola vez.
- [ ] Al rotar junto a una pared, la pieza se desplaza hasta 2 columnas para caber.
- [ ] Una rotación que no cabe con ningún desplazamiento no cambia la pieza.
- [ ] `↓` baja una fila y suma 1 punto.
- [ ] `↓` con la pieza apoyada la fija sin sumar puntos.
- [ ] `Space` lleva la pieza a la posición del fantasma, suma 2 puntos por fila y la fija.
- [ ] En el nivel 1 la pieza baja una fila cada 1000 ms.
- [ ] En el nivel 2 baja cada 910 ms y desde el nivel 11 cada 100 ms.
- [ ] Una pieza apoyada se fija en el siguiente ciclo de gravedad.
- [ ] Las filas completas desaparecen y las superiores bajan, aunque no sean contiguas.
- [ ] En el nivel 1, limpiar 1, 2, 3 o 4 líneas suma 100, 300, 500 u 800 puntos.
- [ ] En el nivel 2 esos puntos se duplican.
- [ ] Al llegar a 10 líneas el nivel pasa a 2.

**Reproductor**

- [ ] El HUD muestra jugador, puntuación, líneas y nivel iguales a los de la partida.
- [ ] El HUD de TETRIS no muestra el bloque de vidas.
- [ ] El canvas no dibuja puntuación, líneas, nivel ni "GAME OVER".
- [ ] El botón "PAUSA" y la tecla `P` congelan el juego y muestran "EN PAUSA"; ambos lo reanudan.
- [ ] Cambiar de pestaña o de ventana deja el juego en pausa.
- [ ] Las teclas pulsadas durante la pausa no mueven la pieza al reanudar.
- [ ] Al reanudar, la pieza no salta filas.
- [ ] Una pieza nueva que no cabe abre "FIN DEL JUEGO" con la puntuación actual.
- [ ] "FIN" abre el mismo modal con la puntuación actual y detiene la partida.
- [ ] En el modal se pueden escribir iniciales, incluidos espacios, `P` y `X`, sin controlar el juego ni pausar.
- [ ] "JUGAR DE NUEVO" reinicia con pozo vacío, puntuación 0, líneas 0, nivel 1 e intervalo de 1000 ms.
- [ ] Las flechas y `Space` no desplazan la página durante la partida.
- [ ] Tras pulsar un botón del HUD, `Space` suelta la pieza y no vuelve a activar ese botón.
- [ ] El canvas se ve sin deformarse con anchos de ventana de 1280 px y 700 px.
- [ ] En un dispositivo táctil emulado se muestra "ESTE JUEGO NECESITA TECLADO" y no corre la partida.
- [ ] Tras salir de la ruta, las flechas y `Space` vuelven a desplazar las demás páginas.
- [ ] Volver a la ruta empieza una partida limpia, a velocidad normal y sin modal abierto.

**Base de datos**

- [ ] `list_migrations` muestra la migración y su SQL coincide con el archivo de `supabase/migrations/`.
- [ ] `games` contiene la fila `tetris` / `TETRIS` y conserva `asteroids`.
- [ ] `games` y `scores` siguen con RLS activado y `get_advisors` no reporta errores de seguridad sobre ellas.
- [ ] La migración no cambia el esquema ni los permisos.

**Leaderboard**

- [ ] Guardar crea exactamente una fila con el nombre, la puntuación final y `game_id = 'tetris'`.
- [ ] El botón está deshabilitado con el nombre vacío y con 0 puntos.
- [ ] Mientras guarda se ve `GUARDANDO…`, y pulsar repetidamente no crea más filas.
- [ ] Sin conexión aparece el error y, al recuperarla, el mismo botón guarda.
- [ ] "JUGAR DE NUEVO" durante un guardado deja la partida siguiente sin estado de guardado ni error.
- [ ] `/juegos/tetris` muestra como máximo 10 puntuaciones, de mayor a menor, sin recargar el navegador tras guardar.
- [ ] `/salon` muestra la pestaña `TETRIS` después de `ASTEROIDS`, con sus puntuaciones, podio y "TU MEJOR MARCA".
- [ ] Las filas de prueba se borran y las puntuaciones anteriores siguen intactas.

**Integración**

- [ ] ASTEROIDS cumple los criterios de jugabilidad y reproductor del SPEC 05.
- [ ] ASTEROIDS muestra las vidas en el HUD y no muestra datos extra.
- [ ] ASTEROIDS guarda sus puntuaciones como describe el SPEC 06.
- [ ] Los juegos demo, incluido `caida`, siguen mostrando la demo sin peticiones de guardado.
- [ ] Navegar entre dos juegos reales no arrastra puntuación, pausa ni modal.
- [ ] Una búsqueda de `AsteroidsPlayer`, `AsteroidsCanvas` y `id === "asteroids"` en `app/`, `components/` y `lib/` no devuelve coincidencias.
- [ ] La consola no muestra errores ni warnings de hydration.
- [ ] `package.json` no suma dependencias.
- [ ] `references/` no tiene cambios hechos por este spec.

---

## Decisions

- **Sí:** entrada nueva `tetris` al final de `GAMES`. Decisión del usuario, como con ASTEROIDS: no altera los destacados del Home ni la pestaña inicial del Salón.
- **No:** convertir la demo `caida` en el juego real.
- **Sí:** color `magenta` en el catálogo.
- **Sí:** las 8 piezas del original, incluida la tuerca. Decisión del usuario por fidelidad.
- **No:** solo las 7 piezas clásicas.
- **Sí:** lienzo de 800×600 con el tablero centrado. Llena el marco CRT igual que ASTEROIDS.
- **No:** lienzo ajustado de 480×600, que dejaría franjas laterales.
- **Sí:** autorrepetición solo al mover y bajar. Evita soltar varias piezas sin querer.
- **No:** repetir rotación y caída instantánea como el original.
- **Sí:** colores del tema oscuro original.
- **No:** paleta neón de Arcade Vault.
- **No:** tema claro/oscuro ni `localStorage`. La plataforma ya tiene su estilo.
- **Sí:** pieza siguiente y lista de controles dentro del canvas. El HUD común no las contempla.
- **No:** mostrar solo la pieza siguiente.
- **Sí:** aviso en táctil, sin controles en pantalla.
- **No:** botones táctiles. Van en su propio spec.
- **Sí:** líneas como dato `extra` del HUD y vidas ocultas.
- **Sí:** crear la base común ahora. Es el segundo juego real.
- **No:** duplicar reproductor y canvas para TETRIS.
- **Sí:** `onKeyDown` opcional en el teclado común. Conserva el orden de las pulsaciones y la autorrepetición sin cambiar ASTEROIDS.
- **Sí:** reutilizar las tablas del SPEC 06 y añadir solo la fila del juego.
- Este spec reemplaza la decisión del SPEC 05 de usar `AsteroidsPlayer` y la condición `id === "asteroids"`.
- Este spec reemplaza los criterios de los SPEC 05 y 06 que dan por hecho 9 tarjetas, una sola fila en `games` y una sola pestaña en el Salón.

---

## Risks

| Riesgo                                                                     | Mitigación                                                                  |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| La migración se aplica directamente al proyecto remoto                     | Revisar el SQL, pedir confirmación y consultar `get_advisors`.              |
| Cualquiera puede insertar puntajes falsos con la clave publishable         | Aceptado desde el SPEC 06.                                                  |
| "Mejor global" de muestra no coincide con el ranking real                  | Aceptado hasta un spec posterior.                                           |
| El refactor rompe ASTEROIDS                                                | Pasos separados y criterios de regresión.                                   |
| Una partida que supere 10 000 000 puntos no se puede guardar               | Aceptado: es muy improbable y el botón queda deshabilitado.                 |
| La gravedad descarta el tiempo sobrante y depende de los frames            | Se conserva el comportamiento original.                                     |
| Mantener `↓` hace que la pieza siguiente también baje rápido               | Se conserva el comportamiento original.                                     |
| La velocidad de autorrepetición depende del sistema de cada jugador        | Aceptado: es el comportamiento original.                                    |
| Las capas del CRT oscurecen la cuadrícula y los textos grises del panel    | Ajustar solo la pantalla del juego real si no se leen, sin cambiar la demo. |
| El Detalle y el catálogo muestran dos juegos parecidos (`CAÍDA`, `TETRIS`) | Aceptado por decisión del usuario.                                          |

---

## What is **not** in this spec

- Autenticación y protección contra trampas.
- Cambios en el esquema de la base de datos.
- Estadísticas reales de `best` y `plays`.
- Cambios en `caida` y en los demás juegos demo.
- Controles táctiles y gamepad.
- Tema claro/oscuro, sonido y mecánicas nuevas.
- Arkanoid.
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
