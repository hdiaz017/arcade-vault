// Paletas de ASTEROIDS por skin. Todo color que pinta el juego sale de aquí.

import type { SkinId } from "@/lib/engine/skins";

export type AsteroidsPalette = {
  bg: string;
  ship: string;
  flame: string; // llama del propulsor
  bullet: string;
  asteroid: string;
  powerUp: string; // rombo y "3x" del power-up
  timerText: string; // contador "3x  N.Ns" del triple disparo
  /** Canales "r,g,b" de las chispas; el alfa lo pone cada partícula al desvanecerse. */
  particleRgb: string;
  /** `shadowBlur` en px de nave, asteroides, balas y power-up (0 = sin glow). */
  glow: number;
  lineJoin: CanvasLineJoin;
};

export const ASTEROIDS_SKINS = {
  // Colores del original (references/started-games/02-asteroids).
  clasico: {
    bg: "#000",
    ship: "#fff",
    flame: "rgba(255, 130, 0, 0.85)",
    bullet: "#fff",
    asteroid: "#fff",
    powerUp: "#0ff",
    timerText: "#0ff",
    particleRgb: "255,255,255",
    glow: 0,
    lineJoin: "round",
  },
  // Tokens neón de app/globals.css sobre fondo frío casi negro.
  neon: {
    bg: "#07040f",
    ship: "#00f5ff",
    flame: "rgba(255, 138, 0, 0.9)",
    bullet: "#f5ff00",
    asteroid: "#ff006e",
    powerUp: "#00ff88",
    timerText: "#00ff88",
    particleRgb: "255,61,154",
    glow: 10,
    lineJoin: "round",
  },
  // Fósforo verde: 3 tonos sobre fondo casi negro, sin glow y con esquinas duras.
  retro: {
    bg: "#020a04",
    ship: "#33ff66",
    flame: "#1f9f45",
    bullet: "#33ff66",
    asteroid: "#1f9f45",
    powerUp: "#c8ffd6",
    timerText: "#c8ffd6",
    particleRgb: "51,255,102",
    glow: 0,
    lineJoin: "miter",
  },
} satisfies Record<SkinId, AsteroidsPalette>;
