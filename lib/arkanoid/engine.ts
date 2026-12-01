// Motor de Arkanoid: estado y reglas de una partida.
// No depende de React ni guarda estado a nivel de módulo.

import type { GameAudio } from "./audio";
import { BLOCK_POINTS, PADDLE_SPEED, START_LIVES } from "./constants";
import type { Scene } from "./draw";
import {
  bounceOffPaddle,
  bounceOffWalls,
  breakBlock,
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
import type { KeyboardState } from "@/lib/engine/keyboard";

type Phase = "playing" | "gameover";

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
