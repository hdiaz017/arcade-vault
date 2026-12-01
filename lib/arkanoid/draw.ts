// Dibujo de Arkanoid sobre el lienzo lógico. La puntuación, las vidas y el nivel
// los muestra el HUD de React, no el canvas.

import {
  COLOR_BG,
  COLOR_OVERLAY,
  COLOR_TEXT,
  EXPLOSION_DURATION,
  EXPLOSION_FRAME_COUNT,
  H,
  MESSAGE_FONT,
  W,
  WIN_FONT,
  WIN_TEXT,
} from "./constants";
import type { Ball, Block, Explosion, Paddle, Rect } from "./entities";
import {
  BALL_SPRITE,
  BLOCK_SPRITES,
  drawSprite,
  explosionSprite,
  PADDLE_SPRITE,
  type Sprite,
} from "./sprites";

export type Scene = {
  paddle: Paddle;
  ball: Ball;
  blocks: readonly Block[];
  explosions: readonly Explosion[];
};

function fill(ctx: CanvasRenderingContext2D, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
}

function drawCenteredText(ctx: CanvasRenderingContext2D, text: string, font: string) {
  ctx.fillStyle = COLOR_TEXT;
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, W / 2, H / 2);
}

export function drawScene(ctx: CanvasRenderingContext2D, image: CanvasImageSource, scene: Scene) {
  const draw = (sprite: Sprite, { x, y, w, h }: Rect) =>
    drawSprite(ctx, image, sprite, x, y, w, h);

  fill(ctx, COLOR_BG);
  for (const block of scene.blocks) draw(BLOCK_SPRITES[block.color], block);
  for (const explosion of scene.explosions) {
    const frame = Math.min(
      Math.floor((explosion.elapsed / EXPLOSION_DURATION) * EXPLOSION_FRAME_COUNT),
      EXPLOSION_FRAME_COUNT - 1,
    );
    draw(explosionSprite(explosion.color, frame), explosion);
  }
  draw(PADDLE_SPRITE, scene.paddle);
  draw(BALL_SPRITE, scene.ball);
}

/** Pantalla sin escena: carga o error del spritesheet. */
export function drawMessage(ctx: CanvasRenderingContext2D, text: string) {
  fill(ctx, COLOR_BG);
  drawCenteredText(ctx, text, MESSAGE_FONT);
}

/** Aviso de victoria, encima de la escena final ya dibujada. */
export function drawVictory(ctx: CanvasRenderingContext2D) {
  fill(ctx, COLOR_OVERLAY);
  drawCenteredText(ctx, WIN_TEXT, WIN_FONT);
}
