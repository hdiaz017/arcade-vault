// El spritesheet de Arkanoid, portado de
// references/started-games/04-arkanoid/assets/spritesheet.js.

import { EXPLOSION_FRAME_COUNT, SPRITESHEET_URL } from "./constants";
import type { BlockColor } from "./levels";
import type { SpriteRecolor, SpriteTint } from "./skins";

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

type Rgb = readonly [number, number, number];

function hexToRgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/**
 * Recolorea en el sitio los píxeles opacos de una zona. La luminosidad de cada píxel,
 * normalizada entre los percentiles 5 y 95 de la zona, elige su tono en la rampa.
 */
function recolorRegion(
  ctx: CanvasRenderingContext2D,
  { sx, sy, sw, sh }: Sprite,
  tint: SpriteTint,
  mode: SpriteRecolor["mode"],
) {
  const data = ctx.getImageData(sx, sy, sw, sh);
  const px = data.data;
  const lums: number[] = [];
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] > 0) lums.push(0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]);
  }
  if (lums.length === 0) return;
  lums.sort((a, b) => a - b);
  const lo = lums[Math.floor(lums.length * 0.05)];
  const hi = lums[Math.floor(lums.length * 0.95)];
  const range = Math.max(hi - lo, 1);
  const shadow = hexToRgb(tint.shadow);
  const body = hexToRgb(tint.body);
  const light = hexToRgb(tint.light);

  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue;
    const lum = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
    const t = Math.min(Math.max((lum - lo) / range, 0), 1);
    let rgb: Rgb;
    if (mode === "steps") {
      rgb = t < 1 / 3 ? shadow : t < 2 / 3 ? body : light;
      px[i + 3] = px[i + 3] < 128 ? 0 : 255; // bordes duros
    } else {
      rgb = t < 0.5 ? mix(shadow, body, t * 2) : mix(body, light, (t - 0.5) * 2);
    }
    px[i] = rgb[0];
    px[i + 1] = rgb[1];
    px[i + 2] = rgb[2];
  }
  ctx.putImageData(data, sx, sy);
}

/**
 * Copia del spritesheet con pala, bola, ladrillos y explosiones recoloreados.
 * Es caro: quien lo llama debe cachear el resultado por skin.
 */
export function recolorSpritesheet(
  image: HTMLImageElement,
  recolor: SpriteRecolor,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("No se pudo obtener el contexto 2D para recolorear");
  ctx.drawImage(image, 0, 0);

  recolorRegion(ctx, PADDLE_SPRITE, recolor.paddle, recolor.mode);
  recolorRegion(ctx, BALL_SPRITE, recolor.ball, recolor.mode);
  for (const color of Object.keys(BLOCK_SPRITES) as BlockColor[]) {
    const { sx, sy, sw, sh } = BLOCK_SPRITES[color];
    // El ladrillo y sus frames de explosión, que van en la misma fila.
    const row = { sx, sy, sw: EXPLOSION_SX + EXPLOSION_FRAME_COUNT * sw - sx, sh };
    recolorRegion(ctx, row, recolor.blocks[color], recolor.mode);
  }
  return canvas;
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
