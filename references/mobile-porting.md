# Juegos portados a móvil

> Registro mantenido por el agente `mobile-porter` (`.claude/agents/mobile-porter.md`). Indica qué juegos de Arcade Vault son jugables en táctil con el mando fijo del SPEC 09 (`touch` declarado en `lib/engine/meta.ts`) y cuáles faltan. El agente trabaja **un juego nuevo por ejecución**, el que indique el usuario, y actualiza este archivo al terminar.

## Resumen

Estados: `pendiente → en curso → completo | bloqueado` (bloqueado = necesita un spec). Debe coincidir con `meta.touch`.

| Id | Juego | `meta.touch` | Estado | Fecha |
| --- | --- | --- | --- | --- |
| asteroids | ASTEROIDS | ✅ | completo | 2026-12-08 (SPEC 09) |
| tetris | TETRIS | ✅ | completo | 2026-12-08 (SPEC 09) |
| arkanoid | ARKANOID | ✅ | completo | 2026-12-08 (SPEC 09) |
| frogger | FROGGER | ✅ | completo | 2026-12-09 |

## Detalle por juego

(una entrada por juego portado por el agente, con este formato)

<!--
### <id> — <TÍTULO>
- **Fecha:** AAAA-MM-DD
- **Mapeo:** `up` … · `down` … · `left` … · `right` … · `b` … · `a` …
- **Tipo de cada acción:** mantenida (`isDown`) / un toque (`pressed`)
- **Puntero:** sí/no (`pointermove` + `pointerdown`)
- **Archivos tocados:** …
- **Notas:** decisiones, acciones que no cupieron, canvas no 4:3…
-->

### frogger — FROGGER
- **Fecha:** 2026-12-09
- **Mapeo:** `up` ArrowUp (Saltar arriba) · `down` ArrowDown (Saltar abajo) · `left` ArrowLeft (Saltar a la izquierda) · `right` ArrowRight (Saltar a la derecha) · `b` sin uso · `a` sin uso
- **Tipo de cada acción:** las cuatro direcciones son un toque (`pressed`): un salto por pulsación; el motor guarda la última dirección pedida mientras la rana salta. Mantener no repite el salto (sin autorrepetición).
- **Puntero:** no
- **Archivos tocados:** `lib/engine/meta.ts` (`touch` y `controls: "TECLADO / TÁCTIL"`)
- **Notas:** el motor ya leía la entrada con `createKeyboard`, así que no se tocó `lib/frogger/`. El canvas es 640×560 (8:7), no 4:3 como el resto; se muestra igual que en escritorio dentro de la pantalla 4:3 del mando. Se deja constancia por si hay que ajustar el layout en un spec aparte.
