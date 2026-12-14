// Entidades de Frogger: movimiento de los carriles y salto de la rana.
// Funciones puras sobre el estado que se les pasa; sin estado a nivel de módulo.

import { COLS, JUMP_DURATION, ROW_START, ROWS, START_COL } from "./constants";
import type { Direction, Frog, Lane } from "./types";

/** Rana en la fila de inicio, columna central, mirando hacia arriba. */
export function createFrog(): Frog {
  return {
    col: START_COL,
    row: ROW_START,
    animating: false,
    animT: 0,
    targetCol: START_COL,
    targetRow: ROW_START,
    facing: "up",
  };
}

/** Mueve las entidades `dt` segundos; al salir por un borde reentran por el opuesto. */
export function moveLanes(lanes: Lane[], dt: number) {
  for (const lane of lanes) {
    for (const entity of lane.entities) {
      entity.col += lane.speed * lane.dir * dt;
      if (lane.dir === 1 && entity.col >= COLS) entity.col -= lane.length;
      else if (lane.dir === -1 && entity.col + entity.width <= 0) entity.col += lane.length;
    }
  }
}

const STEP: Record<Direction, { dc: number; dr: number }> = {
  up: { dc: 0, dr: -1 },
  down: { dc: 0, dr: 1 },
  left: { dc: -1, dr: 0 },
  right: { dc: 1, dr: 0 },
};

/** Empieza un salto de una celda. Devuelve `false` si el destino queda fuera del mapa. */
export function startJump(frog: Frog, dir: Direction): boolean {
  const { dc, dr } = STEP[dir];
  const targetRow = frog.row + dr;
  const targetCol = frog.col + dc;
  frog.facing = dir;
  // Los bordes laterales y el superior/inferior del mapa son infranqueables.
  if (targetRow < 0 || targetRow >= ROWS || targetCol < 0 || targetCol > COLS - 1) return false;
  frog.animating = true;
  frog.animT = 0;
  frog.targetCol = targetCol;
  frog.targetRow = targetRow;
  return true;
}

/** Avanza el salto; devuelve `true` en el frame en que aterriza. */
export function advanceJump(frog: Frog, dt: number): boolean {
  frog.animT += dt;
  if (frog.animT < JUMP_DURATION) return false;
  frog.col = frog.targetCol;
  frog.row = frog.targetRow;
  frog.animating = false;
  frog.animT = 0;
  return true;
}

/** Posición de dibujo de la rana (en celdas), interpolada durante el salto. */
export function frogPosition(frog: Frog): { col: number; row: number; t: number } {
  if (!frog.animating) return { col: frog.col, row: frog.row, t: 0 };
  const t = Math.min(frog.animT / JUMP_DURATION, 1);
  return {
    col: frog.col + (frog.targetCol - frog.col) * t,
    row: frog.row + (frog.targetRow - frog.row) * t,
    t,
  };
}
