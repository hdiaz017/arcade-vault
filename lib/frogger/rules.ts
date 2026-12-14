// Reglas de colisión de Frogger: tráfico, soporte en el río y bocas destino.
// Funciones puras: consultan el estado, no lo modifican.

import { COLS, GOAL_COLS, GOAL_WIDTH, ROW_GOALS } from "./constants";
import { isRiverRow, isRoadRow } from "./lanes";
import type { Entity, Frog, Lane } from "./types";

// La rana ocupa la parte central de su celda: rozar un coche no la mata.
const HIT_MARGIN = 0.15;

export type Support = { lane: Lane; entity: Entity };

export type GoalResult =
  | { kind: "goal"; index: number } // boca libre
  | { kind: "death" }; // boca ocupada o muro entre bocas

/** `true` si algún vehículo de su carril solapa a la rana. */
export function checkRoadCollision(frog: Frog, lanes: Lane[]): boolean {
  if (!isRoadRow(frog.row)) return false;
  const left = frog.col + HIT_MARGIN;
  const right = frog.col + 1 - HIT_MARGIN;
  return lanes.some(
    (lane) =>
      lane.row === frog.row &&
      lane.entities.some((e) => left < e.col + e.width && right > e.col),
  );
}

/**
 * Tronco o tortuga visible bajo el centro de la rana, con su carril (necesario para
 * arrastrarla); `null` si cae al agua. Una tortuga sumergida no sirve de apoyo.
 */
export function getSupport(frog: Frog, lanes: Lane[]): Support | null {
  if (!isRiverRow(frog.row)) return null;
  const center = frog.col + 0.5;
  for (const lane of lanes) {
    if (lane.row !== frog.row) continue;
    for (const entity of lane.entities) {
      if (entity.submerged) continue;
      if (center >= entity.col && center < entity.col + entity.width) return { lane, entity };
    }
  }
  return null;
}

/** `true` si el centro de la rana ha salido por un lado del mapa (arrastrada por el río). */
export function isOutOfBounds(frog: Frog): boolean {
  const center = frog.col + 0.5;
  return center < 0 || center >= COLS;
}

/**
 * Resultado de llegar a la fila de metas; `null` si la rana no está en ella.
 * La boca que corresponde es la que contiene el centro de la rana.
 */
export function checkGoal(frog: Frog, goals: boolean[]): GoalResult | null {
  if (frog.row !== ROW_GOALS) return null;
  const center = frog.col + 0.5;
  const index = GOAL_COLS.findIndex((start) => center >= start && center < start + GOAL_WIDTH);
  if (index === -1 || goals[index]) return { kind: "death" };
  return { kind: "goal", index };
}
