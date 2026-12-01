# SPEC 08 — Juego Arkanoid jugable con leaderboard

> **Status:** implemented
> **Depends on:** SPEC 05, SPEC 06, SPEC 07
> **Date:** 2026-11-30
> **Objective:** Hacer jugable ARKANOID en `/juegos/arkanoid/jugar`, portando `references/started-games/04-arkanoid/`, y registrar sus puntuaciones en el leaderboard.

---

## Por qué existe este spec

ARKANOID es el tercer juego real de la plataforma. Sale de `references/started-games/04-arkanoid/`, un juego en JavaScript global sobre un canvas de 800×600, con 5 niveles, 3 vidas y 10 puntos por bloque. La base común de juegos ya existe desde el SPEC 07, así que este spec solo añade el juego.

Es el primer juego con ratón y el primero con assets: un spritesheet y dos sonidos. La carpeta `public/` todavía no existe. El original dibuja la puntuación en el canvas, trae su propio menú de pausa con salto de nivel y termina con una pantalla de victoria.

El catálogo visible se arma con `lib/catalog.ts` a partir de la tabla `games`. Un juego sin fila en esa tabla no aparece y su ruta responde 404. Por eso la migración va antes de las pruebas jugando.

---

## Scope

**In:**

- Ficha nueva `arkanoid` / `ARKANOID` (categoría `ARCADE`, color `yellow`) al final de `GAMES`.
- Portada CSS `.cover-arkanoid`.
- Pala movida con el ratón sobre el canvas y con las flechas izquierda y derecha.
- Bola que sale sola al empezar, al cambiar de nivel y tras perder una vida.
- Rebotes en las paredes izquierda, derecha y superior, y en la pala, con el ángulo fijo del original.
- Rotura de bloques de un golpe, con 10 puntos y una explosión animada por bloque.
- Los 5 niveles del original, con sus diseños, colores y velocidades.
- 3 vidas.
- Victoria al limpiar el nivel 5, con el mensaje `¡COMPLETASTE EL JUEGO!` en el canvas.
- Fin de partida al perder la tercera vida o al ganar.
- Resolución lógica 800×600, fondo negro y sprites originales.
- Spritesheet y los dos sonidos copiados a `public/games/arkanoid/`.
- Mensajes de carga y de error del spritesheet dentro del canvas.
- HUD de React (`Jugador`, `Puntuación`, `Vidas`, `Nivel`) alimentado por el motor.
- Modal "FIN DEL JUEGO" al terminar la partida o al pulsar "FIN".
- Pausa con el botón, con la tecla `P` y automática al ocultar la pestaña o perder el foco.
- Aviso "ESTE JUEGO NECESITA TECLADO O RATÓN" en dispositivos táctiles.
- En el Detalle, la etiqueta de controles dice `TECLADO / RATÓN`.
- Fila `arkanoid` / `ARKANOID` en la tabla `games` mediante una migración versionada.
- Guardado de la puntuación en Supabase y ranking real en el Detalle y el Salón.

**Out of scope (para futuros specs):**

- Autenticación y protección contra trampas.
- Cambios en el esquema de la base de datos.
- Estadísticas reales de `best` y `plays`.
- Cambios en los demás juegos.
- Cambios en `GamePlayer`, `GameCanvas`, `Hud` y el modal.
- Tests automatizados.
- Controles táctiles y gamepad.
- Selector de nivel y menú de pausa del original.
- Pausa con `Escape`.
- Puntuación, vidas, nivel y "GAME OVER" dibujados en el canvas.
- Botón de silencio, control de volumen y música.
- Ángulo de rebote según el punto de impacto en la pala.
- Saque manual de la bola.
- Niveles en bucle y puntos extra por vidas restantes.
- Mecánicas que no están en `game.js`: power-ups, varias bolas, bloques de varios golpes y niveles nuevos.
- Reintento de carga de los assets sin salir de la ruta.
- Captura del puntero (Pointer Lock).
- Cambios en los textos del Home.

---

## Data model

### Catálogo

```ts
// lib/games.ts, al final de GAMES
{
  id: "arkanoid",
  title: "ARKANOID",
  short: "Devuelve la bola y rompe todos los bloques.",
  long: "Mueve la pala con el ratón o las flechas para que la bola no caiga. Cada bloque roto vale 10 puntos y cada uno de los 5 niveles acelera la bola. Tienes tres vidas para limpiarlos todos.",
  cat: "ARCADE",
  cover: "cover-arkanoid",
  color: "yellow",
  best: 1980,
  plays: "1.5K",
}
```

La portada `.cover-arkanoid` es CSS puro, sin pedir el spritesheet. Muestra filas de bloques con algunos huecos, la bola y la pala sobre fondo negro. Los colores se toman de los sprites de bloque del spritesheet. Lo importante queda centrado, porque las portadas recortan a 4:3, 16:10 y 1:1.

### Motor

Usa el contrato de `lib/engine/types.ts` sin cambios.

```ts
// lib/arkanoid/engine.ts
export const createArkanoidGame: CreateGame;
```

Snapshot inicial: `{ score: 0, level: 1, lives: 3 }`, sin `extra`.

Entrada en `lib/engine/meta.ts`:

| Campo           | `arkanoid`                             |
| --------------- | -------------------------------------- |
| `controls`      | `TECLADO / RATÓN`                      |
| `initial`       | puntos 0, nivel 1, vidas `START_LIVES` |
| `pauseHint`     | `PULSA REANUDAR O LA TECLA P`          |
| `needsKeyboard` | `true`                                 |
| `touchNotice`   | `ESTE JUEGO NECESITA TECLADO O RATÓN`  |

El motor distingue dos cosas:

- La fase de la partida: `playing` o `gameover`, con una marca de victoria.
- El estado del spritesheet: `loading`, `ready` o `error`.

El estado de una partida guarda además: pala, bola, bloques, explosiones, puntos, vidas y nivel.

### Controles

| Entrada                | Acción                                       |
| ---------------------- | -------------------------------------------- |
| Ratón sobre el canvas  | Centra la pala en la posición `x` del cursor |
| `ArrowLeft` mantenida  | Mueve la pala a la izquierda a 400 px/s      |
| `ArrowRight` mantenida | Mueve la pala a la derecha a 400 px/s        |
| `KeyP`                 | Pausa (reproductor)                          |

- La pala nunca sale del lienzo.
- La posición del ratón se convierte con `getBoundingClientRect`, descontando la escala y las franjas de `object-fit: contain`.
- El ratón mueve la pala en el propio evento `mousemove`.
- El ratón se ignora en pausa, durante la carga y con la partida terminada.

### Valores de jugabilidad

Salen de `game.js`, `levels.js` y `assets/spritesheet.js` de la referencia.

| Valor                | Detalle                                                                                   |
| -------------------- | ----------------------------------------------------------------------------------------- |
| Lienzo               | 800×600                                                                                   |
| Pala                 | 81×14, `y = 560`, centrada al empezar la partida (`x = 359.5`)                            |
| Velocidad de la pala | 400 px/s con teclado                                                                      |
| Bola                 | 16×16                                                                                     |
| Saque                | Centrada sobre la pala: `x = pala.x + (81 - 16) / 2`, `y = 560 - 16`                      |
| Velocidad de la bola | `vx = 200 × velocidad del nivel`, `vy = -300 × velocidad del nivel`, en px/s              |
| Pared izquierda      | Con `x <= 0`: `x = 0` y `vx` positiva                                                     |
| Pared derecha        | Con `x + 16 >= 800`: `x = 784` y `vx` negativa                                            |
| Techo                | Con `y <= 0`: `y = 0` y `vy` positiva                                                     |
| Rebote en la pala    | Bola bajando, solape horizontal y borde inferior entre `y = 560` y `y = 582`              |
| Efecto del rebote    | La bola se coloca sobre la pala, `vy` pasa a negativa y `vx` no cambia                    |
| Bloques              | 64×24, rejilla de 10 columnas × 6 filas con origen en (80, 80)                            |
| Choque con un bloque | Solape de rectángulos; el bloque desaparece y `vy` se invierte, también en golpes de lado |
| Bloques por frame    | Como máximo uno                                                                           |
| Puntos               | 10 por bloque                                                                             |
| Vidas                | 3                                                                                         |
| Pérdida de vida      | La bola pasa de `y > 600`; resta 1 y saca de nuevo sin mover la pala                      |
| Cambio de nivel      | Al romper el último bloque: carga el siguiente, quita las explosiones y saca de nuevo     |
| Victoria             | Al romper el último bloque del nivel 5                                                    |
| Derrota              | Al perder la tercera vida                                                                 |
| Explosión            | 150 ms, 4 frames, 64×24, en la posición del bloque                                        |
| Delta máximo         | 0,05 s por frame (no está en el original)                                                 |
| Orden de cada frame  | Pala, bola, paredes, pala, bloques, explosiones y bola perdida                            |

### Niveles

| Nivel | Velocidad | Bloques | Diseño (columnas y filas desde 0)                                                            | Colores                                                           |
| ----- | --------- | ------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 1     | 1,00      | 60      | Rejilla completa                                                                             | Por fila: `red`, `yellow`, `cyan`, `magenta`, `hotpink`, `green`  |
| 2     | 1,10      | 40      | Pirámide: columnas 4–5, 3–6, 2–7, 1–8, 0–9 y 0–9                                             | Por fila: `gray`, `cyan`, `hotpink`, `yellow`, `magenta`, `green` |
| 3     | 1,21      | 30      | Damero: celdas con `col + row` par                                                           | Filas 0–2 `yellow`; filas 3–5 `magenta`                           |
| 4     | 1,33      | 39      | Rejilla con huecos por fila: `2,5,8` / `0,4,7,9` / `1,3,6` / `2,5,8,9` / `0,4,7` / `1,3,6,9` | Por fila: `cyan`, `magenta`, `green`, `yellow`, `hotpink`, `red`  |
| 5     | 1,46      | 39      | Marco (columnas 0 y 9, filas 0 y 5) más cruz (columna 4 y fila 2)                            | Cruz fuera del marco `hotpink`; resto `cyan`                      |

Son 208 bloques en total.

### Sprites

Origen en `spritesheet-breakout.png` (559×337).

| Sprite              | `sx`                | `sy`                 | `sw` × `sh` | Tamaño en el lienzo |
| ------------------- | ------------------- | -------------------- | ----------- | ------------------- |
| Pala                | 32                  | 112                  | 162×14      | 81×14               |
| Bola                | 32                  | 32                   | 16×16       | 16×16               |
| Bloque `red`        | 32                  | 176                  | 32×16       | 64×24               |
| Bloque `cyan`       | 32                  | 192                  | 32×16       | 64×24               |
| Bloque `green`      | 32                  | 208                  | 32×16       | 64×24               |
| Bloque `magenta`    | 32                  | 224                  | 32×16       | 64×24               |
| Bloque `yellow`     | 32                  | 240                  | 32×16       | 64×24               |
| Bloque `hotpink`    | 32                  | 256                  | 32×16       | 64×24               |
| Bloque `gray`       | 32                  | 288                  | 32×16       | 64×24               |
| Explosión por color | 256, 288, 320 y 352 | La `sy` de su bloque | 32×16       | 64×24               |

La explosión `gray` usa los frames de la explosión `red`, en `sy = 176`.

### Dibujo

El orden es: fondo `#000`, bloques, explosiones, pala, bola y mensaje.

| Situación             | Lo que muestra el canvas                                                               |
| --------------------- | -------------------------------------------------------------------------------------- |
| Spritesheet cargando  | Fondo negro y `CARGANDO…` centrado, `bold 18px monospace`, blanco                      |
| Spritesheet con error | Fondo negro y `NO SE PUDO CARGAR EL JUEGO` centrado, mismo estilo                      |
| Victoria              | Escena final, capa `rgba(0,0,0,0.6)` y `¡COMPLETASTE EL JUEGO!`, `bold 44px monospace` |
| Derrota o "FIN"       | Último frame, sin mensaje                                                              |

El original usa 64 px en el mensaje de victoria. A ese tamaño el texto no cabe en 800 px, por eso baja a 44 px.

### Carga y sonido

| Archivo de origen (`assets/`) | Ruta pública                               | Uso                           |
| ----------------------------- | ------------------------------------------ | ----------------------------- |
| `spritesheet-breakout.png`    | `/games/arkanoid/spritesheet-breakout.png` | Todos los sprites             |
| `sounds/ball-bounce.mp3`      | `/games/arkanoid/sounds/ball-bounce.mp3`   | Rebote en pared, techo y pala |
| `sounds/break-sound.mp3`      | `/games/arkanoid/sounds/break-sound.mp3`   | Rotura de un bloque           |

- La partida no avanza hasta que el spritesheet está `ready`.
- "FIN" funciona durante la carga y con error, y abre el modal con 0 puntos.
- Si un sonido no carga o el navegador bloquea `play()`, el juego sigue en silencio.
- Cada efecto suena en una copia del audio, para que puedan solaparse.
- Pausar, reiniciar y destruir detienen los sonidos en curso.
- Al ganar o perder, los sonidos ya iniciados terminan.

### Base de datos

```sql
insert into public.games (id, title) values ('arkanoid', 'ARKANOID');
```

Usa las tablas `games` y `scores` del SPEC 06 sin cambios. La puntuación es 10 por cada bloque roto. El rango posible es de 0 a 2080, dentro del esquema, y gana el mayor. Una partida de 0 puntos no se puede guardar.

### Archivos

| Archivo                                                    | Contenido                                                       |
| ---------------------------------------------------------- | --------------------------------------------------------------- |
| `public/games/arkanoid/spritesheet-breakout.png`           | Nuevo: copia del original                                       |
| `public/games/arkanoid/sounds/ball-bounce.mp3`             | Nuevo: copia del original                                       |
| `public/games/arkanoid/sounds/break-sound.mp3`             | Nuevo: copia del original                                       |
| `lib/games.ts`                                             | Cambia: ficha `arkanoid`                                        |
| `app/globals.css`                                          | Cambia: portada `.cover-arkanoid`                               |
| `lib/arkanoid/constants.ts`                                | Nuevo: medidas, velocidades, puntos, vidas, textos y rutas      |
| `lib/arkanoid/levels.ts`                                   | Nuevo: los 5 niveles y el tipo de color de bloque               |
| `lib/arkanoid/sprites.ts`                                  | Nuevo: coordenadas, carga del spritesheet y dibujo de un sprite |
| `lib/arkanoid/entities.ts`                                 | Nuevo: pala, bola, bloques, explosiones, saque y colisiones     |
| `lib/arkanoid/audio.ts`                                    | Nuevo: sonidos de una partida                                   |
| `lib/arkanoid/draw.ts`                                     | Nuevo: escena y mensajes                                        |
| `lib/arkanoid/engine.ts`                                   | Nuevo: estado, reglas, entrada, bucle y `createArkanoidGame`    |
| `lib/engine/meta.ts`                                       | Cambia: alta de `arkanoid`                                      |
| `lib/engine/registry.ts`                                   | Cambia: alta de `createArkanoidGame`                            |
| `supabase/migrations/<version>_register_game_arkanoid.sql` | Nuevo: fila `arkanoid`                                          |

Convenciones:

- El motor no importa React ni Next y no tiene estado mutable a nivel de módulo.
- Las funciones reciben el contexto 2D, la imagen y el estado por parámetro.
- El teclado sale de `createKeyboard` y se identifica por `event.code`.
- `preventDefault()` en flechas y `Space` solo con la partida en curso y sin pausa.
- Los listeners propios del motor se registran con un `AbortController`.
- `onChange` se llama al crear y al reiniciar, y después solo cuando cambian puntos, vidas o nivel.
- `onGameOver` se llama una sola vez por partida.
- La derrota, la victoria y `end()` desembocan en el mismo flujo de fin de partida.
- Terminada la partida, la entrada se ignora y el bucle se detiene con el último frame dibujado.
- Al pausar se vacían las teclas mantenidas.
- Al reanudar no se acumula el tiempo en pausa.
- `destroy()` cancela el frame, quita los listeners y detiene los sonidos.
- `destroy()` es seguro antes de que termine la carga: una carga tardía no dibuja ni arranca nada.
- El canvas no dibuja puntuación, vidas, nivel ni "GAME OVER".

---

## Implementation plan

Antes del paso 1: leer en `node_modules/next/dist/docs/01-app` las guías `01-getting-started/05-server-and-client-components.md`, `02-guides/preserving-ui-state.md` y `03-api-reference/03-file-conventions/public-folder.md`, tal como exige `AGENTS.md`. Aplicar `/frontend-design` según `CLAUDE.md`, con fidelidad al juego original y al estilo actual de la plataforma.

1. **Assets.** Copiar el spritesheet y los dos sonidos a `public/games/arkanoid/`, sin los `.DS_Store`. Verificación: las tres rutas públicas responden 200 con `pnpm run dev`.
2. **Catálogo.** Añadir la ficha `arkanoid` y `.cover-arkanoid`. Verificación: `pnpm exec tsc --noEmit` pasa y la Biblioteca sigue mostrando solo los juegos registrados.
3. **Constantes.** Crear `lib/arkanoid/constants.ts`. Verificación: `tsc` pasa.
4. **Niveles.** Crear `lib/arkanoid/levels.ts`. Verificación: `tsc` y `pnpm run lint` pasan.
5. **Sprites.** Crear `lib/arkanoid/sprites.ts` con coordenadas, carga y dibujo. Verificación: `tsc` y `lint` pasan.
6. **Entidades.** Crear `lib/arkanoid/entities.ts` con los tipos, la carga de un nivel, el saque y el movimiento de la pala. Verificación: `tsc` y `lint` pasan.
7. **Colisiones.** Añadir a `entities.ts` los rebotes en paredes y pala y el choque con bloques. Verificación: `tsc` y `lint` pasan.
8. **Sonido.** Crear `lib/arkanoid/audio.ts` con reproducción y parada. Verificación: `tsc` y `lint` pasan.
9. **Dibujo.** Crear `lib/arkanoid/draw.ts` con la escena y los tres mensajes. Verificación: `tsc` y `lint` pasan.
10.   **Reglas.** Crear `lib/arkanoid/engine.ts` con el estado inicial, el orden del frame, puntos, vidas, niveles y final. Verificación: `tsc` y `lint` pasan.
11.   **Bucle, entrada y API.** Completar `engine.ts` con la carga, el teclado, el ratón, el bucle, los avisos y `createArkanoidGame`. Verificación: `tsc` y `lint` pasan.
12.   **Registro del motor.** Dar de alta `arkanoid` en `meta.ts` y `registry.ts`. Verificación: `tsc`, `lint` y `pnpm run build` pasan.
13.   **Migración.** Escribir el SQL en `supabase/migrations/` con el comentario `-- SPEC 08: registro de ARKANOID en el leaderboard.`, pedir confirmación, aplicarlo con `apply_migration` con nombre `register_game_arkanoid` y nombrar el archivo con la versión de `list_migrations`. Revisar `get_advisors`. Verificación: existe la fila `arkanoid` en `games`, y tras cerca de un minuto se juega en `/juegos/arkanoid/jugar` y el HUD refleja la partida.
14.   **Pausa, fin y ciclo de vida.** Comprobar y corregir pausa, "FIN", victoria, reinicio, carga con error, aviso táctil y salida de la ruta. Verificación: salir y volver empieza una partida limpia; `pnpm run build` pasa.
15.   **Leaderboard y limpieza.** Guardar una puntuación de prueba desde el modal, listar las filas de prueba con su `id`, pedir confirmación y borrar solo esos `id`. Verificación: la puntuación aparece en el Detalle y en el Salón antes de borrarla.

---

## Acceptance criteria

**Catálogo**

- [ ] `pnpm run build`, `pnpm run lint` y `pnpm exec tsc --noEmit` terminan sin errores.
- [ ] La Biblioteca muestra 3 tarjetas y `ARKANOID` aparece al filtrar por "ARCADE".
- [ ] El Home muestra los 3 juegos en el orden ASTEROIDS, TETRIS, ARKANOID y cuenta 3 juegos.
- [ ] La portada `.cover-arkanoid` se distingue en la Biblioteca, el Home y el Detalle sin recortar la pala ni la bola.
- [ ] `/juegos/arkanoid` muestra la ficha con la etiqueta `TECLADO / RATÓN`.

**Jugabilidad**

- [ ] `/juegos/arkanoid/jugar` muestra 60 bloques en 6 filas de colores, la pala centrada abajo y la bola saliendo hacia arriba y a la derecha.
- [ ] La pala sigue al ratón centrada en el cursor, con el canvas a 1280 px y a 700 px de ancho de ventana.
- [ ] `←` y `→` mueven la pala mientras se mantienen pulsadas.
- [ ] La pala no sale del lienzo con ratón ni con teclado.
- [ ] La bola rebota en las paredes izquierda y derecha y en el techo.
- [ ] La bola rebota en la pala sin cambiar su velocidad horizontal, toque donde toque.
- [ ] Cada bloque roto desaparece, suma 10 puntos y muestra una explosión de su color.
- [ ] Los niveles 1 a 5 muestran 60, 40, 30, 39 y 39 bloques con los diseños y colores de la tabla de niveles.
- [ ] Al romper el último bloque de los niveles 1 a 4 se carga el siguiente, conservando puntos, vidas y posición de la pala.
- [ ] La velocidad de la bola se multiplica por 1,00, 1,10, 1,21, 1,33 y 1,46 según el nivel.
- [ ] Si la bola cae, se resta una vida y sale de nuevo desde la pala sin esperar.
- [ ] Al romper los 208 bloques, el canvas muestra `¡COMPLETASTE EL JUEGO!` completo y se abre el modal con 2.080 puntos.
- [ ] El sonido de rebote suena en paredes, techo y pala.
- [ ] El sonido de rotura suena al romper un bloque.
- [ ] Mientras carga el spritesheet se ve `CARGANDO…` y la bola no avanza.
- [ ] Con la petición del spritesheet bloqueada se ve `NO SE PUDO CARGAR EL JUEGO` y "FIN" abre el modal con 0 puntos.
- [ ] Con las peticiones de sonido bloqueadas se juega en silencio y sin errores no capturados.

**Reproductor**

- [ ] El HUD muestra jugador, puntuación, vidas y nivel iguales a los de la partida.
- [ ] El canvas no dibuja puntuación, vidas, nivel ni "GAME OVER".
- [ ] El botón "PAUSA" y la tecla `P` congelan el juego y muestran "EN PAUSA"; ambos lo reanudan.
- [ ] La tecla `Escape` no pausa la partida.
- [ ] En pausa, mover el ratón y pulsar flechas no mueve la pala.
- [ ] En pausa no suena nada.
- [ ] Cambiar de pestaña o de ventana deja el juego en pausa.
- [ ] Al reanudar, la bola no salta de posición y ninguna tecla queda pulsada.
- [ ] Perder la tercera vida abre "FIN DEL JUEGO" con la puntuación actual y las vidas como `—`.
- [ ] "FIN" abre el mismo modal con la puntuación actual y detiene la partida.
- [ ] En el modal se pueden escribir iniciales, incluidos espacios y `P`, sin controlar el juego ni pausar.
- [ ] "JUGAR DE NUEVO" reinicia con puntuación 0, 3 vidas, nivel 1, 60 bloques y la pala centrada.
- [ ] Las flechas y `Space` no desplazan la página durante la partida.
- [ ] Tras pulsar un botón del HUD, `Space` no vuelve a activar ese botón.
- [ ] El canvas se ve sin deformarse con anchos de ventana de 1280 px y 700 px.
- [ ] En un dispositivo táctil emulado se muestra "ESTE JUEGO NECESITA TECLADO O RATÓN", no corre la partida y no se piden los assets.
- [ ] Tras salir de la ruta no quedan listeners, bucles ni sonido, y volver empieza una partida limpia.

**Base de datos**

- [ ] `list_migrations` muestra la migración y su SQL coincide con el archivo de `supabase/migrations/`.
- [ ] `games` contiene la fila `arkanoid` / `ARKANOID` y conserva `asteroids` y `tetris`.
- [ ] `games` y `scores` siguen con RLS activado y `get_advisors` no reporta errores de seguridad sobre ellas.
- [ ] La migración no cambia el esquema ni los permisos.

**Leaderboard**

- [ ] Guardar crea exactamente una fila con el nombre, la puntuación final y `game_id = 'arkanoid'`.
- [ ] El botón está deshabilitado con el nombre vacío y con 0 puntos.
- [ ] Mientras guarda se ve `GUARDANDO…`, y pulsar repetidamente no crea más filas.
- [ ] Sin conexión aparece el error y, al recuperarla, el mismo botón guarda.
- [ ] "JUGAR DE NUEVO" durante un guardado deja la partida siguiente sin estado de guardado ni error.
- [ ] `/juegos/arkanoid` muestra como máximo 10 puntuaciones, de mayor a menor, sin recargar el navegador tras guardar.
- [ ] `/salon` muestra la pestaña `ARKANOID` después de `TETRIS`, con sus puntuaciones, podio y "TU MEJOR MARCA".
- [ ] La puntuación guardada aparece en "ÚLTIMAS PUNTUACIONES" del Home.
- [ ] Las filas de prueba se borran y las puntuaciones anteriores siguen intactas.

**Integración**

- [ ] ASTEROIDS y TETRIS se juegan y guardan como antes.
- [ ] Navegar de ARKANOID a otro juego no arrastra puntuación, pausa, modal ni sonido.
- [ ] La consola no muestra errores ni warnings de hydration en una partida con los assets disponibles.
- [ ] `package.json` no suma dependencias.
- [ ] `references/` no tiene cambios hechos por este spec.

---

## Decisions

- **Sí:** `id` `arkanoid`, título `ARKANOID`, categoría `ARCADE` y color `yellow`. El amarillo lo distingue de los otros dos juegos y su botón ya tiene estilo.
- **No:** color `green`. El botón "JUGAR" quedaría con el estilo por defecto.
- **Sí:** saque automático y ángulo fijo. Decisión del usuario por fidelidad.
- **No:** ángulo según el punto de impacto ni saque manual.
- **Sí:** victoria al limpiar el nivel 5, con mensaje en el canvas y modal. El HUD no cubre ese aviso.
- **No:** niveles en bucle ni puntos extra por vidas.
- **No:** selector de nivel en la pausa. Permitiría repetir niveles y falsear el ranking.
- **Sí:** sprites y sonidos originales.
- **No:** botón de silencio. Cambiaría el reproductor común.
- **Sí:** ratón, flechas y `P`.
- **No:** `Escape` para pausar. La pausa queda igual en todos los juegos.
- **Sí:** aviso en táctil. Se reutiliza `needsKeyboard` sin renombrarlo, con un texto propio.
- **No:** arrastrar la pala con el dedo. Va en su propio spec.
- **Sí:** mensajes de carga y error dentro del canvas. No cambia el reproductor común.
- **No:** figuras de respaldo cuando falla el spritesheet.
- **Sí:** migración antes de las pruebas jugando. Sin la fila, la ruta responde 404.
- **No:** cambio temporal en el catálogo para probar sin la fila.
- **Sí:** física por tiempo como el original, con delta máximo de 0,05 s como los otros juegos.
- **Sí:** reutilizar las tablas del SPEC 06 y añadir solo la fila del juego.
- Este spec parte del catálogo actual del código, leído desde la tabla `games` y sin juegos demo. Reemplaza lo que los SPEC 06 y 07 dicen sobre el catálogo solo en `lib/games.ts` y sobre las demos.
- Este spec reemplaza la exclusión de Arkanoid de los SPEC 05 y 07.

---

## Risks

| Riesgo                                                                                    | Mitigación                                                                                                 |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| La migración se aplica directamente al proyecto remoto                                    | Revisar el SQL, pedir confirmación y consultar `get_advisors`.                                             |
| La pestaña `ARKANOID` del Salón aparece antes de probar el juego, también sin su código   | Aceptado por decisión del usuario. Aplicar la migración solo con `build` y `lint` en verde.                |
| El catálogo en caché sigue respondiendo 404 justo después de la migración                 | Esperar cerca de un minuto, o reconstruir si se prueba con `pnpm start`.                                   |
| El catálogo desde la base y la retirada de las demos están sin commitear y sin spec       | Commitearlos antes de ejecutar `/spec-impl`.                                                               |
| Cualquiera puede insertar puntajes falsos con la clave publishable                        | Aceptado desde el SPEC 06.                                                                                 |
| "Mejor global" de muestra no coincide con el ranking real                                 | Aceptado hasta un spec posterior.                                                                          |
| El máximo de 2080 puntos provoca empates                                                  | Aceptado: gana la puntuación más antigua.                                                                  |
| El ángulo fijo da poco control y puede alargar el final de un nivel                       | Se conserva. Una simulación con pala perfecta a 60, 120 y 144 fps limpió los 5 niveles desde 5 posiciones. |
| Un golpe lateral invierte `vy` y la bola puede atravesar la zona de bloques de forma rara | Se conserva el comportamiento original.                                                                    |
| El navegador bloquea el sonido antes de la primera interacción                            | Capturar el rechazo de `play()` y seguir en silencio.                                                      |
| El jugador no puede silenciar el juego desde la plataforma                                | Aceptado hasta un spec de sonido.                                                                          |
| La referencia no documenta la licencia de los sprites ni de los sonidos                   | Confirmar su origen antes de publicar la plataforma.                                                       |

---

## What is **not** in this spec

- Autenticación y protección contra trampas.
- Cambios en el esquema de la base de datos.
- Estadísticas reales de `best` y `plays`.
- Cambios en los demás juegos y en el reproductor común.
- Controles táctiles, gamepad, `Escape` y captura del puntero.
- Selector de nivel, botón de silencio y música.
- Mecánicas nuevas, niveles en bucle y puntos extra.
- Tests automatizados.

Cada uno de esos puntos, si se aborda, va en su propio spec.
