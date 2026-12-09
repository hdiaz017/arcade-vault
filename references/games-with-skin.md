# Juegos con skins

> Registro mantenido por el agente `skin-designer` (`.claude/agents/skin-designer.md`). Indica qué juegos de Arcade Vault ya tienen los tres skins obligatorios — `clasico` (por defecto), `neon` y `retro` — y cuáles faltan. El agente trabaja **un juego por ejecución**, el que indique el usuario, y actualiza este archivo al terminar.

## Infraestructura de skins

| Pieza | Estado | Fecha |
| --- | --- | --- |
| `lib/engine/skins.ts` (`SkinId`, `DEFAULT_SKIN`, etiquetas) | pendiente | — |
| `GameHandle.setSkin` / `options.skin` en `lib/engine/types.ts` | pendiente | — |
| `skins` en `lib/engine/meta.ts` | pendiente | — |
| `lib/skin-preference.ts` (`localStorage` `av_skin_<gameId>`) | pendiente | — |
| Selector CLÁSICO / NEÓN / RETRO en el reproductor | pendiente | — |

## Resumen

Estados: `pendiente → en curso → completo`. ✅ hecho, ❌ falta.

| Id | Juego | clasico | neon | retro | Estado | Fecha |
| --- | --- | --- | --- | --- | --- | --- |
| asteroids | ASTEROIDS | ❌ | ❌ | ❌ | pendiente | — |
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
