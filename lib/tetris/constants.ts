// Valores de jugabilidad y de dibujo de Tetris, copiados de references/started-games/03-tetris/.
// Unidades: px sobre un lienzo lógico de W × H y milisegundos.

export const W = 800;
export const H = 600;
export const MAX_DT_MS = 50; // delta máximo por frame (no está en el original)

// Tablero
export const COLS = 10;
export const ROWS = 20;
export const BLOCK = 30;

// Piezas: el índice es el tipo (1–8) y cada celda guarda el tipo para colorearla; 0 = vacío.
export const PIECE_SHAPES: readonly (readonly (readonly number[])[])[] = [
  [], // 0: celda vacía
  [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], // I
  [[2, 2], [2, 2]], // O
  [[0, 3, 0], [3, 3, 3], [0, 0, 0]], // T
  [[0, 4, 4], [4, 4, 0], [0, 0, 0]], // S
  [[5, 5, 0], [0, 5, 5], [0, 0, 0]], // Z
  [[6, 0, 0], [6, 6, 6], [0, 0, 0]], // J
  [[0, 0, 7], [7, 7, 7], [0, 0, 0]], // L
  [[8, 8, 8], [8, 0, 8], [8, 8, 8]], // tuerca
];
export const PIECE_COUNT = PIECE_SHAPES.length - 1;

/** Desplazamientos horizontales que prueba la rotación, en orden. */
export const ROTATION_KICKS = [0, -1, 1, -2, 2] as const;

// Puntos
export const LINE_SCORES = [0, 100, 300, 500, 800] as const; // por líneas de golpe, × nivel
export const SOFT_DROP_POINTS = 1; // por fila
export const HARD_DROP_POINTS = 2; // por fila

export const LINES_LABEL = "Líneas"; // dato extra del HUD

// Niveles y velocidad de caída
export const LINES_PER_LEVEL = 10;
export const START_DROP_INTERVAL_MS = 1000;
export const DROP_INTERVAL_STEP_MS = 90; // lo que se acelera cada nivel
export const MIN_DROP_INTERVAL_MS = 100;

// Colores (tema oscuro del original)
export const PIECE_COLORS: readonly string[] = [
  "transparent", // 0: celda vacía
  "#4dd0e1", // I
  "#ffd54f", // O
  "#ba68c8", // T
  "#81c784", // S
  "#e57373", // Z
  "#90caf9", // J
  "#ffb74d", // L
  "#9e9e9e", // tuerca
];
export const COLOR_BG = "#0f0f17";
export const COLOR_WELL = "#1a1a25";
export const COLOR_BORDER = "#2a2a3a";
export const COLOR_GRID = "#22222e";
export const COLOR_HIGHLIGHT = "rgba(255,255,255,0.12)";
export const COLOR_LABEL = "#555570";
export const COLOR_CONTROLS = "#888";

// Bloques y cuadrícula
export const GRID_LINE_WIDTH = 0.5;
export const BLOCK_MARGIN = 1;
export const HIGHLIGHT_HEIGHT = 4;
export const GHOST_ALPHA = 0.2;

// Pozo: centrado en el lienzo
export const WELL_X = (W - COLS * BLOCK) / 2;
export const WELL_Y = 0;

// Panel a la derecha del pozo. Las `Y` de los textos son su línea base.
export const PANEL_X = 600;
export const NEXT_LABEL = "SIGUIENTE";
export const NEXT_LABEL_Y = 48;
export const NEXT_BOX_Y = 60;
export const NEXT_BOX_CELLS = 4; // lado del recuadro, en bloques
export const CONTROLS_LABEL = "CONTROLES";
export const CONTROLS_LABEL_Y = 232;
export const CONTROLS_LIST_Y = 260;
export const CONTROLS_LINE_HEIGHT = 24;
export const CONTROLS_LIST = [
  "← →  mover",
  "↑  rotar",
  "↓  bajar",
  "Space  caída",
  "P  pausa",
] as const;
export const LABEL_FONT = "600 12px system-ui, sans-serif";
export const CONTROLS_FONT = "13px system-ui, sans-serif";
