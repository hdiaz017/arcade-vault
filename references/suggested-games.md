# Juegos sugeridos

> Registro mantenido por el agente `game-planner` (`.claude/agents/game-planner.md`). Recoge los juegos de Arcade Vault y cada juego que el agente propone, con su estado, para no repetir sugerencias.

## Resumen

| Id | Juego | Categoría | Color | Estado | Fecha | Spec |
| --- | --- | --- | --- | --- | --- | --- |
| asteroids | ASTEROIDS | SHOOTER | cyan | implementado | — | `specs/05-juego-asteroids.md` |
| tetris | TETRIS | PUZZLE | magenta | implementado | — | `specs/07-juego-tetris.md` |
| arkanoid | ARKANOID | ARCADE | yellow | implementado | — | `specs/08-juego-arkanoid.md` |

Estados: `sugerido` → `elegido` → `spec` → `implementado`, o `descartado`.

## Huecos del catálogo

- **Categoría `VERSUS`:** sin ningún juego.
- **Color `green`:** sin usar.
- Mecánicas cubiertas: disparos con inercia (ASTEROIDS), encaje de piezas (TETRIS), rebote de bola con pala (ARKANOID).

## Ya en la plataforma

### asteroids — ASTEROIDS

- **Categoría / color:** SHOOTER / cyan.
- **Mecánica:** nave en un espacio sin bordes (lo que sale por un lado vuelve por el otro); parte los asteroides en fragmentos más pequeños; power-up de triple disparo.
- **Puntuación / niveles / vidas:** puntos por asteroide; nivel tras nivel; 3 vidas.
- **Origen:** portado desde `references/started-games/02-asteroids`.
- **Historial:**
  - implementado — `specs/05-juego-asteroids.md` (juego) y `specs/06-juegos-y-leaderboard.md` (leaderboard).

### tetris — TETRIS

- **Categoría / color:** PUZZLE / magenta.
- **Mecánica:** pozo de 10 × 20; mover, girar y soltar piezas para completar líneas; cuatro de golpe valen más. Entre las piezas clásicas se cuela una "tuerca" con hueco central.
- **Puntuación / niveles / vidas:** puntos por líneas; sube de nivel cada 10 líneas y la caída se acelera; sin vidas.
- **Origen:** portado desde `references/started-games/03-tetris`.
- **Historial:**
  - implementado — `specs/07-juego-tetris.md`.

### arkanoid — ARKANOID

- **Categoría / color:** ARCADE / yellow.
- **Mecánica:** pala controlada con ratón o flechas; la bola rompe bloques.
- **Puntuación / niveles / vidas:** 10 puntos por bloque; 5 niveles que aceleran la bola; 3 vidas.
- **Origen:** portado desde `references/started-games/04-arkanoid`.
- **Historial:**
  - implementado — `specs/08-juego-arkanoid.md`.

## Sugerencias

_Todavía no hay sugerencias del agente._
