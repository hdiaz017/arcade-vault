// Dibujo de Tetris: el pozo centrado y, a su derecha, la pieza siguiente y los controles.
// Puntos, líneas y nivel los muestra el HUD de React. Los colores llegan en la paleta del skin.

import { ghostY, type Board, type Piece } from "./board";
import {
  BAR_HEIGHT,
  BAR_INSET,
  BLOCK,
  BLOCK_MARGIN,
  COLS,
  CONTROLS_FONT,
  CONTROLS_LABEL,
  CONTROLS_LABEL_Y,
  CONTROLS_LINE_HEIGHT,
  CONTROLS_LIST,
  CONTROLS_LIST_Y,
  DOT_INSET,
  GHOST_ALPHA,
  GRID_LINE_WIDTH,
  H,
  HIGHLIGHT_HEIGHT,
  HOLLOW_INSET,
  LABEL_FONT,
  NEXT_BOX_CELLS,
  NEXT_BOX_Y,
  NEXT_LABEL,
  NEXT_LABEL_Y,
  PANEL_X,
  ROWS,
  W,
  WELL_X,
  WELL_Y,
} from "./constants";
import type { BlockPattern, TetrisPalette } from "./skins";

/** Lo que se necesita de una partida para pintarla. */
export type Scene = {
  board: Board;
  current: Piece;
  next: Piece;
  outOfSpace: boolean; // la pieza actual no cabe: no se dibuja
};

/** Hueco del patrón (con el color del pozo); `solid` no lleva. */
function drawHole(
  ctx: CanvasRenderingContext2D,
  palette: TetrisPalette,
  pattern: BlockPattern,
  left: number,
  top: number,
  size: number,
) {
  if (pattern === "solid") return;
  ctx.fillStyle = palette.well;
  if (pattern === "hollow") {
    ctx.fillRect(left + HOLLOW_INSET, top + HOLLOW_INSET, size - HOLLOW_INSET * 2, size - HOLLOW_INSET * 2);
  } else if (pattern === "dot") {
    ctx.fillRect(left + DOT_INSET, top + DOT_INSET, size - DOT_INSET * 2, size - DOT_INSET * 2);
  } else {
    ctx.fillRect(left + BAR_INSET, top + (size - BAR_HEIGHT) / 2, size - BAR_INSET * 2, BAR_HEIGHT);
  }
}

/** Un bloque con su margen, su patrón y su brillo; `x`, `y`: esquina de la celda en px. */
function drawBlock(
  ctx: CanvasRenderingContext2D,
  palette: TetrisPalette,
  x: number,
  y: number,
  type: number,
) {
  const left = x + BLOCK_MARGIN;
  const top = y + BLOCK_MARGIN;
  const size = BLOCK - BLOCK_MARGIN * 2;
  const { color, pattern } = palette.pieces[type - 1];
  ctx.fillStyle = color;
  ctx.fillRect(left, top, size, size);
  drawHole(ctx, palette, pattern, left, top, size);
  if (palette.highlight === null) return;
  ctx.fillStyle = palette.highlight;
  ctx.fillRect(left, top, size, HIGHLIGHT_HEIGHT);
}

/** Bloques de una matriz cuya esquina superior izquierda está en (`x`, `y`) px. */
function drawShape(
  ctx: CanvasRenderingContext2D,
  palette: TetrisPalette,
  shape: number[][],
  x: number,
  y: number,
) {
  shape.forEach((row, r) =>
    row.forEach((type, c) => {
      if (type) drawBlock(ctx, palette, x + c * BLOCK, y + r * BLOCK, type);
    }),
  );
}

/**
 * Pieza suelta (la que cae o la siguiente) con el glow de la paleta. Solo estas dos
 * lo llevan: los bloques fijados son muchos y el blur por celda es caro.
 */
function drawGlowingPiece(
  ctx: CanvasRenderingContext2D,
  palette: TetrisPalette,
  { type, shape }: Piece,
  x: number,
  y: number,
) {
  if (palette.glow === 0) {
    drawShape(ctx, palette, shape, x, y);
    return;
  }
  ctx.shadowColor = palette.pieces[type - 1].color;
  ctx.shadowBlur = palette.glow;
  drawShape(ctx, palette, shape, x, y);
  ctx.shadowBlur = 0;
}

/** Rectángulo relleno con un borde de 1 px por dentro. */
function drawBox(
  ctx: CanvasRenderingContext2D,
  palette: TetrisPalette,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.fillStyle = palette.well;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function drawGrid(ctx: CanvasRenderingContext2D, palette: TetrisPalette) {
  ctx.strokeStyle = palette.grid;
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
function drawWell(
  ctx: CanvasRenderingContext2D,
  palette: TetrisPalette,
  { board, current, outOfSpace }: Scene,
) {
  drawBox(ctx, palette, WELL_X, WELL_Y, COLS * BLOCK, ROWS * BLOCK);
  drawGrid(ctx, palette);
  drawShape(ctx, palette, board, WELL_X, WELL_Y);
  if (outOfSpace) return;

  const x = WELL_X + current.x * BLOCK;
  ctx.globalAlpha = GHOST_ALPHA;
  drawShape(ctx, palette, current.shape, x, WELL_Y + ghostY(board, current) * BLOCK);
  ctx.globalAlpha = 1;
  drawGlowingPiece(ctx, palette, current, x, WELL_Y + current.y * BLOCK);
}

/** Recuadro con la pieza siguiente, centrada en bloques enteros. */
function drawNext(ctx: CanvasRenderingContext2D, palette: TetrisPalette, next: Piece) {
  const side = NEXT_BOX_CELLS * BLOCK;
  drawBox(ctx, palette, PANEL_X, NEXT_BOX_Y, side, side);
  const offsetX = Math.floor((NEXT_BOX_CELLS - next.shape[0].length) / 2);
  const offsetY = Math.floor((NEXT_BOX_CELLS - next.shape.length) / 2);
  drawGlowingPiece(ctx, palette, next, PANEL_X + offsetX * BLOCK, NEXT_BOX_Y + offsetY * BLOCK);
}

function drawPanel(ctx: CanvasRenderingContext2D, palette: TetrisPalette, next: Piece) {
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  ctx.font = LABEL_FONT;
  ctx.fillStyle = palette.label;
  ctx.fillText(NEXT_LABEL, PANEL_X, NEXT_LABEL_Y);
  ctx.fillText(CONTROLS_LABEL, PANEL_X, CONTROLS_LABEL_Y);

  ctx.font = CONTROLS_FONT;
  ctx.fillStyle = palette.controls;
  CONTROLS_LIST.forEach((text, i) => {
    ctx.fillText(text, PANEL_X, CONTROLS_LIST_Y + i * CONTROLS_LINE_HEIGHT);
  });

  drawNext(ctx, palette, next);
}

/** Pinta la escena completa con la paleta del skin activo. */
export function draw(ctx: CanvasRenderingContext2D, scene: Scene, palette: TetrisPalette) {
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);
  drawWell(ctx, palette, scene);
  drawPanel(ctx, palette, scene.next);
}
