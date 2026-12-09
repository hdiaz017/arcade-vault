// Valores de jugabilidad y de dibujo de Frogger (SPEC game-jam frogger 01).
// Cuadrícula de COLS × ROWS celdas; el movimiento de la rana es celda a celda.
// Unidades: celdas para posiciones y velocidades, segundos para el tiempo.

export const COLS = 16;
export const ROWS = 14;
export const CELL = 40; // px
export const W = COLS * CELL; // 640
export const H = ROWS * CELL; // 560
export const MAX_DT = 0.05; // delta máximo por frame

// Zonas (índice de fila, 0 = arriba)
export const ROW_GOALS = 0;
export const ROW_RIVER_TOP = 1;
export const ROW_RIVER_BOT = 6;
export const ROW_SAFE_MID = 7;
export const ROW_ROAD_TOP = 8;
export const ROW_ROAD_BOT = 12;
export const ROW_START = 13;
export const START_COL = COLS / 2; // columna central de salida

// Partida
export const START_LIVES = 3;
export const JUMP_DURATION = 0.12; // s que dura el salto de una celda

// Tiempo de ronda: 15 s en el nivel 1, 1 s menos por nivel, mínimo 8 s
export const ROUND_TIME = 15;
export const ROUND_TIME_STEP = 1;
export const ROUND_TIME_MIN = 8;

// Dificultad: cada nivel multiplica las velocidades por 1,15
export const LEVEL_SPEED_FACTOR = 1.15;

// Tortugas: ciclo de inmersión
export const TURTLE_VISIBLE = 3; // s sobre el agua
export const TURTLE_SUBMERGED = 1.5; // s bajo el agua

// Bocas destino: 5 bocas de 2 columnas; entre ellas hay muro (muerte)
export const GOAL_COLS = [1, 4, 7, 10, 13] as const;
export const GOAL_WIDTH = 2;

// Puntuación
export const POINTS_ROW = 10; // por fila nueva avanzada en la ronda
export const POINTS_GOAL = 50;
export const POINTS_ROUND = 200;
export const POINTS_TIME = 10; // por segundo restante al ocupar una boca

// Mensajes dentro del canvas
export const HUD_FONT = "bold 14px monospace";
