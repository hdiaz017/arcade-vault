// Tablero y piezas de Tetris: funciones sin estado propio, sin canvas y sin React.

import { COLS, PIECE_COUNT, PIECE_SHAPES, ROTATION_KICKS, ROWS } from "./constants";

/** 20 filas × 10 columnas; 0 = vacío y 1–8 = tipo de la pieza que ocupa la celda. */
export type Board = number[][];

/** `x`, `y`: columna y fila del tablero donde cae la esquina superior izquierda de `shape`. */
export type Piece = { type: number; shape: number[][]; x: number; y: number };

export const emptyRow = () => new Array<number>(COLS).fill(0);

export const createBoard = (): Board => Array.from({ length: ROWS }, emptyRow);

/** Pieza nueva, con la misma probabilidad para los 8 tipos, centrada en la primera fila. */
export function randomPiece(): Piece {
  const type = Math.floor(Math.random() * PIECE_COUNT) + 1;
  const shape = PIECE_SHAPES[type].map((row) => [...row]);
  const x = Math.floor(COLS / 2) - Math.floor(shape[0].length / 2);
  return { type, shape, x, y: 0 };
}

/** `true` si `shape` en (`x`, `y`) se sale por los lados o por abajo, o pisa un bloque. */
export function collides(board: Board, shape: number[][], x: number, y: number): boolean {
  return shape.some((row, r) =>
    row.some((cell, c) => {
      if (!cell) return false;
      const col = x + c;
      const line = y + r;
      if (col < 0 || col >= COLS || line >= ROWS) return true;
      return line >= 0 && board[line][col] !== 0;
    }),
  );
}

/** Copia de la matriz girada 90° en sentido horario. */
export function rotateClockwise(shape: number[][]): number[][] {
  // La columna `c` leída de abajo arriba pasa a ser la fila `c`.
  return shape[0].map((_, c) => shape.map((row) => row[c]).reverse());
}

/**
 * Gira la pieza y, si no cabe donde está, la desplaza en horizontal (nunca hacia arriba).
 * Si no cabe con ningún desplazamiento, la pieza queda como estaba.
 */
export function tryRotate(board: Board, piece: Piece) {
  const rotated = rotateClockwise(piece.shape);
  const kick = ROTATION_KICKS.find(
    (offset) => !collides(board, rotated, piece.x + offset, piece.y),
  );
  if (kick === undefined) return;
  piece.shape = rotated;
  piece.x += kick;
}
