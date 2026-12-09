# SPEC 09 — Controles táctiles para jugar en el móvil

> **Status:** approved
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 08
> **Date:** 2026-12-08 (enmendado el mismo día: mando fijo estilo consola)
> **Objective:** Hacer jugables ASTEROIDS, TETRIS y ARKANOID en móviles y tablets táctiles con mandos en pantalla que pulsan teclas virtuales.

---

## Por qué existe este spec

Hoy los tres juegos tienen `needsKeyboard: true` en `lib/engine/meta.ts`. En un dispositivo táctil (`(hover: none) and (pointer: coarse)`) `GamePlayer` no crea el motor y solo muestra el aviso `touchNotice`. Un jugador de móvil no puede jugar ni entrar en el ranking.

Los motores leen la entrada con `createKeyboard` (`lib/engine/keyboard.ts`) por `event.code`. Si los mandos táctiles "pulsan" esos mismos códigos, los motores apenas cambian. Las reglas de juego quedan idénticas para teclado y táctil, lo que importa porque el leaderboard es compartido.

El contrato es aditivo: un juego sin mandos táctiles declarados sigue mostrando el aviso como hasta ahora. Así VOLTIO (`specs/game-jam/voltio/spec.md`, aprobado y sin implementar) sigue siendo válido sin cambios.

---

## Scope

**In:**

- Tipo `TouchLayout` en `lib/engine/touch.ts` y campo opcional `touch` en `PlayableMeta`.
- Un mando fijo, igual en todos los juegos: cruceta `▲ ◀ ▶ ▼` a la izquierda y botones `B` y `A` a la derecha, siempre en el mismo sitio y orden. Cada juego declara qué botones usa; los demás salen deshabilitados, nunca desaparecen.
- Reparto para `asteroids`, `tetris` y `arkanoid`.
- Bus de teclas virtuales `lib/engine/virtual-keys.ts`, al que se suscribe `createKeyboard`.
- Componente `components/touch-controls.tsx` con botones en pantalla de estilo arcade.
- Un toque mantenido equivale a una tecla mantenida: `keydown` al apoyar el dedo y `keyup` al levantarlo.
- Multitáctil: se pueden mantener varios botones a la vez (p. ej. girar y empujar en ASTEROIDS).
- Sin autorrepetición emulada: en TETRIS un toque mueve una casilla.
- En ASTEROIDS, el botón `A` dispara una vez por toque, igual que la barra espaciadora.
- En ARKANOID, además de los botones, arrastrar el dedo sobre el canvas mueve la pala.
- `GamePlayer` crea el motor en táctil cuando el juego declara `touch`.
- Layout táctil del reproductor que cabe en `100dvh`, en vertical y en horizontal (se oculta el navbar y el pie).
- Los mandos bloquean scroll, zoom, selección de texto y menú contextual.
- Mandos deshabilitados en pausa y tras el fin de la partida; al pausar se sueltan todas las teclas virtuales.
- En táctil la pausa muestra la pista `PULSA REANUDAR` (sin mencionar la tecla P).
- Etiquetas del Detalle: `TECLADO / TÁCTIL` y `TECLADO / RATÓN / TÁCTIL`.
- Documentar el campo `touch` en `.agents/skills/nuevo-juego/plataforma.md`, `.claude/agents/game-jam.md` y `CLAUDE.md`.

**Out of scope (para futuros specs):**

- Portátiles y equipos con pantalla táctil y teclado: se sigue usando la consulta actual.
- Interruptor manual para mostrar u ocultar los mandos.
- Gestos (deslizar, tocar el canvas) en ASTEROIDS y TETRIS.
- Autorrepetición al mantener un botón y autofuego.
- Vibración háptica.
- Pantalla completa y bloqueo de orientación.
- Mandos configurables (tamaño, posición, opacidad).
- Gamepad.
- Mandos táctiles para VOLTIO u otros juegos futuros: los declara cada spec de juego.
- Cambios en las reglas, la puntuación o los skins de los juegos.
- Cambios en Supabase.
- Tests automatizados.

---

## Data model

### Contrato táctil

```ts
// lib/engine/touch.ts — solo tipos y datos, seguro en el servidor
export type TouchButton = {
   code: string; // event.code que pulsa: "ArrowLeft", "Space"…
   ariaLabel: string; // nombre accesible: "Izquierda", "Disparar"
};

// Los seis botones del mando, siempre en este sitio.
export type TouchSlot = 'up' | 'down' | 'left' | 'right' | 'b' | 'a';

// Un hueco sin definir es un botón que el juego no usa: se pinta deshabilitado.
export type TouchLayout = Partial<Record<TouchSlot, TouchButton>>;
```

El texto visible depende del hueco, no del juego: `▲ ▼ ◀ ▶` en la cruceta y `B`, `A` en los botones.

```ts
// lib/engine/meta.ts
export type PlayableMeta = {
   // …campos actuales sin cambios (needsKeyboard y touchNotice incluidos)
   touch?: TouchLayout; // con él, el juego se puede jugar en táctil
};
```

Regla de `GamePlayer`:

| Dispositivo | `touch` declarado | Resultado                      |
| ----------- | ----------------- | ------------------------------ |
| No táctil   | da igual          | motor, sin mandos (como hoy)   |
| Táctil      | sí                | motor + `TouchControls`        |
| Táctil      | no                | aviso `touchNotice`, sin motor |

Es decir: `playable = !meta.needsKeyboard || touch === false || meta.touch !== undefined`.

### Mandos por juego

| Juego       | `up`               | `down`            | `left`           | `right`           | `b` | `a`                     | `controls` del Detalle     |
| ----------- | ------------------ | ----------------- | ---------------- | ----------------- | --- | ----------------------- | -------------------------- |
| `asteroids` | ArrowUp (empujar)  | —                 | ArrowLeft (girar) | ArrowRight (girar) | —   | Space (disparar)        | `TECLADO / TÁCTIL`         |
| `tetris`    | ArrowUp (girar)    | ArrowDown (bajar) | ArrowLeft        | ArrowRight        | —   | Space (soltar)          | `TECLADO / TÁCTIL`         |
| `arkanoid`  | —                  | —                 | ArrowLeft        | ArrowRight        | —   | —                       | `TECLADO / RATÓN / TÁCTIL` |

`—` = botón presente pero deshabilitado. `ariaLabel` en español: `Izquierda`, `Derecha`, `Bajar`, `Empujar`, `Disparar`, `Girar`, `Soltar`; los huecos sin uso se anuncian como `Arriba (sin uso)`, `Abajo (sin uso)`, `B (sin uso)`, etc.

### Teclas virtuales

```ts
// lib/engine/virtual-keys.ts — solo cliente
type VirtualKeyEvent = { type: 'down' | 'up'; code: string };

export function pressVirtualKey(code: string): void; // emite "down"
export function releaseVirtualKey(code: string): void; // emite "up"
export function releaseAllVirtualKeys(): void; // emite "up" de cada código pulsado
export function subscribeVirtualKeys(
   listener: (e: VirtualKeyEvent) => void,
): () => void;
```

- El bus guarda el conjunto de códigos pulsados para que `releaseAllVirtualKeys` sepa cuáles soltar.
- Pulsar un código ya pulsado no emite nada (equivale a la autorrepetición, que no se emula).
- `createKeyboard` se suscribe al crearse y se da de baja en `destroy`.
   - `down` sigue el mismo camino que un `keydown` con `repeat: false`: `justPressed`, `held` y `onKeyDown` si `isCapturing()`.
   - `up` sigue el mismo camino que un `keyup`: `held.delete(code)`.
- La API de `KeyboardState` (`isDown`, `pressed`) no cambia: los motores no se enteran del origen.

### Pista de pausa

En táctil `CrtPause` recibe la constante `TOUCH_PAUSE_HINT = "PULSA REANUDAR"` definida en `components/game-player.tsx`. Fuera de táctil se usa `meta.pauseHint` como hoy.

No hay datos nuevos en `localStorage` ni en Supabase.

---

## UX

### Botones

- Botones grandes (mínimo 56×56 px de área táctil) con el lenguaje visual arcade/CRT del proyecto, diseñados con `/frontend-design`.
- Forma de mando de consola: la cruceta es una sola pieza en cruz con cuatro brazos (cada brazo es un botón) y `B`, `A` son dos pulsadores redondos a la misma altura, `B` a la izquierda de `A`.
- Estado pulsado visible (brillo neón) mientras el dedo está apoyado.
- Estado deshabilitado (atenuado, `disabled`) en pausa, con la partida terminada y siempre en los botones que el juego no usa.
- Cada botón es un `<button type="button">` con `aria-label`.
- Eventos de puntero por botón: `pointerdown` → `setPointerCapture` + `pressVirtualKey`; `pointerup`, `pointercancel` y `lostpointercapture` → `releaseVirtualKey`.
- CSS de los mandos: `touch-action: none`, `user-select: none`, `-webkit-user-select: none`, `-webkit-touch-callout: none`; `contextmenu` cancelado.
- Al desmontarse, `TouchControls` llama a `releaseAllVirtualKeys`.

### Layout táctil

`GamePlayer` añade la clase `is-touch` a `.av-player` cuando el dispositivo es táctil y el juego declara `touch`. Todo el CSS nuevo va bajo `.av-player.is-touch` en `app/globals.css`.

- **Vertical:** HUD compacto arriba, pantalla CRT en el centro y mandos debajo: cruceta a la izquierda y `B`/`A` a la derecha.
- **Horizontal** (`@media (orientation: landscape)`): HUD compacto arriba, y debajo una fila `cruceta | pantalla | B A`.
- El mando ocupa el mismo espacio en los tres juegos.
- El bloque HUD + pantalla + mandos mide como máximo `100dvh`. La pantalla CRT conserva 4:3 y se encoge para que los mandos siempre se vean.
- Se oculta `.crt-bottom` y se reduce el padding de `.crt`.
- HUD compacto: cifras más pequeñas; las acciones (skins, PAUSA, FIN, SALIR) pueden pasar a otra fila.
- `.game-canvas` lleva `touch-action: none` para que tocar la pantalla no haga scroll.

### ARKANOID

- El listener `mousemove` del canvas pasa a `pointermove`, válido para ratón y dedo.
- Se añade `pointerdown` en el canvas que coloca la pala en el punto tocado.
- Mismas condiciones que hoy: spritesheet `ready` y partida en curso sin pausa.
- Con ratón el comportamiento no cambia.

---

## Implementation plan

1. **Contrato y bus.** Crear `lib/engine/touch.ts` con `TouchButton` y `TouchLayout`. Crear `lib/engine/virtual-keys.ts` con el bus. Suscribir `createKeyboard` al bus. Verificación: `pnpm lint` y `pnpm build` pasan; con teclado los tres juegos funcionan igual.
2. **Mandos en `meta.ts`.** Añadir `touch?: TouchLayout` a `PlayableMeta` y los layouts de la tabla de "Mandos por juego". Actualizar `controls` de los tres juegos. Verificación: el Detalle de cada juego muestra la etiqueta nueva; en táctil sigue saliendo el aviso (aún no se usa `touch`).
3. **Componente `TouchControls`.** Crear `components/touch-controls.tsx` (cliente) que recibe `layout: TouchLayout` y `disabled: boolean` y pinta siempre los seis botones (cruceta y `B`/`A`); los huecos sin definir salen deshabilitados. Diseñar los botones con `/frontend-design` y su CSS base en `app/globals.css`. Verificación: `pnpm build` pasa.
4. **Integración en `GamePlayer`.** Nueva regla de `playable`, clase `is-touch`, render de `TouchControls` con `disabled={paused || over}`, `releaseAllVirtualKeys()` al pausar y `TOUCH_PAUSE_HINT` en táctil. Verificación: en Chrome DevTools con emulación de iPhone se juega a ASTEROIDS y TETRIS con los botones.
5. **Layout táctil.** CSS de `.av-player.is-touch` para vertical y horizontal con `100dvh`, HUD compacto, `.crt-bottom` oculto y `touch-action: none` en el canvas. Verificación: en emulación 390×844 y 844×390 todo el reproductor se ve sin scroll.
6. **Arrastre en ARKANOID.** Cambiar `mousemove` por `pointermove` y añadir `pointerdown` en `lib/arkanoid/engine.ts`. Verificación: con el dedo (emulación táctil) la pala sigue al dedo; con ratón sigue al cursor como antes.
7. **Documentación.** Describir el campo opcional `touch` y la regla de `playable` en `.agents/skills/nuevo-juego/plataforma.md`, `.claude/agents/game-jam.md` y la sección "Game platform" de `CLAUDE.md`. Verificación: los tres textos mencionan `touch` y `TouchLayout`.

---

## Acceptance criteria

- [ ] `pnpm lint` y `pnpm build` terminan sin errores.
- [ ] En escritorio con teclado y ratón, ASTEROIDS, TETRIS y ARKANOID se juegan igual que antes y no se ven mandos táctiles.
- [ ] En un móvil táctil (o emulación con `(hover: none) and (pointer: coarse)`) los tres juegos crean el motor y no muestran el aviso `touchNotice`.
- [ ] En táctil los tres juegos muestran el mismo mando, con los seis botones (`▲ ◀ ▶ ▼`, `B`, `A`) en la misma posición y orden; los que el juego no usa están deshabilitados (según la tabla "Mandos por juego") y los usados tienen su `aria-label`.
- [ ] En ASTEROIDS, mantener `◀` gira la nave mientras el dedo esté apoyado y deja de girar al levantarlo.
- [ ] En ASTEROIDS, mantener `▲` y `▶` a la vez empuja y gira a la vez.
- [ ] En ASTEROIDS, mantener `A` dispara una sola bala; hace falta otro toque para la siguiente.
- [ ] En TETRIS, un toque en `◀` mueve la pieza exactamente una casilla aunque el dedo se mantenga.
- [ ] En TETRIS, `▲` rota la pieza una vez por toque y `A` la deja caer del todo.
- [ ] En ARKANOID, `◀` y `▶` mueven la pala mientras se mantienen.
- [ ] En ARKANOID, arrastrar el dedo sobre el canvas mueve la pala bajo el dedo, y tocar un punto la coloca allí.
- [ ] En ARKANOID con ratón, la pala sigue al cursor como antes.
- [ ] Al pulsar PAUSA los mandos se ven deshabilitados y la pantalla dice `EN PAUSA` / `PULSA REANUDAR`.
- [ ] Si se pausa con un botón mantenido, al reanudar nada sigue pulsado.
- [ ] Tras el fin de la partida los mandos están deshabilitados y el modal permite escribir el nombre y guardar.
- [ ] Mantener un botón no abre el menú contextual, no selecciona texto y no hace zoom; tocar mandos o canvas no desplaza la página.
- [ ] En emulación 390×844 (vertical), con el reproductor arriba, HUD, pantalla y mandos se ven enteros sin scroll.
- [ ] En emulación 844×390 (horizontal), la cruceta y `B`/`A` quedan a los lados de la pantalla y todo se ve sin scroll.
- [ ] Cambiar de orientación durante la partida no la reinicia.
- [ ] El Detalle muestra `TECLADO / TÁCTIL` en ASTEROIDS y TETRIS y `TECLADO / RATÓN / TÁCTIL` en ARKANOID.
- [ ] Un juego en `meta.ts` sin `touch` y con `needsKeyboard: true` sigue mostrando su `touchNotice` en táctil.
- [ ] `plataforma.md`, `game-jam.md` y `CLAUDE.md` documentan el campo `touch`.

---

## Decisions

- **Sí:** botones en pantalla. Iguales para los tres juegos, predecibles y verificables.
- **Sí:** un mando fijo estilo consola (cruceta + `B` y `A`) idéntico en todos los juegos. Decisión del usuario: el jugador memoriza un solo mando y nada cambia de sitio entre juegos.
- **No:** botones distintos o reagrupados por juego. Un botón que un juego no usa se deshabilita, no se oculta.
- **No:** gestos sobre el canvas como control principal. Cada juego sería distinto y Asteroids pierde precisión.
- **Sí:** teclas virtuales por `event.code`. Los motores no cambian (salvo el arrastre de ARKANOID) y las reglas siguen siendo las mismas en teclado y táctil.
- **No:** una API de "acciones" nueva. Obligaría a reescribir la entrada de los tres motores.
- **Sí:** bus propio `virtual-keys.ts` al que se suscribe `createKeyboard`.
- **No:** despachar `KeyboardEvent` sintéticos en `window`. Los recibirían también otros listeners (como la tecla P de `GamePlayer`) y es frágil.
- **Sí:** campo `touch` opcional y aditivo. `needsKeyboard` y `touchNotice` se mantienen; VOLTIO y otros juegos sin mandos siguen con el aviso sin tocar sus specs.
- **No:** autorrepetición emulada en TETRIS. Decisión del usuario: un toque, un movimiento. ASTEROIDS y ARKANOID no la necesitan porque usan `isDown`.
- **Sí:** el botón `A` dispara una vez por toque en ASTEROIDS. El ranking es compartido y el autofuego daría ventaja al móvil.
- **Sí:** arrastre de la pala en ARKANOID. Es la forma natural de jugarlo en táctil y reutiliza la lógica del ratón con `pointermove`.
- **Sí:** misma consulta `(hover: none) and (pointer: coarse)`. Los portátiles táctiles quedan fuera por ahora.
- **No:** interruptor de mandos en el HUD. Fuera de alcance mientras no se soporten portátiles táctiles.
- **Sí:** vertical y horizontal, sin bloquear la rotación.
- **Sí:** el reproductor táctil cabe en `100dvh`. Los mandos deben estar siempre visibles.
- **No:** vibración háptica ni pantalla completa. No funcionan en iPhone y no son necesarios para jugar.
- **Sí:** pista de pausa `PULSA REANUDAR` en táctil. La tecla P no existe en un móvil.

---

## Risks

| Riesgo                                                          | Mitigación                                                                                          |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Un dedo se desliza fuera del botón y la tecla queda pulsada     | `setPointerCapture` + soltar en `pointerup`, `pointercancel` y `lostpointercapture`.                |
| Una notificación o cambio de app deja teclas virtuales pulsadas | La pausa automática (`blur`, `visibilitychange`) llama a `releaseAllVirtualKeys`.                   |
| iOS Safari hace zoom con doble toque o abre la lupa al mantener | `touch-action: none`, `-webkit-touch-callout: none` y `user-select: none` en mandos y canvas.       |
| `100dvh` no está en navegadores viejos                          | Valor previo `100vh` en la misma regla; en el peor caso hay algo de scroll.                         |
| En pantallas muy pequeñas la pantalla CRT queda diminuta        | Se acepta; el mínimo objetivo es 360×640.                                                           |
| Un futuro juego declara `touch` con códigos que su motor no lee | `plataforma.md` y `game-jam.md` piden que los `code` del layout coincidan con los que lee el motor. |

---

## What is **not** in this spec

- Soporte para portátiles táctiles con teclado e interruptor de mandos.
- Gestos, autorrepetición, autofuego y vibración.
- Pantalla completa y bloqueo de orientación.
- Mandos configurables y gamepad.
- Mandos para VOLTIO u otros juegos futuros.
- Cambios en reglas, puntuación, skins o Supabase.

Cada uno de ellos, si llega, va en su propio spec.
