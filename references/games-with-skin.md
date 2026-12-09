# Juegos con skins

> Registro mantenido por el agente `skin-designer` (`.claude/agents/skin-designer.md`). Indica qué juegos de Arcade Vault ya tienen los tres skins obligatorios — `clasico` (por defecto), `neon` y `retro` — y cuáles faltan. El agente trabaja **un juego por ejecución**, el que indique el usuario, y actualiza este archivo al terminar.

## Infraestructura de skins

| Pieza | Estado | Fecha |
| --- | --- | --- |
| `lib/engine/skins.ts` (`SkinId`, `DEFAULT_SKIN`, etiquetas) | hecho | 2026-12-08 |
| `GameHandle.setSkin` / `options.skin` en `lib/engine/types.ts` | hecho | 2026-12-08 |
| `skins` en `lib/engine/meta.ts` | hecho | 2026-12-08 |
| `lib/skin-preference.ts` (`localStorage` `av_skin_<gameId>`) | hecho | 2026-12-08 |
| Selector CLÁSICO / NEÓN / RETRO en el reproductor | hecho | 2026-12-08 |

## Resumen

Estados: `pendiente → en curso → completo`. ✅ hecho, ❌ falta.

| Id | Juego | clasico | neon | retro | Estado | Fecha |
| --- | --- | --- | --- | --- | --- | --- |
| asteroids | ASTEROIDS | ✅ | ✅ | ✅ | completo | 2026-12-08 |
| tetris | TETRIS | ❌ | ❌ | ❌ | pendiente | — |
| arkanoid | ARKANOID | ❌ | ❌ | ❌ | pendiente | — |

## Detalle por juego

(una entrada por juego con skins, con este formato)

<!--
### <id> — <TÍTULO>

- **Fecha:** AAAA-MM-DD
- **Archivos:** `lib/<id>/skins.ts`, …
- **Paletas:**
  | Elemento | clasico | neon | retro |
  | --- | --- | --- | --- |
  | Fondo | #… | #… | #… |
- **Contraste:** mínimo en textos X:1, en elementos Y:1 (skin y elemento más justo).
- **Notas:** decisiones, avisos de `clasico` que no cumplen contraste, cachés de sprites…
-->

### asteroids — ASTEROIDS

- **Fecha:** 2026-12-08
- **Archivos:** `lib/asteroids/skins.ts` (nuevo, paletas), `lib/asteroids/engine.ts` (paleta en el cierre del motor, `options.skin`, `setSkin`, glow por grupo), `lib/asteroids/entities.ts` (`draw(ctx, palette)`), `lib/asteroids/constants.ts` (se quitan los `COLOR_*`), `lib/engine/meta.ts` (`skins: true`).
- **Paletas:**
  | Elemento | clasico | neon | retro |
  | --- | --- | --- | --- |
  | Fondo | #000 | #07040f | #020a04 |
  | Nave | #fff | #00f5ff | #33ff66 |
  | Llama del propulsor | rgba(255, 130, 0, 0.85) | rgba(255, 138, 0, 0.9) | #1f9f45 |
  | Balas | #fff | #f5ff00 | #33ff66 |
  | Asteroides | #fff | #ff006e | #1f9f45 |
  | Power-up (rombo y "3x") | #0ff | #00ff88 | #c8ffd6 |
  | Texto "3x N.Ns" (canvas) | #0ff | #00ff88 | #c8ffd6 |
  | Partículas (rgb + alfa variable) | 255,255,255 | 255,61,154 | 51,255,102 |
  | Glow (`shadowBlur`) | 0 | 10 px (nave, asteroides, balas, power-up) | 0 |
  | Uniones de línea | round | round | miter |
- **Contraste:** mínimo en textos 15,15:1 (neon, #00ff88); en elementos 5,30:1 (neon, asteroides #ff006e). Retro: asteroides #1f9f45 5,83:1 y llama 5,83:1. Partículas: decorativo (se desvanecen con alfa).
- **Notas:** `clasico` reproduce exactamente los colores anteriores (todos cumplen, sin avisos). En `retro` la nave (#33ff66) y el asteroide (#1f9f45) están a 2,56:1 entre sí; asteroide y power-up a 3,07:1; nave y power-up a 1,20:1, distinguidos por forma (rombo pulsante con "3x"). En `neon` las partículas no llevan glow y `shadowBlur` se resetea a 0 tras dibujar la escena. `setSkin` en pausa repinta un frame.
