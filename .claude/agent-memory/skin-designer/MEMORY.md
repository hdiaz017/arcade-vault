# Memoria de skin-designer

El estado de skins por juego vive en `references/games-with-skin.md`; aquí no se duplica.

## Paletas base compartidas

Definidas con ASTEROIDS (2026-12-08). Reutilizarlas en los siguientes juegos:

- **neon:** fondo `#07040f`; gama = tokens de `app/globals.css`: cian `#00f5ff`, magenta `#ff006e`, amarillo `#f5ff00`, verde `#00ff88`, naranja `rgba(255,138,0,0.9)`, rosa chispa `rgb(255,61,154)`. Glow `shadowBlur` 10 px, solo en elementos principales.
- **retro:** fósforo verde monocromo, fondo `#020a04`; tonos `#c8ffd6` (más claro: textos/power-ups), `#33ff66` (principal), `#1f9f45` (medio, 5,83:1 sobre el fondo). Sin glow, `lineJoin: "miter"`. Si hace falta un 4.º tono oscuro, debe quedar ≥ 3:1 si es elemento de juego.
- Selector: `.btn.skin-opt` en `app/globals.css`, activo relleno cian (`aria-pressed`).

## Aprendizajes

(preferencias del usuario, problemas de rendimiento o contraste encontrados)

- El usuario quiere que el agente escriba el código directamente (no spec), **un juego por ejecución y solo el que él indique**, selector en el reproductor guardado por juego en `localStorage`, y contraste verificado sobre fondo oscuro (≥ 4,5:1 textos, ≥ 3:1 elementos).
- Registro obligatorio en `references/games-with-skin.md` al terminar cada juego.
- `#c8ffd6` y `#33ff66` quedan a solo 1,20:1 entre sí: en retro, si dos elementos usan esos tonos, sepáralos por forma/patrón o usa `#1f9f45` para uno.
- Glow barato: poner `shadowColor/shadowBlur` una vez por grupo en el `draw` del motor (no en cada entidad) y resetear a 0; con glow 0 no se toca el ctx, así `clasico` queda idéntico.
- Los juegos sin skins no reciben `options` ni selector: `GameCanvas` solo pasa `{ skin }` si `meta.skins` es `true`.
- Muchos tipos en retro monocromo (TETRIS, 8 piezas): 2 tonos con ≥ 1,5:1 (`#33ff66`/`#1f9f45`) × patrones de bloque (macizo/hueco/punto/ranura, hueco con el color del pozo). Neon extendido con TETRIS: violeta `#c04dff`, azul `#4d7cff`, naranja sólido `#ff8a00`, blanco lavanda `#e6e9ff` (todos ≥ 5:1).
- Medir también contra el fondo del pozo/zona de juego si es más claro que `bg` (es donde se ven las piezas).
- Sprites (ARKANOID): recolorear con `getImageData` una vez por skin a una rampa sombra/cuerpo/brillo por luminosidad (percentiles 5–95 por zona); `neon` degradado, `retro` 3 pasos + alfa duro. Caché `Map<SkinId, …>` en el cierre del motor. Las sombras de rampa son decorativas; medir el cuerpo. Neon ladrillos gris: `#8a8fb5` (6,46:1).
- Si los elementos son del mismo tipo (ladrillos que valen igual), en retro basta alternar 2 grupos por luminosidad: no hace falta patrón.
- Juegos con zonas de fondo (FROGGER: río, carretera, zonas seguras): medir cada elemento contra la zona donde se pinta y también al jugador contra las plataformas que pisa (tronco, tortuga). Neon: #ff8a00/#c04dff quedan < 3:1 bajo la rana #00ff88; usar #c25500 / #a83cff (≥ 3,3:1 con la rana, ≥ 3,8:1 con el río #061a33).
- Para el jugador en retro sirve el tono más claro (#c8ffd6) con plataformas en #1f9f45 (3,07:1).
- Puede haber otro skin-designer en paralelo con otro juego: releer `meta.ts`/`games-with-skin.md`/MEMORY justo antes y hacer ediciones pequeñas.
