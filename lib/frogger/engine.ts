// Motor de Frogger: estado, reglas, entrada y bucle de una partida.
// No depende de React ni guarda estado a nivel de módulo.

import {
  GOAL_COLS,
  H,
  MAX_DT,
  POINTS_GOAL,
  POINTS_ROUND,
  POINTS_ROW,
  POINTS_TIME,
  ROW_START,
  ROUND_TIME,
  ROUND_TIME_MIN,
  ROUND_TIME_STEP,
  START_LIVES,
  W,
} from "./constants";
import { drawScene, type Scene } from "./draw";
import { advanceJump, createFrog, moveLanes, startJump } from "./entities";
import { buildLanes, isRiverRow, updateTurtles } from "./lanes";
import { checkGoal, checkRoadCollision, getSupport, isOutOfBounds } from "./rules";
import { FROGGER_SKINS, type FroggerPalette } from "./skins";
import type { Direction } from "./types";
import { createKeyboard, type KeyboardState } from "@/lib/engine/keyboard";
import { DEFAULT_SKIN, type SkinId } from "@/lib/engine/skins";
import type { CreateGame, GameSnapshot } from "@/lib/engine/types";

type Phase = "playing" | "gameover";

type GameState = Scene & {
  phase: Phase;
  elapsed: number; // s de la ronda en curso (ciclo de las tortugas)
  pendingDir: Direction | null; // salto pedido mientras la rana aún salta
  bestRow: number; // fila más alta (índice menor) alcanzada en la ronda
};

/** Segundos de una ronda: baja `ROUND_TIME_STEP` por nivel hasta `ROUND_TIME_MIN`. */
export const roundTime = (level: number) =>
  Math.max(ROUND_TIME_MIN, ROUND_TIME - (level - 1) * ROUND_TIME_STEP);

/** Partida nueva: nivel 1, tres vidas y la rana en la salida. */
function createState(): GameState {
  const timeMax = roundTime(1);
  return {
    phase: "playing",
    lanes: buildLanes(1),
    frog: createFrog(),
    goals: GOAL_COLS.map(() => false),
    score: 0,
    level: 1,
    lives: START_LIVES,
    timeLeft: timeMax,
    timeMax,
    elapsed: 0,
    pendingDir: null,
    bestRow: ROW_START,
  };
}

/** Devuelve la rana a la salida y reinicia el temporizador de la ronda en curso. */
function respawn(state: GameState) {
  state.frog = createFrog();
  state.pendingDir = null;
  state.timeLeft = state.timeMax;
  state.elapsed = 0;
}

/** La rana muere: resta una vida y vuelve a la salida; sin vidas, termina la partida. */
function killFrog(state: GameState) {
  state.lives -= 1;
  if (state.lives <= 0) {
    state.lives = 0;
    state.phase = "gameover";
  } else {
    respawn(state);
  }
}

/** Ronda completa: +200 y siguiente nivel con bocas vacías, carriles más rápidos y menos tiempo. */
function completeRound(state: GameState) {
  state.score += POINTS_ROUND;
  state.level += 1;
  state.lanes = buildLanes(state.level);
  state.goals = GOAL_COLS.map(() => false);
  state.timeMax = roundTime(state.level);
  state.bestRow = ROW_START;
  respawn(state);
}

/** Puntúa las filas nuevas y resuelve la llegada a una boca; se llama al aterrizar. */
function resolveLanding(state: GameState) {
  const { frog } = state;
  if (frog.row < state.bestRow) {
    state.score += (state.bestRow - frog.row) * POINTS_ROW;
    state.bestRow = frog.row;
  }
  const goal = checkGoal(frog, state.goals);
  if (goal?.kind === "death") killFrog(state); // boca ya ocupada o muro entre bocas
  if (goal?.kind !== "goal") return;
  state.goals[goal.index] = true;
  state.score += POINTS_GOAL + Math.floor(state.timeLeft) * POINTS_TIME;
  if (state.goals.every(Boolean)) completeRound(state);
  else respawn(state);
}

const KEY_DIRECTIONS: [string, Direction][] = [
  ["ArrowUp", "up"],
  ["ArrowDown", "down"],
  ["ArrowLeft", "left"],
  ["ArrowRight", "right"],
];

/** Guarda la última dirección pulsada; se atiende al terminar el salto en curso. */
function readInput(state: GameState, keys: KeyboardState) {
  for (const [code, dir] of KEY_DIRECTIONS) {
    if (keys.pressed(code)) state.pendingDir = dir;
  }
}

/**
 * Muerte de la rana quieta: vehículo, agua (sin tronco ni tortuga visible) o arrastrada
 * fuera del mapa. Durante el salto no cuenta: se resuelve al aterrizar.
 */
function isFrogDead(state: GameState): boolean {
  const { frog, lanes } = state;
  if (frog.animating) return false;
  if (checkRoadCollision(frog, lanes)) return true;
  if (isRiverRow(frog.row)) return getSupport(frog, lanes) === null || isOutOfBounds(frog);
  return false;
}

/** Avanza la partida `dt` segundos. */
function update(state: GameState, dt: number, keys: KeyboardState) {
  if (state.phase !== "playing") return;

  moveLanes(state.lanes, dt);
  state.elapsed += dt;
  updateTurtles(state.lanes, state.elapsed);

  readInput(state, keys);
  if (!state.frog.animating && state.pendingDir) {
    startJump(state.frog, state.pendingDir);
    state.pendingDir = null;
  }
  if (state.frog.animating && advanceJump(state.frog, dt)) resolveLanding(state);

  // En el río, la rana viaja con el tronco o las tortugas que la sostienen.
  // Se lee `state.frog` de nuevo: `resolveLanding` puede haberla devuelto a la salida.
  if (state.phase !== "playing") return;
  const { frog } = state;
  if (!frog.animating) {
    const support = getSupport(frog, state.lanes);
    if (support) frog.col += support.lane.speed * support.lane.dir * dt;
  }

  state.timeLeft = Math.max(0, state.timeLeft - dt);
  if (isFrogDead(state) || state.timeLeft <= 0) killFrog(state);
}

/** Crea una partida sobre `canvas`. Quien la crea debe llamar a `destroy` al terminar. */
export const createFroggerGame: CreateGame = (canvas, callbacks, options) => {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo obtener el contexto 2D del canvas");
  const ctx: CanvasRenderingContext2D = context;

  // Resolución lógica; el tamaño en pantalla lo decide el CSS.
  canvas.width = W;
  canvas.height = H;

  let state = createState();
  let palette: FroggerPalette = FROGGER_SKINS[options?.skin ?? DEFAULT_SKIN];
  let paused = false;
  let destroyed = false;
  let frame = 0;
  let lastTime: number | null = null;
  let reported: GameSnapshot | null = null;
  let gameOverReported = false;

  const isInProgress = () => !paused && state.phase === "playing";
  const keys = createKeyboard(isInProgress);

  const render = () => drawScene(ctx, state, palette);

  /** Avisa a quien usa el motor solo de lo que ha cambiado. */
  function notify() {
    const { score, lives, level, phase } = state;
    if (reported?.score !== score || reported.lives !== lives || reported.level !== level) {
      reported = { score, lives, level };
      callbacks.onChange(reported);
    }
    if (phase === "gameover" && !gameOverReported) {
      gameOverReported = true;
      callbacks.onGameOver(score);
    }
  }

  function loop(time: number) {
    // Se pide antes de avisar: así `destroy` desde un callback detiene el bucle.
    frame = requestAnimationFrame(loop);
    const dt = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, MAX_DT);
    lastTime = time;
    update(state, dt, keys);
    if (state.phase === "gameover") {
      finish();
      return;
    }
    render();
    notify();
  }

  function stop() {
    cancelAnimationFrame(frame);
  }

  function start() {
    stop();
    lastTime = null; // el tiempo detenido no cuenta
    if (isInProgress()) frame = requestAnimationFrame(loop);
  }

  /** Fin de partida, por derrota o "FIN": queda el último frame. */
  function finish() {
    state.phase = "gameover";
    paused = false;
    stop();
    keys.clear();
    render();
    notify();
  }

  function setPaused(value: boolean) {
    if (destroyed || value === paused || state.phase === "gameover") return;
    paused = value;
    keys.clear();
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
    keys.clear();
    render();
    start();
    notify();
  }

  /** Solo cambia los colores; si el bucle está parado (pausa o fin) repinta el frame. */
  function setSkin(skin: SkinId) {
    if (destroyed) return;
    palette = FROGGER_SKINS[skin];
    if (!isInProgress()) render();
  }

  function destroy() {
    destroyed = true;
    stop();
    keys.destroy();
  }

  render();
  notify();
  start();

  return { setPaused, end, restart, destroy, setSkin };
};
