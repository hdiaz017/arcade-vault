# Cómo entra un juego en Arcade Vault

Contrato de integración que el spec de cada juego debe cumplir. Describe el código tal como lo dejaron los SPEC 05 y 06: **comprueba siempre el estado actual**, porque cada juego añadido puede haberlo cambiado.

---

## 1. Base común

En su origen, la integración está atada a Asteroids: `AsteroidsPlayer`, `AsteroidsCanvas` y comprobaciones `id === "asteroids"` en las páginas. El SPEC 05 dejó anotado que un registro de motores se justificaría con el segundo juego.

**¿Existe ya?** Existe si están `lib/engine/registry.ts` y `components/game-player.tsx` y las páginas no comparan `id === "asteroids"`.

- Si existe: el spec solo añade el juego. Lee la base real y usa sus nombres, no los de esta tabla.
- Si no existe: el spec la incluye como primeros pasos del plan, antes de tocar el juego nuevo.
- Si existe a medias: el spec dice qué falta.

| Destino                       | Sale de                                       | Cambios                                                                                  |
| ----------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `lib/engine/types.ts`         | `lib/asteroids/types.ts`                      | Contrato genérico (abajo)                                                                |
| `lib/engine/keyboard.ts`      | `lib/asteroids/input.ts`                      | Solo se mueve                                                                            |
| `lib/engine/meta.ts`          | Constantes sueltas del reproductor y el Detalle | Datos puros por `id`, importables desde servidor; no importa motores                    |
| `lib/engine/registry.ts`      | `app/juegos/[id]/jugar/page.tsx`              | `id` → `CreateGame`; solo lo importa código cliente                                      |
| `components/game-canvas.tsx`  | `components/asteroids-canvas.tsx`             | Recibe `createGame` y el título para el `aria-label`                                     |
| `components/game-player.tsx`  | `components/asteroids-player.tsx`             | Toma motor y datos por `gameId`; conserva guardado con `saveScore`, pausa y aviso táctil |
| `components/player-hud.tsx`   | Actual                                        | `lives: number \| null` (`null` oculta el bloque) y estadística extra opcional            |
| `app/juegos/[id]/jugar/page.tsx` | Actual                                     | Monta `<GamePlayer key={game.id} …/>`; un id fuera del catálogo responde 404            |
| `app/juegos/[id]/page.tsx`    | Actual                                        | La etiqueta de controles sale de `meta.ts`; sin dato, `TECLADO / TÁCTIL`                 |
| `app/globals.css`             | `.game-canvas`                                | `object-fit: contain`, para juegos que no sean 4:3                                       |

El `key={game.id}` evita que el estado de una partida pase de un juego a otro al navegar.

Contrato genérico:

```ts
export type GameSnapshot = {
  score: number;
  level: number;
  lives: number | null; // null: el juego no tiene vidas
  extra?: { label: string; value: string }; // p. ej. líneas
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

export type CreateGame = (canvas: HTMLCanvasElement, callbacks: GameCallbacks) => GameHandle;
```

```ts
export type PlayableMeta = {
  controls: string; // etiqueta del Detalle, p. ej. "TECLADO"
  initial: GameSnapshot; // HUD antes de que el motor envíe datos
  pauseHint: string; // texto bajo "EN PAUSA"
  needsKeyboard: boolean; // en táctil y sin `touch`: aviso y no se crea el motor
  touchNotice: string;
  touch?: TouchLayout; // con él, el juego se puede jugar en táctil
};
```

```ts
// lib/engine/touch.ts
export type TouchButton = { code: string; ariaLabel: string }; // code = event.code que pulsa
export type TouchSlot = 'up' | 'down' | 'left' | 'right' | 'b' | 'a';
export type TouchLayout = Partial<Record<TouchSlot, TouchButton>>;
```

**Mando táctil.** Es fijo y el mismo en todos los juegos: cruceta (`up`, `left`, `right`, `down`) a la izquierda y botones `B` y `A` a la derecha. El juego solo declara qué hueco pulsa qué tecla; los huecos que no define salen deshabilitados, nunca desaparecen. Los `code` deben coincidir con los que lee el motor (`createKeyboard` recibe las teclas virtuales del mando, así que el motor no cambia). Si el juego usa el puntero del canvas (como el arrastre de la pala en ARKANOID), usa `pointermove`/`pointerdown`, no `mousemove`.

**Criterio obligatorio del refactor:** ASTEROIDS cumple los criterios de los SPEC 05 y 06 igual que antes. El spec lo incluye en sus criterios de aceptación.

---

## 2. Lo que aporta cada juego

| Archivo                     | Contenido                                                                    |
| --------------------------- | ---------------------------------------------------------------------------- |
| `lib/<id>/constants.ts`     | Resolución, valores numéricos y colores                                      |
| `lib/<id>/entities.ts`      | Objetos del juego (si los hay)                                               |
| `lib/<id>/engine.ts`        | Estado, `update`, `draw`, bucle y `create<Juego>Game(canvas, callbacks)`     |
| `lib/<id>/…`                | Utilidades o entrada propias (ratón), solo si hacen falta                    |
| `lib/games.ts`              | Ficha `Game` al final de `GAMES`                                             |
| `app/globals.css`           | `.cover-<id>` si es entrada nueva                                            |
| `lib/engine/meta.ts`        | Alta del juego                                                               |
| `lib/engine/registry.ts`    | Alta del motor                                                               |
| `public/games/<id>/`        | Imágenes y audio copiados de la referencia, si entran                        |
| `supabase/migrations/…`     | Registro en la tabla `games` (ver `supabase.md`)                             |

- El `id` es un slug en minúsculas. Es el mismo en catálogo, ruta, carpeta, `meta.ts`, `registry.ts` y tabla `games`. No uses `engine`, `scores` ni `supabase`: ya son carpetas de `lib/`.
- El catálogo visible lo arma `lib/catalog.ts`: juegos de la tabla `games`, en orden de alta, que tengan ficha y motor. Sin la fila en la base, el juego no aparece (la caché tarda alrededor de un minuto en renovarse).
- El Home muestra los 6 primeros del catálogo. Ya no hay juegos demo.
- `best` y `plays` del catálogo son valores de muestra; solo el ranking es real.
- No se crea otra abstracción mientras un juego no la necesite.
- **Skins:** todo juego nace con al menos tres skins, `clasico` (por defecto), `neon` y `retro`, todos con fondo oscuro y contraste ≥ 4,5:1 en textos y ≥ 3:1 en elementos de juego. Si ya existe el contrato de skins (`lib/engine/skins.ts`, `GameHandle.setSkin`), el spec añade `lib/<id>/skins.ts` con las tres paletas en hex, el motor implementa `setSkin` y la entrada de `meta.ts` lleva `skins: true`. Si no existe, el juego se crea sin skins y luego se le aplican con el agente `skin-designer` (`.claude/agents/skin-designer.md`), que define el contrato y registra cada juego en `references/games-with-skin.md`.

---

## 3. Invariantes del motor y del reproductor

El spec las recoge en convenciones o criterios.

**Motor**

- No importa React ni Next y no tiene estado mutable a nivel de módulo.
- Entidades y funciones reciben el contexto 2D y la entrada por parámetro.
- `onChange` se llama al crear y al reiniciar, y después solo cuando cambia el snapshot (incluido `extra`).
- `onGameOver` se llama una sola vez por partida.
- `end()` deja la partida terminada y llama a `onGameOver`; perder la partida desemboca en el mismo flujo.
- Terminada la partida, la entrada se ignora.
- El delta de tiempo se limita y al reanudar no se acumula el tiempo en pausa.
- `destroy()` cancela el frame, quita todos los listeners, limpia temporizadores y detiene el audio. Debe ser seguro llamarlo antes de que terminen de cargar los assets.
- El canvas no dibuja puntuación, vidas, nivel ni "GAME OVER": eso es del HUD y del modal. Lo que el HUD no cubra puede dibujarse dentro.

**Entrada**

- Teclas por `event.code`.
- `preventDefault()` en las teclas que desplazan la página solo con la partida en curso y sin pausa.
- Se ignoran las teclas cuyo destino es un `input` o `textarea`.
- Al pausar o perder el foco se vacían las teclas mantenidas.

**Reproductor**

- Pausa con el botón, con la tecla `P` y automática al ocultar la pestaña o perder el foco la ventana. Si el juego usa `P` para otra cosa, se pregunta.
- Tras pulsar un botón del HUD se le quita el foco.
- Con `cacheComponents`, `<Activity>` oculta las páginas en vez de desmontarlas: pausa, modal y estado de guardado se reinician cada vez que se crea o reinicia la partida.
- Los callbacks van en una ref para que el motor se cree una sola vez por montaje.
- Una respuesta de guardado de una partida anterior se descarta.
- En táctil, si el juego necesita teclado y no declara `touch`: aviso y no se crea el motor. Con `touch` se crea el motor y se muestra el mando; la pista de pausa pasa a `PULSA REANUDAR`.
- Con `touch`, `playable = !needsKeyboard || touch === false || meta.touch !== undefined`. Las teclas virtuales se sueltan al pausar y al terminar la partida.

---

## 4. Trampas al portar

| En la referencia                                   | En la plataforma                                                                                                                    |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Variables globales y `getElementById`              | Estado dentro de `create<Juego>Game`; el canvas llega por parámetro                                                                  |
| Listeners en `document` o `window` sin quitar      | Registrados con `AbortController` y retirados en `destroy`                                                                          |
| HUD, overlays y botones en HTML                    | `Hud`, `CrtPause` y `GameOverModal` de React; lo que no encaje se decide en el spec                                                 |
| Varios canvas (p. ej. "siguiente pieza")           | Un solo canvas: el elemento extra se dibuja dentro, ampliando la resolución lógica                                                  |
| Canvas que no es 4:3                               | `object-fit: contain`, o centrar el tablero en un lienzo 4:3; se decide en el spec                                                  |
| Ratón sobre el canvas                              | Convertir coordenadas con `getBoundingClientRect`, descontando escala y franjas de `object-fit`                                     |
| `Audio` e `Image` con rutas relativas              | Rutas `/games/<id>/…`; carga asíncrona; no sonar en pausa ni tras `destroy`; capturar el rechazo de `play()` por autoplay bloqueado |
| Scripts que comparten globales (`levels.js`, etc.) | Módulos TypeScript con `import` y `export`                                                                                          |
| Física por frame y no por tiempo                   | Conservar el comportamiento original y anotarlo como riesgo, salvo que el usuario decida cambiarlo                                  |
| `setInterval` o `setTimeout` para reglas           | Llevarlos al `update` por delta para que la pausa los detenga                                                                       |
| Pausa propia, selector de nivel, tema claro/oscuro | Decidir si entran; la plataforma ya tiene su pausa y su estilo                                                                      |
| `localStorage`                                     | No se porta salvo decisión explícita                                                                                                |

---

## 5. Antes de implementar

El plan del spec empieza exigiendo:

- leer en `node_modules/next/dist/docs/01-app` las guías `01-getting-started/05-server-and-client-components.md` y `02-guides/preserving-ui-state.md` (y `03-api-reference/03-file-conventions/public-folder.md` si hay assets), como pide `AGENTS.md`;
- aplicar `/frontend-design` según `CLAUDE.md`, respetando el estilo actual y, al portar, la fidelidad al original.
