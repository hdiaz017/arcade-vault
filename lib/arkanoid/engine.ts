// Motor de Arkanoid: estado, reglas, entrada y bucle de una partida.
// No depende de React ni guarda estado a nivel de módulo.

import { createGameAudio, type GameAudio } from "./audio";
import {
  BLOCK_POINTS,
  H,
  LOAD_ERROR_TEXT,
  LOADING_TEXT,
  MAX_DT,
  PADDLE_SPEED,
  START_LIVES,
  W,
} from "./constants";
import { drawMessage, drawScene, drawVictory, type Scene } from "./draw";
import {
  bounceOffPaddle,
  bounceOffWalls,
  breakBlock,
  centerPaddleAt,
  createBlocks,
  createExplosion,
  createPaddle,
  isBallLost,
  moveBall,
  movePaddle,
  serveBall,
  updateExplosions,
  type Block,
  type Explosion,
} from "./entities";
import { LEVELS } from "./levels";
import { ARKANOID_SKINS, type ArkanoidPalette } from "./skins";
import { loadSpritesheet, recolorSpritesheet } from "./sprites";
import { createKeyboard, type KeyboardState } from "@/lib/engine/keyboard";
import { DEFAULT_SKIN, type SkinId } from "@/lib/engine/skins";
import type { CreateGame, GameSnapshot } from "@/lib/engine/types";

type Phase = "playing" | "gameover";

type Spritesheet =
  | { status: "loading" }
  | { status: "ready"; image: HTMLImageElement }
  | { status: "error" };

type GameState = Scene & {
  phase: Phase;
  won: boolean; // terminó porque se limpió el último nivel
  blocks: Block[];
  explosions: Explosion[];
  score: number;
  lives: number;
  level: number; // desde 1
};

/** Partida nueva: nivel 1, pala centrada y la bola ya en marcha. */
function createState(): GameState {
  const paddle = createPaddle();
  return {
    phase: "playing",
    won: false,
    paddle,
    ball: serveBall(paddle, LEVELS[0].speed),
    blocks: createBlocks(LEVELS[0]),
    explosions: [],
    score: 0,
    lives: START_LIVES,
    level: 1,
  };
}

/** Saca una bola nueva desde la pala, a la velocidad del nivel actual. */
function serve(state: GameState) {
  state.ball = serveBall(state.paddle, LEVELS[state.level - 1].speed);
}

/** Carga un nivel sin tocar puntos, vidas ni la posición de la pala. */
function loadLevel(state: GameState, level: number) {
  state.level = level;
  state.blocks = createBlocks(LEVELS[level - 1]);
  state.explosions = [];
  serve(state);
}

/** Puntúa el bloque roto; si era el último, pasa de nivel o gana la partida. */
function scoreBlock(state: GameState, block: Block) {
  state.score += BLOCK_POINTS;
  state.explosions.push(createExplosion(block));
  if (state.blocks.length > 0) return;
  if (state.level < LEVELS.length) {
    loadLevel(state, state.level + 1);
  } else {
    state.phase = "gameover";
    state.won = true;
  }
}

/** Resta una vida y vuelve a sacar; sin vidas, termina la partida. */
function loseLife(state: GameState) {
  state.lives -= 1;
  if (state.lives > 0) serve(state);
  else state.phase = "gameover";
}

/** Avanza la partida `dt` segundos. El orden de los pasos es el del original. */
function update(state: GameState, dt: number, keys: KeyboardState, audio: GameAudio) {
  if (state.phase !== "playing") return;
  const { paddle } = state;

  if (keys.isDown("ArrowLeft")) movePaddle(paddle, -PADDLE_SPEED * dt);
  if (keys.isDown("ArrowRight")) movePaddle(paddle, PADDLE_SPEED * dt);

  moveBall(state.ball, dt);
  for (let n = bounceOffWalls(state.ball); n > 0; n--) audio.playBounce();
  if (bounceOffPaddle(state.ball, paddle)) audio.playBounce();

  const block = breakBlock(state.ball, state.blocks);
  if (block) {
    audio.playBreak();
    scoreBlock(state, block);
  }

  state.explosions = updateExplosions(state.explosions, dt);

  // Tras cambiar de nivel, `state.ball` ya es la bola nueva.
  if (isBallLost(state.ball)) loseLife(state);
}

/**
 * Posición `x` del cursor en el lienzo lógico. Descuenta la escala y las franjas
 * laterales que deja `object-fit: contain`.
 */
function canvasX(canvas: HTMLCanvasElement, clientX: number): number | null {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  if (scale === 0) return null; // canvas oculto
  const offset = (rect.width - W * scale) / 2;
  return (clientX - rect.left - offset) / scale;
}

/**
 * Crea una partida sobre `canvas`; empieza a correr cuando carga el spritesheet.
 * Quien la crea debe llamar a `destroy` cuando deje de usarla.
 */
export const createArkanoidGame: CreateGame = (canvas, callbacks, options) => {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo obtener el contexto 2D del canvas");
  const ctx: CanvasRenderingContext2D = context;

  // Resolución lógica; el tamaño en pantalla lo decide el CSS.
  canvas.width = W;
  canvas.height = H;

  let state = createState();
  let sprites: Spritesheet = { status: "loading" };
  let skin: SkinId = options?.skin ?? DEFAULT_SKIN;
  let palette: ArkanoidPalette = ARKANOID_SKINS[skin];
  // Spritesheet recoloreado por skin: se genera la primera vez que se usa, nunca por frame.
  const tintedSheets = new Map<SkinId, CanvasImageSource>();
  let paused = false;
  let destroyed = false;
  let frame = 0;
  let lastTime: number | null = null;
  let reported: GameSnapshot | null = null;
  let gameOverReported = false;

  const audio = createGameAudio();
  const isInProgress = () => !paused && state.phase === "playing";
  const keys = createKeyboard(isInProgress);
  const listeners = new AbortController();

  // Ratón y dedo: la pala sigue al puntero, y al tocar se coloca bajo el dedo.
  const followPointer = (event: PointerEvent) => {
    if (sprites.status !== "ready" || !isInProgress()) return;
    const x = canvasX(canvas, event.clientX);
    if (x !== null) centerPaddleAt(state.paddle, x);
  };
  canvas.addEventListener("pointermove", followPointer, { signal: listeners.signal });
  canvas.addEventListener("pointerdown", followPointer, { signal: listeners.signal });

  /** Spritesheet del skin actual; `clasico` usa la imagen original sin filtro. */
  function sheetFor(image: HTMLImageElement): CanvasImageSource {
    if (!palette.sprites) return image;
    let sheet = tintedSheets.get(skin);
    if (!sheet) {
      try {
        sheet = recolorSpritesheet(image, palette.sprites);
      } catch {
        sheet = image; // sin acceso a los píxeles: mejor el original que nada
      }
      tintedSheets.set(skin, sheet);
    }
    return sheet;
  }

  function render() {
    if (sprites.status !== "ready") {
      drawMessage(ctx, sprites.status === "loading" ? LOADING_TEXT : LOAD_ERROR_TEXT, palette);
      return;
    }
    drawScene(ctx, sheetFor(sprites.image), state, palette);
    if (state.won) drawVictory(ctx, palette);
  }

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
    update(state, dt, keys, audio);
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

  /** Arranca el bucle, si hay spritesheet y la partida está en curso. */
  function start() {
    stop();
    lastTime = null; // el tiempo detenido no cuenta
    if (sprites.status === "ready" && isInProgress()) frame = requestAnimationFrame(loop);
  }

  /**
   * Fin de partida, por derrota, victoria o "FIN": queda el último frame.
   * Los sonidos que ya suenan terminan.
   */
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
    if (paused) {
      stop();
      audio.stop();
    } else {
      start();
    }
  }

  function end() {
    if (destroyed || state.phase === "gameover") return;
    finish();
  }

  function restart() {
    if (destroyed) return;
    audio.stop();
    state = createState();
    paused = false;
    reported = null;
    gameOverReported = false;
    keys.clear();
    render();
    start();
    notify();
  }

  /**
   * Solo cambia el aspecto. Si el bucle no corre (pausa, fin, carga o error),
   * repinta el frame actual con el skin nuevo.
   */
  function setSkin(next: SkinId) {
    if (destroyed || next === skin) return;
    skin = next;
    palette = ARKANOID_SKINS[next];
    if (!(sprites.status === "ready" && isInProgress())) render();
  }

  function destroy() {
    destroyed = true;
    stop();
    listeners.abort();
    keys.destroy();
    audio.stop();
    tintedSheets.clear();
  }

  // Una carga que llega después de `destroy` no dibuja ni arranca nada.
  loadSpritesheet().then(
    (image) => {
      if (destroyed) return;
      sprites = { status: "ready", image };
      render();
      start();
    },
    () => {
      if (destroyed) return;
      sprites = { status: "error" };
      render();
    },
  );

  render();
  notify();

  return { setPaused, end, restart, destroy, setSkin };
};
