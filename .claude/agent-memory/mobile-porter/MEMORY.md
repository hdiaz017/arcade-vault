# Memoria de mobile-porter

El estado de portado por juego vive en `references/mobile-porting.md`; aquí no se duplica.

## Convenciones de mapeo (SPEC 09)

- Cruceta = dirección; `a` = acción principal (disparar, soltar); `b` = secundaria. Misma intención, mismo hueco entre juegos.
- ASTEROIDS: ▲ empujar, ◀▶ girar, A disparar. TETRIS: ▲ girar, ▼ bajar, ◀▶ mover, A soltar. ARKANOID: ◀▶ + arrastrar el canvas.
- Juegos de movimiento por celdas (FROGGER): cruceta completa con `pressed`, `a`/`b` sin uso. Los juegos game-jam pueden traer canvas no 4:3 (FROGGER 640×560): repórtalo, no toques el layout.
- Si el motor ya usa `createKeyboard`, el porte es solo `meta.ts` (touch + `controls`).
- Sin autorrepetición ni autofuego: el leaderboard es compartido.

## Aprendizajes

- El usuario quiere este agente **solo para juegos nuevos** (los que salen de `/nuevo-juego` o `game-jam`), un juego por ejecución. No es una revisión general del responsive del sitio.
