// Dibujo de Tetris: el pozo centrado y, a su derecha, la pieza siguiente y los controles.
// Puntos, líneas y nivel los muestra el HUD de React.

import { ghostY, type Board, type Piece } from "./board";
import {
  BLOCK,
  BLOCK_MARGIN,
  COLOR_BG,
  COLOR_BORDER,
  COLOR_CONTROLS,
  COLOR_GRID,
  COLOR_HIGHLIGHT,
  COLOR_LABEL,
  COLOR_WELL,
  COLS,
  CONTROLS_FONT,
  CONTROLS_LABEL,
  CONTROLS_LABEL_Y,
  CONTROLS_LINE_HEIGHT,
  CONTROLS_LIST,
  CONTROLS_LIST_Y,
  GHOST_ALPHA,
  GRID_LINE_WIDTH,
  H,
  HIGHLIGHT_HEIGHT,
  LABEL_FONT,
  NEXT_BOX_CELLS,
  NEXT_BOX_Y,
  NEXT_LABEL,
  NEXT_LABEL_Y,
  PANEL_X,
  PIECE_COLORS,
  ROWS,
  W,
  WELL_X,
  WELL_Y,
} from "./constants";

/** Lo que se necesita de una partida para pintarla. */
export type Scene = {
  board: Board;
  current: Piece;
  next: Piece;
  outOfSpace: boolean; // la pieza actual no cabe: no se dibuja
};

/** Un bloque con su margen y su brillo; `x`, `y`: esquina de la celda en px. */
function drawBlock(ctx: CanvasRenderingContext2D, x: number, y: number, type: number) {
  const left = x + BLOCK_MARGIN;
  const top = y + BLOCK_MARGIN;
  const size = BLOCK - BLOCK_MARGIN * 2;
  ctx.fillStyle = PIECE_COLORS[type];
  ctx.fillRect(left, top, size, size);
  ctx.fillStyle = COLOR_HIGHLIGHT;
  ctx.fillRect(left, top, size, HIGHLIGHT_HEIGHT);
}

/** Bloques de una matriz cuya esquina superior izquierda está en (`x`, `y`) px. */
function drawShape(ctx: CanvasRenderingContext2D, shape: number[][], x: number, y: number) {
  shape.forEach((row, r) =>
    row.forEach((type, c) => {
      if (type) drawBlock(ctx, x + c * BLOCK, y + r * BLOCK, type);
    }),
  );
}

/** Rectángulo relleno con un borde de 1 px por dentro. */
function drawBox(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = COLOR_WELL;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = COLOR_BORDER;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function drawGrid(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = COLOR_GRID;
  ctx.lineWidth = GRID_LINE_WIDTH;
  ctx.beginPath();
  for (let c = 1; c < COLS; c++) {
    ctx.moveTo(WELL_X + c * BLOCK, WELL_Y);
    ctx.lineTo(WELL_X + c * BLOCK, WELL_Y + ROWS * BLOCK);
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.moveTo(WELL_X, WELL_Y + r * BLOCK);
    ctx.lineTo(WELL_X + COLS * BLOCK, WELL_Y + r * BLOCK);
  }
  ctx.stroke();
}

/** Bloques fijados y, si la pieza actual cabe, su fantasma y la propia pieza. */
function drawWell(ctx: CanvasRenderingContext2D, { board, current, outOfSpace }: Scene) {
  drawBox(ctx, WELL_X, WELL_Y, COLS * BLOCK, ROWS * BLOCK);
  drawGrid(ctx);
  drawShape(ctx, board, WELL_X, WELL_Y);
  if (outOfSpace) return;

  const x = WELL_X + current.x * BLOCK;
  ctx.globalAlpha = GHOST_ALPHA;
  drawShape(ctx, current.shape, x, WELL_Y + ghostY(board, current) * BLOCK);
  ctx.globalAlpha = 1;
  drawShape(ctx, current.shape, x, WELL_Y + current.y * BLOCK);
}

/** Recuadro con la pieza siguiente, centrada en bloques enteros. */
function drawNext(ctx: CanvasRenderingContext2D, { shape }: Piece) {
  const side = NEXT_BOX_CELLS * BLOCK;
  drawBox(ctx, PANEL_X, NEXT_BOX_Y, side, side);
  const offsetX = Math.floor((NEXT_BOX_CELLS - shape[0].length) / 2);
  const offsetY = Math.floor((NEXT_BOX_CELLS - shape.length) / 2);
  drawShape(ctx, shape, PANEL_X + offsetX * BLOCK, NEXT_BOX_Y + offsetY * BLOCK);
}

function drawPanel(ctx: CanvasRenderingContext2D, next: Piece) {
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  ctx.font = LABEL_FONT;
  ctx.fillStyle = COLOR_LABEL;
  ctx.fillText(NEXT_LABEL, PANEL_X, NEXT_LABEL_Y);
  ctx.fillText(CONTROLS_LABEL, PANEL_X, CONTROLS_LABEL_Y);

  ctx.font = CONTROLS_FONT;
  ctx.fillStyle = COLOR_CONTROLS;
  CONTROLS_LIST.forEach((text, i) => {
    ctx.fillText(text, PANEL_X, CONTROLS_LIST_Y + i * CONTROLS_LINE_HEIGHT);
  });

  drawNext(ctx, next);
}

/** Pinta la escena completa. */
export function draw(ctx: CanvasRenderingContext2D, scene: Scene) {
  ctx.fillStyle = COLOR_BG;
  ctx.fillRect(0, 0, W, H);
  drawWell(ctx, scene);
  drawPanel(ctx, scene.next);
}
