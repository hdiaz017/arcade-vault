// Datos de cada juego jugable. Se importan desde el servidor: aquí no entran motores.

import type { GameSnapshot } from "./types";
import { START_LIVES as ARKANOID_LIVES } from "@/lib/arkanoid/constants";
import { START_LIVES } from "@/lib/asteroids/constants";
import { LINES_LABEL } from "@/lib/tetris/constants";

export type PlayableMeta = {
  controls: string; // etiqueta del Detalle
  initial: GameSnapshot; // HUD antes de que el motor envíe datos
  pauseHint: string; // texto bajo "EN PAUSA"
  needsKeyboard: boolean; // en táctil: aviso y no se crea el motor
  touchNotice: string;
  skins: boolean; // tiene skins clasico/neon/retro y selector en el reproductor
};

const META = {
  asteroids: {
    controls: "TECLADO",
    initial: { score: 0, level: 1, lives: START_LIVES },
    pauseHint: "PULSA REANUDAR O LA TECLA P",
    needsKeyboard: true,
    touchNotice: "ESTE JUEGO NECESITA TECLADO",
    skins: true,
  },
  tetris: {
    controls: "TECLADO",
    initial: { score: 0, level: 1, lives: null, extra: { label: LINES_LABEL, value: "0" } },
    pauseHint: "PULSA REANUDAR O LA TECLA P",
    needsKeyboard: true,
    touchNotice: "ESTE JUEGO NECESITA TECLADO",
    skins: false,
  },
  arkanoid: {
    controls: "TECLADO / RATÓN",
    initial: { score: 0, level: 1, lives: ARKANOID_LIVES },
    pauseHint: "PULSA REANUDAR O LA TECLA P",
    needsKeyboard: true,
    touchNotice: "ESTE JUEGO NECESITA TECLADO O RATÓN",
    skins: false,
  },
} satisfies Record<string, PlayableMeta>;

/** Ids de los juegos jugables. */
export type PlayableId = keyof typeof META;

/** Datos de un juego jugable; `undefined` si no tiene motor. */
export function getPlayableMeta(id: string): PlayableMeta | undefined {
  return Object.hasOwn(META, id) ? META[id as PlayableId] : undefined;
}
