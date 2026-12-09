// Dibujo de Arkanoid sobre el lienzo lógico. La puntuación, las vidas y el nivel
// los muestra el HUD de React, no el canvas. Los colores llegan en la paleta del skin.

import {
  EXPLOSION_DURATION,
  EXPLOSION_FRAME_COUNT,
  H,
  MESSAGE_FONT,
  W,
  WIN_FONT,
  WIN_TEXT,
} from "./constants";
import type { Ball, Block, Explosion, Paddle, Rect } from "./entities";
import type { ArkanoidPalette } from "./skins";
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

function drawCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: string,
  palette: ArkanoidPalette,
) {
  ctx.fillStyle = palette.text;
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, W / 2, H / 2);
}

/** `image`: el spritesheet del skin (original o recoloreado). */
export function drawScene(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  scene: Scene,
  palette: ArkanoidPalette,
) {
  const draw = (sprite: Sprite, { x, y, w, h }: Rect) =>
    drawSprite(ctx, image, sprite, x, y, w, h);

  fill(ctx, palette.bg);
  for (const block of scene.blocks) draw(BLOCK_SPRITES[block.color], block);
  for (const explosion of scene.explosions) {
    const frame = Math.min(
      Math.floor((explosion.elapsed / EXPLOSION_DURATION) * EXPLOSION_FRAME_COUNT),
      EXPLOSION_FRAME_COUNT - 1,
    );
    draw(explosionSprite(explosion.color, frame), explosion);
  }

  // Glow solo en pala y bola; sin glow no se toca el ctx.
  const { glow } = palette;
  if (glow) {
    ctx.shadowBlur = glow.blur;
    ctx.shadowColor = glow.paddle;
  }
  draw(PADDLE_SPRITE, scene.paddle);
  if (glow) ctx.shadowColor = glow.ball;
  draw(BALL_SPRITE, scene.ball);
  if (glow) ctx.shadowBlur = 0;
}

/** Pantalla sin escena: carga o error del spritesheet. */
export function drawMessage(ctx: CanvasRenderingContext2D, text: string, palette: ArkanoidPalette) {
  fill(ctx, palette.bg);
  drawCenteredText(ctx, text, MESSAGE_FONT, palette);
}

/** Aviso de victoria, encima de la escena final ya dibujada. */
export function drawVictory(ctx: CanvasRenderingContext2D, palette: ArkanoidPalette) {
  fill(ctx, palette.overlay);
  drawCenteredText(ctx, WIN_TEXT, WIN_FONT, palette);
}
