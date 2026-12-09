// Paletas de FROGGER por skin. Todo color que pinta el juego sale de aquí.

import type { SkinId } from "@/lib/engine/skins";

export type FroggerPalette = {
  bg: string;
  goalWall: string; // muro de la fila de metas (detrás del HUD de texto)
  goalMouth: string; // interior de las bocas
  goalEdge: string; // marco de las bocas
  river: string;
  riverWave: string; // rayas de oleaje
  safe: string; // franja central y de salida
  safeLight: string; // borde superior de las zonas seguras
  road: string;
  roadLine: string; // líneas discontinuas entre carriles
  frog: string; // cuerpo de la rana y vidas del HUD
  frogDark: string; // patas
  eyeWhite: string;
  eyeBlack: string;
  /** Colores de los coches; se alternan por carril y posición. */
  cars: readonly [string, string, string];
  carShine: string; // parabrisas de los coches
  wheel: string;
  truck: string;
  truckCab: string;
  log: string;
  logLine: string; // vetas del tronco
  turtle: string;
  turtleScale: string; // dibujo del caparazón
  turtleSubmerged: string; // aro de la tortuga sumergida
  text: string; // HUD del canvas
  timeOk: string; // barra de tiempo > 50 %
  timeMid: string; // > 25 %
  timeLow: string;
  /** `shadowBlur` en px de la rana y los vehículos (0 = sin glow). */
  glow: number;
};

export const FROGGER_SKINS = {
  // Aspecto original del juego.
  clasico: {
    bg: "#000",
    goalWall: "#1b5e20",
    goalMouth: "#0d3b13",
    goalEdge: "#ffd54f",
    river: "#0b2a5e",
    riverWave: "#14408a",
    safe: "#1b5e20",
    safeLight: "#2e7d32",
    road: "#111111",
    roadLine: "#3a3a3a",
    frog: "#76ff03",
    frogDark: "#33a000",
    eyeWhite: "#ffffff",
    eyeBlack: "#000000",
    cars: ["#e53935", "#fdd835", "#1e88e5"],
    carShine: "rgba(255,255,255,0.35)",
    wheel: "#000000",
    truck: "#9e9e9e",
    truckCab: "#d32f2f",
    log: "#8d5a2b",
    logLine: "#5d3a1a",
    turtle: "#43a047",
    turtleScale: "#2e7d32",
    turtleSubmerged: "rgba(67,160,71,0.45)",
    text: "#ffffff",
    timeOk: "#66bb6a",
    timeMid: "#fdd835",
    timeLow: "#e53935",
    glow: 0,
  },
  // Tokens neón de app/globals.css sobre fondo frío casi negro.
  neon: {
    bg: "#07040f",
    goalWall: "#1a0b2e",
    goalMouth: "#07040f",
    goalEdge: "#f5ff00",
    river: "#061a33",
    riverWave: "#0d3a66",
    safe: "#0e0a1f",
    safeLight: "#00ff88",
    road: "#0e0a1f",
    roadLine: "#2e2457",
    frog: "#00ff88",
    frogDark: "#00b862",
    eyeWhite: "#e6e9ff",
    eyeBlack: "#07040f",
    cars: ["#ff006e", "#f5ff00", "#00f5ff"],
    carShine: "rgba(255,255,255,0.4)",
    wheel: "#07040f",
    truck: "#8a8fb5",
    truckCab: "#ff006e",
    log: "#c25500", // naranja tostado: la rana encima queda ≥ 3:1
    logLine: "#4a1f00",
    turtle: "#a83cff",
    turtleScale: "#3f1466",
    turtleSubmerged: "rgba(168,60,255,0.45)",
    text: "#00f5ff",
    timeOk: "#00ff88",
    timeMid: "#f5ff00",
    timeLow: "#ff006e",
    glow: 10,
  },
  // Fósforo verde: la rana es el tono más claro; sin glow ni transparencias.
  retro: {
    bg: "#020a04",
    goalWall: "#0a2412",
    goalMouth: "#020a04",
    goalEdge: "#33ff66",
    river: "#04140a",
    riverWave: "#0a2412",
    safe: "#0a2412",
    safeLight: "#1f9f45",
    road: "#020a04",
    roadLine: "#0a2412",
    frog: "#c8ffd6",
    frogDark: "#33ff66",
    eyeWhite: "#020a04",
    eyeBlack: "#c8ffd6",
    cars: ["#33ff66", "#1f9f45", "#33ff66"],
    carShine: "#020a04",
    wheel: "#0a2412",
    truck: "#1f9f45",
    truckCab: "#33ff66",
    log: "#1f9f45",
    logLine: "#04140a",
    turtle: "#1f9f45",
    turtleScale: "#04140a",
    turtleSubmerged: "#0e5223",
    text: "#c8ffd6",
    timeOk: "#33ff66",
    timeMid: "#1f9f45",
    timeLow: "#c8ffd6",
    glow: 0,
  },
} satisfies Record<SkinId, FroggerPalette>;
