// Los niveles de Arkanoid, portados de references/started-games/04-arkanoid/levels.js.

import { BLOCK_COLS, BLOCK_ROWS } from "./constants";

/** Nombres de la referencia: no siempre coinciden con el tono del sprite. */
export type BlockColor = "red" | "yellow" | "cyan" | "magenta" | "hotpink" | "green" | "gray";

export type LevelBlock = { col: number; row: number; color: BlockColor };

export type Level = {
  speed: number; // multiplica la velocidad base de la bola
  blocks: readonly LevelBlock[];
};

const ROW_COLORS_1: readonly BlockColor[] = ["red", "yellow", "cyan", "magenta", "hotpink", "green"];
const ROW_COLORS_2: readonly BlockColor[] = ["gray", "cyan", "hotpink", "yellow", "magenta", "green"];
const ROW_COLORS_4: readonly BlockColor[] = ["cyan", "magenta", "green", "yellow", "hotpink", "red"];

/** Nivel 2: primera y última columna de cada fila. */
const PYRAMID_ROWS: readonly (readonly [number, number])[] = [
  [4, 5], [3, 6], [2, 7], [1, 8], [0, 9], [0, 9],
];

/** Nivel 4: columnas vacías de cada fila. */
const GAP_ROWS: readonly (readonly number[])[] = [
  [2, 5, 8], [0, 4, 7, 9], [1, 3, 6], [2, 5, 8, 9], [0, 4, 7], [1, 3, 6, 9],
];

/** Nivel 5: columna y fila de la cruz. */
const CROSS_COL = 4;
const CROSS_ROW = 2;

/** Recorre la rejilla por filas y pone un bloque donde `colorAt` da un color. */
function grid(colorAt: (col: number, row: number) => BlockColor | null): LevelBlock[] {
  const blocks: LevelBlock[] = [];
  for (let row = 0; row < BLOCK_ROWS; row++) {
    for (let col = 0; col < BLOCK_COLS; col++) {
      const color = colorAt(col, row);
      if (color) blocks.push({ col, row, color });
    }
  }
  return blocks;
}

export const LEVELS: readonly Level[] = [
  // 1: rejilla completa
  { speed: 1.0, blocks: grid((_, row) => ROW_COLORS_1[row]) },
  // 2: pirámide
  {
    speed: 1.1,
    blocks: grid((col, row) => {
      const [first, last] = PYRAMID_ROWS[row];
      return col >= first && col <= last ? ROW_COLORS_2[row] : null;
    }),
  },
  // 3: damero
  {
    speed: 1.21,
    blocks: grid((col, row) => {
      if ((col + row) % 2 !== 0) return null;
      return row < BLOCK_ROWS / 2 ? "yellow" : "magenta";
    }),
  },
  // 4: rejilla con huecos
  {
    speed: 1.33,
    blocks: grid((col, row) => (GAP_ROWS[row].includes(col) ? null : ROW_COLORS_4[row])),
  },
  // 5: marco y cruz
  {
    speed: 1.46,
    blocks: grid((col, row) => {
      const frame = col === 0 || col === BLOCK_COLS - 1 || row === 0 || row === BLOCK_ROWS - 1;
      if (frame) return "cyan";
      return col === CROSS_COL || row === CROSS_ROW ? "hotpink" : null;
    }),
  },
];
