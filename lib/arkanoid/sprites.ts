// El spritesheet de Arkanoid, portado de
// references/started-games/04-arkanoid/assets/spritesheet.js.

import { SPRITESHEET_URL } from "./constants";
import type { BlockColor } from "./levels";

/** Recorte dentro del spritesheet, en px. */
export type Sprite = { sx: number; sy: number; sw: number; sh: number };

export const PADDLE_SPRITE: Sprite = { sx: 32, sy: 112, sw: 162, sh: 14 };
export const BALL_SPRITE: Sprite = { sx: 32, sy: 32, sw: 16, sh: 16 };

function blockSprite(sy: number): Sprite {
  return { sx: 32, sy, sw: 32, sh: 16 };
}

export const BLOCK_SPRITES: Readonly<Record<BlockColor, Sprite>> = {
  red: blockSprite(176),
  cyan: blockSprite(192),
  green: blockSprite(208),
  magenta: blockSprite(224),
  yellow: blockSprite(240),
  hotpink: blockSprite(256),
  gray: blockSprite(288),
};

const EXPLOSION_SX = 256; // primer frame; los demás van seguidos hacia la derecha

/** Frame de la explosión de un color. `gray` no tiene propia y usa la de `red`. */
export function explosionSprite(color: BlockColor, frame: number): Sprite {
  const { sy, sw, sh } = BLOCK_SPRITES[color === "gray" ? "red" : color];
  return { sx: EXPLOSION_SX + frame * sw, sy, sw, sh };
}

/** Carga la imagen. Cada llamada crea la suya: no hay caché compartida. */
export function loadSpritesheet(): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("No se pudo cargar el spritesheet"));
    image.src = SPRITESHEET_URL;
  });
}

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  { sx, sy, sw, sh }: Sprite,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.drawImage(image, sx, sy, sw, sh, x, y, w, h);
}
