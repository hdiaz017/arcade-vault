// Valores de jugabilidad y de dibujo de Arkanoid, copiados de references/started-games/04-arkanoid/.
// Unidades: px y segundos sobre un lienzo lógico de W × H.

export const W = 800;
export const H = 600;
export const MAX_DT = 0.05; // delta máximo por frame (no está en el original)

// Partida
export const START_LIVES = 3;
export const BLOCK_POINTS = 10;

// Pala
export const PADDLE_W = 81;
export const PADDLE_H = 14;
export const PADDLE_Y = 560;
export const PADDLE_SPEED = 400; // con teclado
export const PADDLE_BOUNCE_MARGIN = 8; // lo que la bola puede rebasar la pala y aún rebotar

// Bola: la velocidad base se multiplica por la del nivel
export const BALL_SIZE = 16;
export const BALL_BASE_VX = 200;
export const BALL_BASE_VY = -300;

// Bloques: rejilla centrada en horizontal
export const BLOCK_COLS = 10;
export const BLOCK_ROWS = 6;
export const BLOCK_W = 64;
export const BLOCK_H = 24;
export const BLOCKS_ORIGIN_X = (W - BLOCK_COLS * BLOCK_W) / 2;
export const BLOCKS_ORIGIN_Y = 80;

// Explosiones
export const EXPLOSION_DURATION = 0.15;
export const EXPLOSION_FRAME_COUNT = 4;

// Mensajes dentro del canvas
export const LOADING_TEXT = "CARGANDO…";
export const LOAD_ERROR_TEXT = "NO SE PUDO CARGAR EL JUEGO";
export const WIN_TEXT = "¡COMPLETASTE EL JUEGO!";
export const MESSAGE_FONT = "bold 18px monospace";
export const WIN_FONT = "bold 44px monospace"; // a los 64 px del original no cabe en W

// Colores del original
export const COLOR_BG = "#000";
export const COLOR_TEXT = "#fff";
export const COLOR_OVERLAY = "rgba(0,0,0,0.6)";

// Assets, servidos desde public/
export const SPRITESHEET_URL = "/games/arkanoid/spritesheet-breakout.png";
export const BOUNCE_SOUND_URL = "/games/arkanoid/sounds/ball-bounce.mp3";
export const BREAK_SOUND_URL = "/games/arkanoid/sounds/break-sound.mp3";
