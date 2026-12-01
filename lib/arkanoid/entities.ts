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
  EXPLOSION_DURATION,
  H,
  PADDLE_BOUNCE_MARGIN,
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

export function moveBall(ball: Ball, dt: number) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
}

/**
 * Rebota en las paredes izquierda y derecha y en el techo.
 * Devuelve los rebotes del frame: en una esquina son dos.
 */
export function bounceOffWalls(ball: Ball): number {
  let bounces = 0;
  if (ball.x <= 0) {
    ball.x = 0;
    ball.vx = Math.abs(ball.vx);
    bounces++;
  }
  if (ball.x + ball.w >= W) {
    ball.x = W - ball.w;
    ball.vx = -Math.abs(ball.vx);
    bounces++;
  }
  if (ball.y <= 0) {
    ball.y = 0;
    ball.vy = Math.abs(ball.vy);
    bounces++;
  }
  return bounces;
}

/** Rebote con ángulo fijo: sube la bola y conserva `vx`, toque donde toque. */
export function bounceOffPaddle(ball: Ball, paddle: Paddle): boolean {
  const bottom = ball.y + ball.h;
  const hit =
    ball.vy > 0 &&
    ball.x + ball.w > paddle.x &&
    ball.x < paddle.x + paddle.w &&
    bottom >= paddle.y &&
    bottom <= paddle.y + paddle.h + PADDLE_BOUNCE_MARGIN;
  if (!hit) return false;
  ball.y = paddle.y - ball.h;
  ball.vy = -Math.abs(ball.vy);
  return true;
}

function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * Rompe como mucho un bloque: lo quita de `blocks`, invierte `vy` (también en
 * golpes de lado) y lo devuelve.
 */
export function breakBlock(ball: Ball, blocks: Block[]): Block | null {
  const index = blocks.findIndex((block) => overlaps(ball, block));
  if (index === -1) return null;
  const [block] = blocks.splice(index, 1);
  ball.vy = -ball.vy;
  return block;
}

/** La bola ha salido por abajo. */
export function isBallLost(ball: Ball): boolean {
  return ball.y > H;
}

export function createExplosion({ x, y, w, h, color }: Block): Explosion {
  return { x, y, w, h, color, elapsed: 0 };
}

/** Avanza las explosiones y devuelve las que siguen activas. */
export function updateExplosions(explosions: Explosion[], dt: number): Explosion[] {
  for (const explosion of explosions) explosion.elapsed += dt;
  return explosions.filter((explosion) => explosion.elapsed < EXPLOSION_DURATION);
}
