// Paletas de TETRIS por skin. Todo color que pinta el juego sale de aquí.

import type { SkinId } from "@/lib/engine/skins";

/**
 * Relleno de un bloque: `solid` macizo; `hollow` marco con hueco grande; `dot` con un
 * hueco pequeño en el centro; `bar` con una ranura horizontal. Los huecos usan el color
 * del pozo y sirven para distinguir piezas en paletas monocromas.
 */
export type BlockPattern = "solid" | "hollow" | "dot" | "bar";

export type PieceStyle = { color: string; pattern: BlockPattern };

/** Un estilo por tipo de pieza, en el orden de `PIECE_SHAPES` (I, O, T, S, Z, J, L, tuerca). */
type PieceStyles = readonly [
  PieceStyle,
  PieceStyle,
  PieceStyle,
  PieceStyle,
  PieceStyle,
  PieceStyle,
  PieceStyle,
  PieceStyle,
];

export type TetrisPalette = {
  bg: string;
  well: string; // fondo del pozo y del recuadro "SIGUIENTE"; también los huecos de los bloques
  border: string; // borde del pozo y del recuadro
  grid: string;
  /** Franja de brillo en lo alto de cada bloque; `null` = sin brillo. */
  highlight: string | null;
  label: string; // "SIGUIENTE" y "CONTROLES"
  controls: string; // lista de controles
  /** Índice = tipo de pieza − 1. */
  pieces: PieceStyles;
  /** `shadowBlur` en px de la pieza que cae y la siguiente (0 = sin glow). */
  glow: number;
};

const solid = (color: string): PieceStyle => ({ color, pattern: "solid" });

export const TETRIS_SKINS = {
  // Colores del original (references/started-games/03-tetris), tema oscuro.
  clasico: {
    bg: "#0f0f17",
    well: "#1a1a25",
    border: "#2a2a3a",
    grid: "#22222e",
    highlight: "rgba(255,255,255,0.12)",
    label: "#555570",
    controls: "#888",
    pieces: [
      solid("#4dd0e1"), // I
      solid("#ffd54f"), // O
      solid("#ba68c8"), // T
      solid("#81c784"), // S
      solid("#e57373"), // Z
      solid("#90caf9"), // J
      solid("#ffb74d"), // L
      solid("#9e9e9e"), // tuerca
    ],
    glow: 0,
  },
  // Tokens neón de app/globals.css sobre fondo frío casi negro.
  neon: {
    bg: "#07040f",
    well: "#0e0a1f",
    border: "#2e2457",
    grid: "#181230",
    highlight: "rgba(255,255,255,0.18)",
    label: "#ff006e",
    controls: "#8a8fb5",
    pieces: [
      solid("#00f5ff"), // I
      solid("#f5ff00"), // O
      solid("#c04dff"), // T
      solid("#00ff88"), // S
      solid("#ff006e"), // Z
      solid("#4d7cff"), // J
      solid("#ff8a00"), // L
      solid("#e6e9ff"), // tuerca
    ],
    glow: 10,
  },
  // Fósforo verde: dos tonos de pieza × cuatro patrones, sin glow ni brillo.
  retro: {
    bg: "#020a04",
    well: "#04140a",
    border: "#1f9f45",
    grid: "#0a2412",
    highlight: null,
    label: "#1f9f45",
    controls: "#33ff66",
    pieces: [
      { color: "#33ff66", pattern: "solid" }, // I
      { color: "#1f9f45", pattern: "solid" }, // O
      { color: "#33ff66", pattern: "hollow" }, // T
      { color: "#1f9f45", pattern: "hollow" }, // S
      { color: "#33ff66", pattern: "dot" }, // Z
      { color: "#1f9f45", pattern: "dot" }, // J
      { color: "#33ff66", pattern: "bar" }, // L
      { color: "#1f9f45", pattern: "bar" }, // tuerca
    ],
    glow: 0,
  },
} satisfies Record<SkinId, TetrisPalette>;
