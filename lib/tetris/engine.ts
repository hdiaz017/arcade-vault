// Motor de Tetris: estado y reglas de una partida.
// No depende de React ni guarda estado a nivel de módulo.

import {
  clearLines,
  collides,
  createBoard,
  ghostY,
  lockIntoBoard,
  randomPiece,
  tryRotate,
  type Board,
  type Piece,
} from "./board";
import {
  DROP_INTERVAL_STEP_MS,
  HARD_DROP_POINTS,
  LINE_SCORES,
  LINES_PER_LEVEL,
  MIN_DROP_INTERVAL_MS,
  SOFT_DROP_POINTS,
  START_DROP_INTERVAL_MS,
} from "./constants";

type Phase = "playing" | "gameover";

export type GameState = {
  phase: Phase;
  board: Board;
  current: Piece;
  next: Piece;
  score: number;
  lines: number;
  level: number;
  dropAccum: number; // ms acumulados hacia la siguiente caída
  dropInterval: number; // ms entre caídas en el nivel actual
  outOfSpace: boolean; // terminó porque la pieza nueva no cabía
};

/** Partida nueva: pozo vacío, nivel 1 y las dos primeras piezas. */
export function createState(): GameState {
  return {
    phase: "playing",
    board: createBoard(),
    current: randomPiece(),
    next: randomPiece(),
    score: 0,
    lines: 0,
    level: 1,
    dropAccum: 0,
    dropInterval: START_DROP_INTERVAL_MS,
    outOfSpace: false,
  };
}

/** La pieza siguiente entra en juego; si no cabe, termina la partida. */
function spawn(state: GameState) {
  state.current = state.next;
  state.next = randomPiece();
  const { board, current } = state;
  if (collides(board, current.shape, current.x, current.y)) {
    state.phase = "gameover";
    state.outOfSpace = true;
  }
}

/** Suma líneas y puntos, y ajusta el nivel y la velocidad de caída. */
function scoreLines(state: GameState, cleared: number) {
  if (cleared === 0) return;
  // Multiplica el nivel anterior a estas líneas.
  state.score += LINE_SCORES[cleared] * state.level;
  state.lines += cleared;
  state.level = Math.floor(state.lines / LINES_PER_LEVEL) + 1;
  state.dropInterval = Math.max(
    MIN_DROP_INTERVAL_MS,
    START_DROP_INTERVAL_MS - (state.level - 1) * DROP_INTERVAL_STEP_MS,
  );
}

/** Fija la pieza actual, limpia las líneas completas y saca la siguiente. */
function lockPiece(state: GameState) {
  lockIntoBoard(state.board, state.current);
  scoreLines(state, clearLines(state.board));
  spawn(state);
}

/** Mueve la pieza actual si el destino está libre; dice si pudo. */
function tryMove(state: GameState, dx: number, dy: number): boolean {
  const { board, current } = state;
  if (collides(board, current.shape, current.x + dx, current.y + dy)) return false;
  current.x += dx;
  current.y += dy;
  return true;
}

/** Baja una fila y suma un punto; si la pieza está apoyada, la fija sin sumar. */
function softDrop(state: GameState) {
  if (tryMove(state, 0, 1)) state.score += SOFT_DROP_POINTS;
  else lockPiece(state);
}

/** Suelta la pieza hasta su fantasma, suma por cada fila recorrida y la fija. */
function hardDrop(state: GameState) {
  const y = ghostY(state.board, state.current);
  state.score += (y - state.current.y) * HARD_DROP_POINTS;
  state.current.y = y;
  lockPiece(state);
}

/**
 * Aplica una pulsación (`event.code`). Mover y bajar admiten la autorrepetición
 * del sistema; rotar y soltar actúan una sola vez por pulsación.
 */
export function applyKey(state: GameState, code: string, repeat: boolean) {
  if (state.phase !== "playing") return;
  switch (code) {
    case "ArrowLeft":
      tryMove(state, -1, 0);
      break;
    case "ArrowRight":
      tryMove(state, 1, 0);
      break;
    case "ArrowDown":
      softDrop(state);
      break;
    case "ArrowUp":
    case "KeyX":
      if (!repeat) tryRotate(state.board, state.current);
      break;
    case "Space":
      if (!repeat) hardDrop(state);
      break;
  }
}

/**
 * Avanza la gravedad `dt` milisegundos: como mucho una fila por llamada.
 * La pieza apoyada se fija en el ciclo en el que ya no puede bajar.
 */
export function applyGravity(state: GameState, dt: number) {
  if (state.phase !== "playing") return;
  state.dropAccum += dt;
  if (state.dropAccum < state.dropInterval) return;
  state.dropAccum = 0;
  if (!tryMove(state, 0, 1)) lockPiece(state);
}
