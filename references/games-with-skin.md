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
| tetris | TETRIS | ✅ | ✅ | ✅ | completo | 2026-12-08 |
| arkanoid | ARKANOID | ✅ | ✅ | ✅ | completo | 2026-12-08 |
| frogger | FROGGER | ✅ | ✅ | ✅ | completo | 2026-12-09 |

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

### arkanoid — ARKANOID

- **Fecha:** 2026-12-08
- **Archivos:** `lib/arkanoid/skins.ts` (nuevo, paletas y rampas de recoloreado), `lib/arkanoid/sprites.ts` (`recolorSpritesheet`: copia offscreen del spritesheet con pala, bola, ladrillos y explosiones recoloreados), `lib/arkanoid/engine.ts` (`options.skin`, `setSkin`, caché `Map<SkinId, …>` de spritesheets por skin que se vacía en `destroy`), `lib/arkanoid/draw.ts` (paleta por parámetro, glow de pala y bola), `lib/arkanoid/constants.ts` (se quitan los `COLOR_*`), `lib/engine/meta.ts` (`skins: true`).
- **Paletas:** los sprites se recolorean por luminosidad con una rampa sombra / cuerpo / brillo (`neon`: degradado continuo; `retro`: 3 tonos sin mezcla y alfa duro). Abajo, el cuerpo de cada rampa (sombra · brillo entre paréntesis).
  | Elemento | clasico | neon | retro |
  | --- | --- | --- | --- |
  | Fondo | #000 | #07040f | #020a04 |
  | Textos del canvas (carga, error, victoria) | #fff | #00f5ff | #c8ffd6 |
  | Velo de victoria | rgba(0,0,0,0.6) | rgba(7,4,15,0.6) | rgba(2,10,4,0.6) |
  | Ladrillo `red` (sprite rojo) | sprite original | #ff006e (#5c0028 · #ff7ab3) | #33ff66 (#1f9f45 · #c8ffd6) |
  | Ladrillo `cyan` (sprite verde azulado) | sprite original | #00ff88 (#005c32 · #9dffd0) | #33ff66 (A) |
  | Ladrillo `green` (sprite azul) | sprite original | #00f5ff (#005a5e · #a6fcff) | #1f9f45 (#0e5223 · #33ff66) |
  | Ladrillo `magenta` (sprite violeta) | sprite original | #c04dff (#3f1466 · #dcb0ff) | #1f9f45 (B) |
  | Ladrillo `yellow` | sprite original | #f5ff00 (#5a5e00 · #fbffa6) | #1f9f45 (B) |
  | Ladrillo `hotpink` (sprite naranja) | sprite original | #ff8a00 (#5e3300 · #ffc680) | #33ff66 (A) |
  | Ladrillo `gray` | sprite original | #8a8fb5 (#2a2d45 · #e6e9ff) | #1f9f45 (B) |
  | Pala | sprite original | #00f5ff (#006a70 · #e6fdff) | #33ff66 (A) |
  | Bola | sprite original | #e6e9ff (#4a4f70 · #ffffff) | #c8ffd6 (#33ff66 · #c8ffd6) |
  | Glow (`shadowBlur`) | 0 | 10 px en pala (#00f5ff) y bola (#e6e9ff) | 0 |
- **Contraste:** mínimo en textos 15,01:1 (neon, #00f5ff); en elementos 5,30:1 (neon, ladrillo rojo #ff006e; violeta #c04dff 5,56:1). Retro: grupo B #1f9f45 5,83:1. Sombras de las rampas (biseles y bordes del sprite, 1,44–3,19:1) y explosiones: decorativo. `clasico`: texto #fff 21:1, sin avisos.
- **Notas:** `clasico` usa el spritesheet original sin procesar y los mismos colores de antes. El recoloreado se hace una vez por skin con `getImageData` (normaliza la luminosidad de cada fila entre los percentiles 5 y 95) y se cachea en el cierre del motor; si falla el acceso a píxeles se usa el original. Todos los ladrillos valen lo mismo, así que en `retro` las filas se separan solo en dos grupos alternos por luminosidad (A #33ff66 / B #1f9f45, 2,56:1); en el nivel 3 las dos mitades del damero (`yellow`, `magenta`) caen en el mismo grupo. Bola y pala retro a 1,20:1 entre sí, distinguidas por forma. Sin glow en ladrillos ni explosiones. `setSkin` repinta si el bucle no corre (pausa, fin, carga o error).

### tetris — TETRIS

- **Fecha:** 2026-12-08
- **Archivos:** `lib/tetris/skins.ts` (nuevo, paletas y patrones de bloque), `lib/tetris/draw.ts` (`draw(ctx, scene, palette)`, patrones, glow solo en la pieza que cae y la siguiente), `lib/tetris/engine.ts` (paleta en el cierre del motor, `options.skin`, `setSkin`), `lib/tetris/constants.ts` (se quitan `PIECE_COLORS` y `COLOR_*`; medidas de los huecos de patrón), `lib/engine/meta.ts` (`skins: true`).
- **Paletas:**
  | Elemento | clasico | neon | retro |
  | --- | --- | --- | --- |
  | Fondo | #0f0f17 | #07040f | #020a04 |
  | Pozo y recuadro "SIGUIENTE" | #1a1a25 | #0e0a1f | #04140a |
  | Borde | #2a2a3a | #2e2457 | #1f9f45 |
  | Rejilla | #22222e | #181230 | #0a2412 |
  | Brillo superior del bloque | rgba(255,255,255,0.12) | rgba(255,255,255,0.18) | sin brillo |
  | Textos "SIGUIENTE"/"CONTROLES" | #555570 | #ff006e | #1f9f45 |
  | Lista de controles | #888 | #8a8fb5 | #33ff66 |
  | I | #4dd0e1 | #00f5ff | #33ff66 macizo |
  | O | #ffd54f | #f5ff00 | #1f9f45 macizo |
  | T | #ba68c8 | #c04dff | #33ff66 hueco |
  | S | #81c784 | #00ff88 | #1f9f45 hueco |
  | Z | #e57373 | #ff006e | #33ff66 punto |
  | J | #90caf9 | #4d7cff | #1f9f45 punto |
  | L | #ffb74d | #ff8a00 | #33ff66 ranura |
  | Tuerca | #9e9e9e | #e6e9ff | #1f9f45 ranura |
  | Glow (`shadowBlur`) | 0 | 10 px (pieza que cae y siguiente) | 0 |
- **Contraste:** mínimo en textos 5,06:1 (neon, #ff006e sobre el pozo; 5,30:1 sobre el fondo); en elementos 5,06:1 (neon, Z #ff006e sobre el pozo). Retro: tono oscuro #1f9f45 5,50:1 sobre el pozo. Rejilla, bordes y pieza fantasma (alfa 0,2): decorativo.
- **Notas:** aviso de `clasico` (no se cambia): las etiquetas "SIGUIENTE"/"CONTROLES" #555570 quedan a 2,65:1 sobre el fondo (< 4,5:1). En `retro` los 8 tipos se distinguen por 2 tonos (#33ff66 / #1f9f45, 2,56:1) × 4 patrones (macizo, hueco, punto, ranura; los huecos usan el color del pozo); no se usa #c8ffd6 porque quedaría a 1,20:1 de #33ff66. En `neon` I (#00f5ff) y S (#00ff88) tienen luminancia casi igual (1,01:1) pero tono distinto, igual que en `clasico`. Los bloques fijados no llevan glow (blur por celda caro); `shadowBlur` se resetea a 0 tras cada pieza. `setSkin` en pausa repinta un frame.

### frogger — FROGGER

- **Fecha:** 2026-12-09
- **Archivos:** `lib/frogger/skins.ts` (nuevo, paletas), `lib/frogger/draw.ts` (paleta por parámetro en todas las funciones, sin el objeto `COLOR` ni literales; glow en la rana y en la carrocería de los vehículos), `lib/frogger/engine.ts` (paleta en el cierre del motor, `options.skin`, `setSkin`), `lib/engine/meta.ts` (`skins: true`).
- **Paletas:**
  | Elemento | clasico | neon | retro |
  | --- | --- | --- | --- |
  | Fondo | #000 | #07040f | #020a04 |
  | Muro de metas | #1b5e20 | #1a0b2e | #0a2412 |
  | Interior de las bocas | #0d3b13 | #07040f | #020a04 |
  | Marco de las bocas | #ffd54f | #f5ff00 | #33ff66 |
  | Río | #0b2a5e | #061a33 | #04140a |
  | Oleaje | #14408a | #0d3a66 | #0a2412 |
  | Zonas seguras | #1b5e20 | #0e0a1f | #0a2412 |
  | Borde de zona segura | #2e7d32 | #00ff88 | #1f9f45 |
  | Carretera | #111111 | #0e0a1f | #020a04 |
  | Líneas de carril | #3a3a3a | #2e2457 | #0a2412 |
  | Rana (cuerpo y vidas) | #76ff03 | #00ff88 | #c8ffd6 |
  | Patas de la rana | #33a000 | #00b862 | #33ff66 |
  | Ojo / pupila | #ffffff / #000000 | #e6e9ff / #07040f | #020a04 / #c8ffd6 |
  | Coches (3, alternos) | #e53935 · #fdd835 · #1e88e5 | #ff006e · #f5ff00 · #00f5ff | #33ff66 · #1f9f45 · #33ff66 |
  | Parabrisas | rgba(255,255,255,0.35) | rgba(255,255,255,0.4) | #020a04 |
  | Ruedas | #000000 | #07040f | #0a2412 |
  | Camión / cabina | #9e9e9e / #d32f2f | #8a8fb5 / #ff006e | #1f9f45 / #33ff66 |
  | Tronco / vetas | #8d5a2b / #5d3a1a | #c25500 / #4a1f00 | #1f9f45 / #04140a |
  | Tortuga / caparazón | #43a047 / #2e7d32 | #a83cff / #3f1466 | #1f9f45 / #04140a |
  | Tortuga sumergida (aro) | rgba(67,160,71,0.45) | rgba(168,60,255,0.45) | #0e5223 |
  | Texto HUD (canvas) | #ffffff | #00f5ff | #c8ffd6 |
  | Barra de tiempo (>50 % / >25 % / resto) | #66bb6a / #fdd835 / #e53935 | #00ff88 / #f5ff00 / #ff006e | #33ff66 / #1f9f45 / #c8ffd6 |
  | Glow (`shadowBlur`) | 0 | 10 px (rana y carrocería de vehículos) | 0 |
- **Contraste** (medido sobre la zona donde se dibuja cada elemento, no solo sobre el fondo): mínimo en textos 13,71:1 (neon, HUD #00f5ff sobre el muro #1a0b2e); en elementos 3,29:1 (neon, rana sobre tortuga #a83cff); tronco neon #c25500 3,82:1 sobre el río y tortuga #a83cff 3,95:1. Retro: rana sobre tronco/tortuga #1f9f45 3,07:1; barra de tiempo media #1f9f45 4,79:1 sobre la zona segura. Oleaje, líneas de carril, ruedas, bordes de zona segura y aro de la tortuga sumergida: decorativo.
- **Notas:** `clasico` reproduce exactamente los colores anteriores (comprobado contra el `git diff`); con glow 0 no se toca `shadowBlur`. Avisos de `clasico` (no se cambian): rana sobre tortuga 2,53:1, tronco sobre el río 2,41:1, aro de tortuga sumergida 1,89:1 y barra de tiempo baja #e53935 sobre la zona segura 1,86:1. En `neon` el tronco y la tortuga se oscurecieron (de #ff8a00 / #c04dff a #c25500 / #a83cff) para que la rana encima quede ≥ 3:1. En `retro` la rana es el tono más claro; con los coches #33ff66 queda a 1,20:1, pero se distingue por forma y tocarlos es morir. Glow solo en la carrocería (ruedas y parabrisas sin él, ≈ 15 vehículos por frame), nunca en troncos ni tortugas; `shadowBlur` se resetea a 0 tras cada uso. `setSkin` repinta si el bucle está parado (pausa o fin).
