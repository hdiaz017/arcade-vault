// Carriles de Frogger: definición de carretera y río, y su construcción por nivel.
// Sin estado a nivel de módulo: cada llamada devuelve carriles nuevos.

import {
  LEVEL_SPEED_FACTOR,
  ROW_RIVER_BOT,
  ROW_RIVER_TOP,
  ROW_ROAD_BOT,
  ROW_ROAD_TOP,
  COLS,
  TURTLE_SUBMERGED,
  TURTLE_VISIBLE,
} from "./constants";
import type { EntityType, Lane } from "./types";

/** Celdas fuera de pantalla por las que circula cada carril antes de reentrar. */
const LANE_MARGIN = 4;
export const LANE_LENGTH = COLS + LANE_MARGIN;

type LaneDef = {
  row: number;
  dir: 1 | -1;
  speed: number; // celdas por segundo en el nivel 1
  type: EntityType;
  width: number; // celdas
  count: number; // entidades por carril, repartidas a partes iguales
};

// Carretera (filas 8–12): sentidos alternos, 1,5–3,6 celdas/s. Cada hueco mide ≥ 2 celdas.
const ROAD: LaneDef[] = [
  { row: 8, dir: -1, speed: 2.0, type: "car", width: 1, count: 4 },
  { row: 9, dir: 1, speed: 2.8, type: "truck", width: 3, count: 3 },
  { row: 10, dir: -1, speed: 1.5, type: "car", width: 2, count: 4 },
  { row: 11, dir: 1, speed: 3.6, type: "car", width: 1, count: 3 },
  { row: 12, dir: -1, speed: 2.4, type: "truck", width: 2, count: 3 },
];

// Río (filas 1–6): troncos de 2–4 celdas y tortugas de 2–3, 1,0–3,0 celdas/s.
const RIVER: LaneDef[] = [
  { row: 1, dir: 1, speed: 1.2, type: "log", width: 4, count: 3 },
  { row: 2, dir: -1, speed: 1.6, type: "turtle", width: 3, count: 4 },
  { row: 3, dir: 1, speed: 2.2, type: "log", width: 3, count: 4 },
  { row: 4, dir: -1, speed: 1.0, type: "log", width: 2, count: 5 },
  { row: 5, dir: 1, speed: 1.8, type: "log", width: 3, count: 4 },
  { row: 6, dir: -1, speed: 2.4, type: "turtle", width: 2, count: 5 },
];

/** Multiplicador de velocidad del nivel: +15 % por nivel. */
export const levelSpeed = (level: number) => LEVEL_SPEED_FACTOR ** (level - 1);

function buildLane(def: LaneDef, level: number): Lane {
  const spacing = LANE_LENGTH / def.count;
  const entities = Array.from({ length: def.count }, (_, i) => ({
    // El desfase por fila evita que todos los carriles arranquen alineados.
    col: ((i * spacing + def.row * 1.7) % LANE_LENGTH) - LANE_MARGIN,
    width: def.width,
    type: def.type,
    ...(def.type === "turtle"
      ? { submerged: false, cycleOffset: (i * (TURTLE_VISIBLE + TURTLE_SUBMERGED)) / def.count }
      : {}),
  }));
  return {
    row: def.row,
    dir: def.dir,
    speed: def.speed * levelSpeed(level),
    entities,
    length: LANE_LENGTH,
  };
}

/** Carriles de carretera (filas 8–12) y de río (filas 1–6) para un nivel. */
export function buildLanes(level: number): Lane[] {
  return [...RIVER, ...ROAD].map((def) => buildLane(def, level));
}

export const isRoadRow = (row: number) => row >= ROW_ROAD_TOP && row <= ROW_ROAD_BOT;
export const isRiverRow = (row: number) => row >= ROW_RIVER_TOP && row <= ROW_RIVER_BOT;

/** Actualiza qué grupos de tortugas están bajo el agua según el tiempo de ronda (s). */
export function updateTurtles(lanes: Lane[], elapsed: number) {
  const cycle = TURTLE_VISIBLE + TURTLE_SUBMERGED;
  for (const lane of lanes) {
    for (const entity of lane.entities) {
      if (entity.type !== "turtle") continue;
      entity.submerged = (elapsed + (entity.cycleOffset ?? 0)) % cycle >= TURTLE_VISIBLE;
    }
  }
}
