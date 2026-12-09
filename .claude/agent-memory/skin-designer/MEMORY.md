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
