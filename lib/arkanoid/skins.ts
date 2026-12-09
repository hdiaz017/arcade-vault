// Paletas de ARKANOID por skin. Todo color que pinta el juego sale de aquí.
// Los sprites se recolorean una vez por skin (ver `recolorSpritesheet` en sprites.ts):
// cada píxel opaco se lleva a una rampa sombra → cuerpo → brillo según su luminosidad.

import type { BlockColor } from "./levels";
import type { SkinId } from "@/lib/engine/skins";

/** Rampa de un sprite: tono de las zonas oscuras, del cuerpo y de los brillos. */
export type SpriteTint = { shadow: string; body: string; light: string };

export type SpriteRecolor = {
  /** `smooth`: degradado continuo por la rampa; `steps`: 3 tonos sin mezcla y alfa duro. */
  mode: "smooth" | "steps";
  blocks: Readonly<Record<BlockColor, SpriteTint>>; // ladrillo y sus frames de explosión
  paddle: SpriteTint;
  ball: SpriteTint;
};

export type ArkanoidPalette = {
  bg: string;
  text: string; // "CARGANDO…", error y victoria
  overlay: string; // velo bajo el aviso de victoria
  /** `null`: se usa el spritesheet original sin tocar. */
  sprites: SpriteRecolor | null;
  /** Glow (`shadowBlur`) de pala y bola; `null` = sin glow. */
  glow: { blur: number; paddle: string; ball: string } | null;
};

// Fósforo verde: dos grupos de ladrillo separados por luminosidad (2,56:1 entre cuerpos).
const PHOSPHOR_A: SpriteTint = { shadow: "#1f9f45", body: "#33ff66", light: "#c8ffd6" };
const PHOSPHOR_B: SpriteTint = { shadow: "#0e5223", body: "#1f9f45", light: "#33ff66" };

export const ARKANOID_SKINS = {
  // Spritesheet y colores del original (references/started-games/04-arkanoid).
  clasico: {
    bg: "#000",
    text: "#fff",
    overlay: "rgba(0,0,0,0.6)",
    sprites: null,
    glow: null,
  },
  // Tokens neón de app/globals.css sobre fondo frío casi negro. Cada fila conserva
  // el tono de su sprite original (el nombre de `BlockColor` no siempre coincide).
  neon: {
    bg: "#07040f",
    text: "#00f5ff",
    overlay: "rgba(7,4,15,0.6)",
    sprites: {
      mode: "smooth",
      blocks: {
        red: { shadow: "#5c0028", body: "#ff006e", light: "#ff7ab3" },
        cyan: { shadow: "#005c32", body: "#00ff88", light: "#9dffd0" }, // sprite verde azulado
        green: { shadow: "#005a5e", body: "#00f5ff", light: "#a6fcff" }, // sprite azul
        magenta: { shadow: "#3f1466", body: "#c04dff", light: "#dcb0ff" }, // sprite violeta
        yellow: { shadow: "#5a5e00", body: "#f5ff00", light: "#fbffa6" },
        hotpink: { shadow: "#5e3300", body: "#ff8a00", light: "#ffc680" }, // sprite naranja
        gray: { shadow: "#2a2d45", body: "#8a8fb5", light: "#e6e9ff" },
      },
      paddle: { shadow: "#006a70", body: "#00f5ff", light: "#e6fdff" },
      ball: { shadow: "#4a4f70", body: "#e6e9ff", light: "#ffffff" },
    },
    glow: { blur: 10, paddle: "#00f5ff", ball: "#e6e9ff" },
  },
  // Monitor de fósforo verde: 3 tonos por sprite, sin glow ni degradados.
  retro: {
    bg: "#020a04",
    text: "#c8ffd6",
    overlay: "rgba(2,10,4,0.6)",
    sprites: {
      mode: "steps",
      // Grupos alternos en las filas del nivel 1 (A, B, A, B, A, B).
      blocks: {
        red: PHOSPHOR_A,
        yellow: PHOSPHOR_B,
        cyan: PHOSPHOR_A,
        magenta: PHOSPHOR_B,
        hotpink: PHOSPHOR_A,
        green: PHOSPHOR_B,
        gray: PHOSPHOR_B,
      },
      paddle: PHOSPHOR_A,
      ball: { shadow: "#33ff66", body: "#c8ffd6", light: "#c8ffd6" },
    },
    glow: null,
  },
} satisfies Record<SkinId, ArkanoidPalette>;
