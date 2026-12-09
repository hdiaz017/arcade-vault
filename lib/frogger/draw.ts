// Dibujo de Frogger con primitivas de canvas. Sin estado ni imágenes.
// Los colores son los del aspecto original; los skins se añaden aparte.

import {
  CELL,
  COLS,
  GOAL_COLS,
  GOAL_WIDTH,
  H,
  HUD_FONT,
  ROW_GOALS,
  ROW_RIVER_BOT,
  ROW_RIVER_TOP,
  ROW_ROAD_BOT,
  ROW_ROAD_TOP,
  ROW_START,
  ROW_SAFE_MID,
  W,
} from "./constants";
import { frogPosition } from "./entities";
import type { Entity, Frog, Lane } from "./types";

/** Lo que `drawScene` necesita saber de la partida. */
export type Scene = {
  lanes: Lane[];
  frog: Frog;
  goals: boolean[]; // una por boca: `true` si está ocupada
  score: number;
  level: number;
  lives: number;
  timeLeft: number;
  timeMax: number;
};

const COLOR = {
  road: "#111111",
  roadLine: "#3a3a3a",
  river: "#0b2a5e",
  riverWave: "#14408a",
  safe: "#1b5e20",
  safeLight: "#2e7d32",
  goalWall: "#1b5e20",
  goalMouth: "#0d3b13",
  gold: "#ffd54f",
  frog: "#76ff03",
  frogDark: "#33a000",
  eyeWhite: "#ffffff",
  eyeBlack: "#000000",
  cars: ["#e53935", "#fdd835", "#1e88e5"],
  wheel: "#000000",
  truck: "#9e9e9e",
  truckCab: "#d32f2f",
  log: "#8d5a2b",
  logLine: "#5d3a1a",
  turtle: "#43a047",
  turtleScale: "#2e7d32",
  text: "#ffffff",
  timeOk: "#66bb6a",
  timeMid: "#fdd835",
  timeLow: "#e53935",
} as const;

function drawBackground(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);

  // Fila de metas: muro verde con las 5 bocas.
  ctx.fillStyle = COLOR.goalWall;
  ctx.fillRect(0, ROW_GOALS * CELL, W, CELL);
  // Río
  ctx.fillStyle = COLOR.river;
  ctx.fillRect(0, ROW_RIVER_TOP * CELL, W, (ROW_RIVER_BOT - ROW_RIVER_TOP + 1) * CELL);
  ctx.fillStyle = COLOR.riverWave;
  for (let row = ROW_RIVER_TOP; row <= ROW_RIVER_BOT; row++) {
    for (let col = row % 2; col < COLS; col += 2) {
      ctx.fillRect(col * CELL + 8, row * CELL + CELL - 8, 24, 2);
    }
  }
  // Zonas seguras
  ctx.fillStyle = COLOR.safe;
  ctx.fillRect(0, ROW_SAFE_MID * CELL, W, CELL);
  ctx.fillRect(0, ROW_START * CELL, W, CELL);
  ctx.fillStyle = COLOR.safeLight;
  ctx.fillRect(0, ROW_SAFE_MID * CELL, W, 4);
  ctx.fillRect(0, ROW_START * CELL, W, 4);
  // Carretera, con líneas discontinuas entre carriles
  ctx.fillStyle = COLOR.road;
  ctx.fillRect(0, ROW_ROAD_TOP * CELL, W, (ROW_ROAD_BOT - ROW_ROAD_TOP + 1) * CELL);
  ctx.fillStyle = COLOR.roadLine;
  for (let row = ROW_ROAD_TOP + 1; row <= ROW_ROAD_BOT; row++) {
    for (let x = 0; x < W; x += 40) ctx.fillRect(x + 8, row * CELL - 1, 24, 2);
  }
}

function drawGoals(ctx: CanvasRenderingContext2D, goals: boolean[]) {
  // La franja superior de la fila queda para el HUD de texto.
  const y = ROW_GOALS * CELL + 16;
  const h = CELL - 16;
  GOAL_COLS.forEach((startCol, i) => {
    const x = startCol * CELL;
    const w = GOAL_WIDTH * CELL;
    ctx.fillStyle = COLOR.goalMouth;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = COLOR.gold;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    if (goals[i]) drawFrogShape(ctx, x + w / 2, y + h / 2, "up", 0, 0.7);
  });
}

function drawCar(ctx: CanvasRenderingContext2D, e: Entity, row: number, dir: 1 | -1, index: number) {
  const x = e.col * CELL;
  const y = row * CELL + 6;
  const w = e.width * CELL - 4;
  const h = CELL - 12;
  if (e.type === "truck") {
    ctx.fillStyle = COLOR.truck;
    ctx.fillRect(x + 2, y, w, h);
    // La cabina va delante, según el sentido de la marcha.
    ctx.fillStyle = COLOR.truckCab;
    const cabW = CELL - 8;
    ctx.fillRect(dir === 1 ? x + 2 + w - cabW : x + 2, y, cabW, h);
  } else {
    ctx.fillStyle = COLOR.cars[index % COLOR.cars.length];
    ctx.fillRect(x + 2, y, w, h);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(x + 2 + (dir === 1 ? w - 10 : 4), y + 3, 6, h - 6);
  }
  ctx.fillStyle = COLOR.wheel;
  const wheelXs = [x + 8, x + 2 + w - 8];
  for (const wx of wheelXs) {
    ctx.beginPath();
    ctx.arc(wx, y, 3.5, 0, Math.PI * 2);
    ctx.arc(wx, y + h, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLog(ctx: CanvasRenderingContext2D, e: Entity, row: number) {
  const x = e.col * CELL;
  const y = row * CELL + 6;
  const w = e.width * CELL - 4;
  const h = CELL - 12;
  ctx.fillStyle = COLOR.log;
  ctx.fillRect(x + 2, y, w, h);
  ctx.fillStyle = COLOR.logLine;
  for (let lx = x + 14; lx < x + w - 6; lx += 18) ctx.fillRect(lx, y + 3, 2, h - 6);
}

function drawTurtles(ctx: CanvasRenderingContext2D, e: Entity, row: number) {
  for (let i = 0; i < e.width; i++) {
    const cx = (e.col + i + 0.5) * CELL;
    const cy = (row + 0.5) * CELL;
    ctx.beginPath();
    ctx.arc(cx, cy, 15, 0, Math.PI * 2);
    if (e.submerged) {
      ctx.strokeStyle = "rgba(67,160,71,0.45)";
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = COLOR.turtle;
      ctx.fill();
      ctx.strokeStyle = COLOR.turtleScale;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.moveTo(cx - 15, cy);
      ctx.lineTo(cx + 15, cy);
      ctx.moveTo(cx, cy - 15);
      ctx.lineTo(cx, cy + 15);
      ctx.stroke();
    }
  }
}

const ROTATION = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 } as const;

/** Rana de 28 × 24 px con ojos; con `jump` > 0 extiende las patas. */
function drawFrogShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  facing: keyof typeof ROTATION,
  jump: number,
  scale = 1,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ROTATION[facing]);
  ctx.scale(scale, scale);
  const spread = Math.sin(jump * Math.PI); // 0 en el suelo, 1 a mitad de salto
  ctx.fillStyle = COLOR.frogDark;
  for (const sx of [-1, 1]) {
    ctx.beginPath(); // patas delanteras
    ctx.ellipse(sx * (12 + 3 * spread), -8 - 4 * spread, 4, 6, sx * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath(); // patas traseras
    ctx.ellipse(sx * (12 + 3 * spread), 8 + 5 * spread, 4, 7, -sx * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = COLOR.frog;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const sx of [-1, 1]) {
    ctx.fillStyle = COLOR.eyeWhite;
    ctx.beginPath();
    ctx.arc(sx * 6, -8, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOR.eyeBlack;
    ctx.beginPath();
    ctx.arc(sx * 6, -9, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHud(ctx: CanvasRenderingContext2D, scene: Scene) {
  ctx.font = HUD_FONT;
  ctx.fillStyle = COLOR.text;
  ctx.textBaseline = "middle";
  const y = 8;
  ctx.textAlign = "left";
  ctx.fillText(`PUNTOS ${scene.score}`, 8, y);
  ctx.textAlign = "center";
  ctx.fillText(`NIVEL ${scene.level}`, W / 2, y);
  // Una rana (círculo verde) por vida, de derecha a izquierda.
  ctx.fillStyle = COLOR.frog;
  for (let i = 0; i < scene.lives; i++) {
    ctx.beginPath();
    ctx.arc(W - 14 - i * 20, y, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Barra de tiempo en el borde inferior de la fila de inicio.
  const ratio = Math.max(0, Math.min(1, scene.timeLeft / scene.timeMax));
  ctx.fillStyle = ratio > 0.5 ? COLOR.timeOk : ratio > 0.25 ? COLOR.timeMid : COLOR.timeLow;
  ctx.fillRect(0, H - 6, W * ratio, 6);
}

/** Dibuja un frame completo de la partida. */
export function drawScene(ctx: CanvasRenderingContext2D, scene: Scene) {
  drawBackground(ctx);
  drawGoals(ctx, scene.goals);
  for (const lane of scene.lanes) {
    lane.entities.forEach((entity, i) => {
      if (entity.type === "log") drawLog(ctx, entity, lane.row);
      else if (entity.type === "turtle") drawTurtles(ctx, entity, lane.row);
      else drawCar(ctx, entity, lane.row, lane.dir, i + lane.row);
    });
  }
  const { frog } = scene;
  const pos = frogPosition(frog);
  drawFrogShape(ctx, (pos.col + 0.5) * CELL, (pos.row + 0.5) * CELL, frog.facing, pos.t);
  drawHud(ctx, scene);
}
