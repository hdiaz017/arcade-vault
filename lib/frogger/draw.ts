// Dibujo de Frogger con primitivas de canvas. Sin estado ni imágenes.
// Los colores salen de la paleta del skin (`skins.ts`).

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
import type { FroggerPalette } from "./skins";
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

/** Activa el glow del skin con `color`; con glow 0 no toca el contexto. */
function setGlow(ctx: CanvasRenderingContext2D, p: FroggerPalette, color: string) {
  if (p.glow === 0) return;
  ctx.shadowColor = color;
  ctx.shadowBlur = p.glow;
}

function clearGlow(ctx: CanvasRenderingContext2D, p: FroggerPalette) {
  if (p.glow !== 0) ctx.shadowBlur = 0;
}

function drawBackground(ctx: CanvasRenderingContext2D, p: FroggerPalette) {
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);

  // Fila de metas: muro verde con las 5 bocas.
  ctx.fillStyle = p.goalWall;
  ctx.fillRect(0, ROW_GOALS * CELL, W, CELL);
  // Río
  ctx.fillStyle = p.river;
  ctx.fillRect(0, ROW_RIVER_TOP * CELL, W, (ROW_RIVER_BOT - ROW_RIVER_TOP + 1) * CELL);
  ctx.fillStyle = p.riverWave;
  for (let row = ROW_RIVER_TOP; row <= ROW_RIVER_BOT; row++) {
    for (let col = row % 2; col < COLS; col += 2) {
      ctx.fillRect(col * CELL + 8, row * CELL + CELL - 8, 24, 2);
    }
  }
  // Zonas seguras
  ctx.fillStyle = p.safe;
  ctx.fillRect(0, ROW_SAFE_MID * CELL, W, CELL);
  ctx.fillRect(0, ROW_START * CELL, W, CELL);
  ctx.fillStyle = p.safeLight;
  ctx.fillRect(0, ROW_SAFE_MID * CELL, W, 4);
  ctx.fillRect(0, ROW_START * CELL, W, 4);
  // Carretera, con líneas discontinuas entre carriles
  ctx.fillStyle = p.road;
  ctx.fillRect(0, ROW_ROAD_TOP * CELL, W, (ROW_ROAD_BOT - ROW_ROAD_TOP + 1) * CELL);
  ctx.fillStyle = p.roadLine;
  for (let row = ROW_ROAD_TOP + 1; row <= ROW_ROAD_BOT; row++) {
    for (let x = 0; x < W; x += 40) ctx.fillRect(x + 8, row * CELL - 1, 24, 2);
  }
}

function drawGoals(ctx: CanvasRenderingContext2D, p: FroggerPalette, goals: boolean[]) {
  // La franja superior de la fila queda para el HUD de texto.
  const y = ROW_GOALS * CELL + 16;
  const h = CELL - 16;
  GOAL_COLS.forEach((startCol, i) => {
    const x = startCol * CELL;
    const w = GOAL_WIDTH * CELL;
    ctx.fillStyle = p.goalMouth;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = p.goalEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    if (goals[i]) drawFrogShape(ctx, p, x + w / 2, y + h / 2, "up", 0, 0.7);
  });
}

function drawCar(
  ctx: CanvasRenderingContext2D,
  p: FroggerPalette,
  e: Entity,
  row: number,
  dir: 1 | -1,
  index: number,
) {
  const x = e.col * CELL;
  const y = row * CELL + 6;
  const w = e.width * CELL - 4;
  const h = CELL - 12;
  // Glow solo en la carrocería; ruedas y parabrisas van sin él.
  if (e.type === "truck") {
    setGlow(ctx, p, p.truckCab);
    ctx.fillStyle = p.truck;
    ctx.fillRect(x + 2, y, w, h);
    // La cabina va delante, según el sentido de la marcha.
    ctx.fillStyle = p.truckCab;
    const cabW = CELL - 8;
    ctx.fillRect(dir === 1 ? x + 2 + w - cabW : x + 2, y, cabW, h);
    clearGlow(ctx, p);
  } else {
    const color = p.cars[index % p.cars.length];
    setGlow(ctx, p, color);
    ctx.fillStyle = color;
    ctx.fillRect(x + 2, y, w, h);
    clearGlow(ctx, p);
    ctx.fillStyle = p.carShine;
    ctx.fillRect(x + 2 + (dir === 1 ? w - 10 : 4), y + 3, 6, h - 6);
  }
  ctx.fillStyle = p.wheel;
  const wheelXs = [x + 8, x + 2 + w - 8];
  for (const wx of wheelXs) {
    ctx.beginPath();
    ctx.arc(wx, y, 3.5, 0, Math.PI * 2);
    ctx.arc(wx, y + h, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLog(ctx: CanvasRenderingContext2D, p: FroggerPalette, e: Entity, row: number) {
  const x = e.col * CELL;
  const y = row * CELL + 6;
  const w = e.width * CELL - 4;
  const h = CELL - 12;
  ctx.fillStyle = p.log;
  ctx.fillRect(x + 2, y, w, h);
  ctx.fillStyle = p.logLine;
  for (let lx = x + 14; lx < x + w - 6; lx += 18) ctx.fillRect(lx, y + 3, 2, h - 6);
}

function drawTurtles(ctx: CanvasRenderingContext2D, p: FroggerPalette, e: Entity, row: number) {
  for (let i = 0; i < e.width; i++) {
    const cx = (e.col + i + 0.5) * CELL;
    const cy = (row + 0.5) * CELL;
    ctx.beginPath();
    ctx.arc(cx, cy, 15, 0, Math.PI * 2);
    if (e.submerged) {
      ctx.strokeStyle = p.turtleSubmerged;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = p.turtle;
      ctx.fill();
      ctx.strokeStyle = p.turtleScale;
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
  p: FroggerPalette,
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
  ctx.fillStyle = p.frogDark;
  for (const sx of [-1, 1]) {
    ctx.beginPath(); // patas delanteras
    ctx.ellipse(sx * (12 + 3 * spread), -8 - 4 * spread, 4, 6, sx * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath(); // patas traseras
    ctx.ellipse(sx * (12 + 3 * spread), 8 + 5 * spread, 4, 7, -sx * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = p.frog;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const sx of [-1, 1]) {
    ctx.fillStyle = p.eyeWhite;
    ctx.beginPath();
    ctx.arc(sx * 6, -8, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.eyeBlack;
    ctx.beginPath();
    ctx.arc(sx * 6, -9, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHud(ctx: CanvasRenderingContext2D, p: FroggerPalette, scene: Scene) {
  ctx.font = HUD_FONT;
  ctx.fillStyle = p.text;
  ctx.textBaseline = "middle";
  const y = 8;
  ctx.textAlign = "left";
  ctx.fillText(`PUNTOS ${scene.score}`, 8, y);
  ctx.textAlign = "center";
  ctx.fillText(`NIVEL ${scene.level}`, W / 2, y);
  // Una rana (círculo verde) por vida, de derecha a izquierda.
  ctx.fillStyle = p.frog;
  for (let i = 0; i < scene.lives; i++) {
    ctx.beginPath();
    ctx.arc(W - 14 - i * 20, y, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Barra de tiempo en el borde inferior de la fila de inicio.
  const ratio = Math.max(0, Math.min(1, scene.timeLeft / scene.timeMax));
  ctx.fillStyle = ratio > 0.5 ? p.timeOk : ratio > 0.25 ? p.timeMid : p.timeLow;
  ctx.fillRect(0, H - 6, W * ratio, 6);
}

/** Dibuja un frame completo de la partida con la paleta del skin. */
export function drawScene(ctx: CanvasRenderingContext2D, scene: Scene, p: FroggerPalette) {
  drawBackground(ctx, p);
  drawGoals(ctx, p, scene.goals);
  for (const lane of scene.lanes) {
    lane.entities.forEach((entity, i) => {
      if (entity.type === "log") drawLog(ctx, p, entity, lane.row);
      else if (entity.type === "turtle") drawTurtles(ctx, p, entity, lane.row);
      else drawCar(ctx, p, entity, lane.row, lane.dir, i + lane.row);
    });
  }
  const { frog } = scene;
  const pos = frogPosition(frog);
  setGlow(ctx, p, p.frog);
  drawFrogShape(ctx, p, (pos.col + 0.5) * CELL, (pos.row + 0.5) * CELL, frog.facing, pos.t);
  clearGlow(ctx, p);
  drawHud(ctx, p, scene);
}
