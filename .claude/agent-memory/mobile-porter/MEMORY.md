# Memoria de mobile-porter

El estado de portado por juego vive en `references/mobile-porting.md`; aquí no se duplica.

## Convenciones de mapeo (SPEC 09)

- Cruceta = dirección; `a` = acción principal (disparar, soltar); `b` = secundaria. Misma intención, mismo hueco entre juegos.
- ASTEROIDS: ▲ empujar, ◀▶ girar, A disparar. TETRIS: ▲ girar, ▼ bajar, ◀▶ mover, A soltar. ARKANOID: ◀▶ + arrastrar el canvas.
- Sin autorrepetición ni autofuego: el leaderboard es compartido.

## Aprendizajes

- El usuario quiere este agente **solo para juegos nuevos** (los que salen de `/nuevo-juego` o `game-jam`), un juego por ejecución. No es una revisión general del responsive del sitio.
