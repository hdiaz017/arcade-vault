// Pala, bola, bloques y explosiones de Arkanoid, portados de
// references/started-games/04-arkanoid/game.js.

import {
  BALL_BASE_VX,
  BALL_BASE_VY,
  BALL_SIZE,
  BLOCK_H,
  BLOCK_W,
  BLOCKS_ORIGIN_X,
  BLOCKS_ORIGIN_Y,
  PADDLE_H,
  PADDLE_W,
  PADDLE_Y,
  W,
} from "./constants";
import type { BlockColor, Level } from "./levels";

/** `x` e `y` son la esquina superior izquierda. */
export type Rect = { x: number; y: number; w: number; h: number };

export type Paddle = Rect;
export type Ball = Rect & { vx: number; vy: number };
export type Block = Rect & { color: BlockColor };
export type Explosion = Rect & { color: BlockColor; elapsed: number };

/** Pala centrada, como al empezar la partida. */
export function createPaddle(): Paddle {
  return { x: (W - PADDLE_W) / 2, y: PADDLE_Y, w: PADDLE_W, h: PADDLE_H };
}

/** Coloca el borde izquierdo de la pala en `x`, sin dejarla salir del lienzo. */
function placePaddle(paddle: Paddle, x: number) {
  paddle.x = Math.max(0, Math.min(W - paddle.w, x));
}

/** Desplaza la pala `dx` px (teclado). */
export function movePaddle(paddle: Paddle, dx: number) {
  placePaddle(paddle, paddle.x + dx);
}

/** Centra la pala en `centerX` (ratón). */
export function centerPaddleAt(paddle: Paddle, centerX: number) {
  placePaddle(paddle, centerX - paddle.w / 2);
}

/** Bola nueva centrada sobre la pala, hacia arriba y a la derecha. */
export function serveBall(paddle: Paddle, speed: number): Ball {
  return {
    x: paddle.x + (paddle.w - BALL_SIZE) / 2,
    y: paddle.y - BALL_SIZE,
    w: BALL_SIZE,
    h: BALL_SIZE,
    vx: BALL_BASE_VX * speed,
    vy: BALL_BASE_VY * speed,
  };
}

/** Bloques de un nivel, colocados en el lienzo. */
export function createBlocks(level: Level): Block[] {
  return level.blocks.map(({ col, row, color }) => ({
    x: BLOCKS_ORIGIN_X + col * BLOCK_W,
    y: BLOCKS_ORIGIN_Y + row * BLOCK_H,
    w: BLOCK_W,
    h: BLOCK_H,
    color,
  }));
}
