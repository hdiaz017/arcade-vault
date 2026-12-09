// Motor de Tetris: estado, reglas y bucle de una partida.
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
  H,
  HARD_DROP_POINTS,
  LINE_SCORES,
  LINES_LABEL,
  LINES_PER_LEVEL,
  MAX_DT_MS,
  MIN_DROP_INTERVAL_MS,
  SOFT_DROP_POINTS,
  START_DROP_INTERVAL_MS,
  W,
} from "./constants";
import { draw } from "./draw";
import { TETRIS_SKINS, type TetrisPalette } from "./skins";
import { createKeyboard } from "@/lib/engine/keyboard";
import { DEFAULT_SKIN, type SkinId } from "@/lib/engine/skins";
import type { CreateGame } from "@/lib/engine/types";

type Phase = "playing" | "gameover";

type GameState = {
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

/** Pulsación pendiente de aplicar. */
type KeyPress = { code: string; repeat: boolean };

/** Partida nueva: pozo vacío, nivel 1 y las dos primeras piezas. */
function createState(): GameState {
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
function applyKey(state: GameState, code: string, repeat: boolean) {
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
function applyGravity(state: GameState, dt: number) {
  if (state.phase !== "playing") return;
  state.dropAccum += dt;
  if (state.dropAccum < state.dropInterval) return;
  state.dropAccum = 0;
  if (!tryMove(state, 0, 1)) lockPiece(state);
}

/** Avanza la partida: primero las pulsaciones, en orden de llegada, y luego la gravedad. */
function update(state: GameState, queue: KeyPress[], dt: number) {
  // `splice` vacía la cola a la vez que la entrega.
  for (const { code, repeat } of queue.splice(0)) applyKey(state, code, repeat);
  applyGravity(state, dt);
}

/**
 * Crea una partida sobre `canvas` y la pone en marcha.
 * Quien la crea debe llamar a `destroy` cuando deje de usarla.
 */
export const createTetrisGame: CreateGame = (canvas, callbacks, options) => {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo obtener el contexto 2D del canvas");
  const ctx: CanvasRenderingContext2D = context;

  // Resolución lógica; el tamaño en pantalla lo decide el CSS.
  canvas.width = W;
  canvas.height = H;

  let state = createState();
  let palette: TetrisPalette = TETRIS_SKINS[options?.skin ?? DEFAULT_SKIN];
  let paused = false;
  let destroyed = false;
  let frame = 0;
  let lastTime: number | null = null;
  let reported: { score: number; lines: number; level: number } | null = null;
  let gameOverReported = false;
  const queue: KeyPress[] = [];

  const keys = createKeyboard(
    () => !paused && state.phase === "playing",
    (code, repeat) => queue.push({ code, repeat }),
  );

  /** Olvida lo pulsado: nada de antes debe mover la pieza después. */
  function clearInput() {
    queue.length = 0;
    keys.clear();
  }

  const listeners = new AbortController();
  window.addEventListener("blur", clearInput, { signal: listeners.signal });

  /** Avisa a quien usa el motor solo de lo que ha cambiado. */
  function notify() {
    const { score, lines, level, phase } = state;
    if (reported?.score !== score || reported.lines !== lines || reported.level !== level) {
      reported = { score, lines, level };
      callbacks.onChange({
        score,
        level,
        lives: null,
        extra: { label: LINES_LABEL, value: String(lines) },
      });
    }
    if (phase === "gameover" && !gameOverReported) {
      gameOverReported = true;
      callbacks.onGameOver(score);
    }
  }

  function loop(time: number) {
    // Se pide antes de avisar: así `destroy` desde un callback detiene el bucle.
    frame = requestAnimationFrame(loop);
    const dt = lastTime === null ? 0 : Math.min(time - lastTime, MAX_DT_MS);
    lastTime = time;
    update(state, queue, dt);
    if (state.phase === "gameover") {
      finish();
      return;
    }
    draw(ctx, state, palette);
    notify();
  }

  function stop() {
    cancelAnimationFrame(frame);
  }

  function start() {
    stop();
    lastTime = null; // el tiempo detenido no cuenta
    frame = requestAnimationFrame(loop);
  }

  /** Fin de partida, por "FIN" o por falta de espacio: queda el último frame. */
  function finish() {
    state.phase = "gameover";
    paused = false;
    stop();
    clearInput();
    draw(ctx, state, palette);
    notify();
  }

  function setPaused(value: boolean) {
    if (destroyed || value === paused || state.phase === "gameover") return;
    paused = value;
    clearInput();
    if (paused) stop();
    else start();
  }

  function end() {
    if (destroyed || state.phase === "gameover") return;
    finish();
  }

  function restart() {
    if (destroyed) return;
    state = createState();
    paused = false;
    reported = null;
    gameOverReported = false;
    clearInput();
    draw(ctx, state, palette);
    start();
    notify();
  }

  /** Solo cambia los colores; en pausa repinta el frame congelado. */
  function setSkin(skin: SkinId) {
    if (destroyed) return;
    palette = TETRIS_SKINS[skin];
    if (paused) draw(ctx, state, palette);
  }

  function destroy() {
    destroyed = true;
    stop();
    listeners.abort();
    keys.destroy();
    queue.length = 0;
  }

  draw(ctx, state, palette);
  start();
  notify();

  return { setPaused, end, restart, destroy, setSkin };
};
