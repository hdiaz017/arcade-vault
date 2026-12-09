// Datos de cada juego jugable. Se importan desde el servidor: aquí no entran motores.

import type { TouchButton, TouchLayout } from "./touch";
import type { GameSnapshot } from "./types";
import { START_LIVES as ARKANOID_LIVES } from "@/lib/arkanoid/constants";
import { START_LIVES } from "@/lib/asteroids/constants";
import { START_LIVES as FROGGER_LIVES } from "@/lib/frogger/constants";
import { LINES_LABEL } from "@/lib/tetris/constants";

export type PlayableMeta = {
  controls: string; // etiqueta del Detalle
  initial: GameSnapshot; // HUD antes de que el motor envíe datos
  pauseHint: string; // texto bajo "EN PAUSA"
  needsKeyboard: boolean; // en táctil y sin `touch`: aviso y no se crea el motor
  touchNotice: string;
  skins: boolean; // tiene skins clasico/neon/retro y selector en el reproductor
  touch?: TouchLayout; // con él, el juego se puede jugar en táctil
};

// Botones comunes a varios juegos.
const LEFT: TouchButton = { code: "ArrowLeft", ariaLabel: "Izquierda" };
const RIGHT: TouchButton = { code: "ArrowRight", ariaLabel: "Derecha" };

const META = {
  asteroids: {
    controls: "TECLADO / TÁCTIL",
    initial: { score: 0, level: 1, lives: START_LIVES },
    pauseHint: "PULSA REANUDAR O LA TECLA P",
    needsKeyboard: true,
    touchNotice: "ESTE JUEGO NECESITA TECLADO",
    skins: true,
    touch: {
      up: { code: "ArrowUp", ariaLabel: "Empujar" },
      left: LEFT,
      right: RIGHT,
      a: { code: "Space", ariaLabel: "Disparar" },
    },
  },
  tetris: {
    controls: "TECLADO / TÁCTIL",
    initial: { score: 0, level: 1, lives: null, extra: { label: LINES_LABEL, value: "0" } },
    pauseHint: "PULSA REANUDAR O LA TECLA P",
    needsKeyboard: true,
    touchNotice: "ESTE JUEGO NECESITA TECLADO",
    skins: true,
    touch: {
      up: { code: "ArrowUp", ariaLabel: "Girar" },
      down: { code: "ArrowDown", ariaLabel: "Bajar" },
      left: LEFT,
      right: RIGHT,
      a: { code: "Space", ariaLabel: "Soltar" },
    },
  },
  arkanoid: {
    controls: "TECLADO / RATÓN / TÁCTIL",
    initial: { score: 0, level: 1, lives: ARKANOID_LIVES },
    pauseHint: "PULSA REANUDAR O LA TECLA P",
    needsKeyboard: true,
    touchNotice: "ESTE JUEGO NECESITA TECLADO O RATÓN",
    skins: true,
    touch: { left: LEFT, right: RIGHT },
  },
  frogger: {
    controls: "TECLADO / TÁCTIL",
    initial: { score: 0, level: 1, lives: FROGGER_LIVES },
    pauseHint: "PULSA REANUDAR O LA TECLA P",
    needsKeyboard: true,
    touchNotice: "ESTE JUEGO NECESITA TECLADO",
    skins: true,
    touch: {
      up: { code: "ArrowUp", ariaLabel: "Saltar arriba" },
      down: { code: "ArrowDown", ariaLabel: "Saltar abajo" },
      left: { code: "ArrowLeft", ariaLabel: "Saltar a la izquierda" },
      right: { code: "ArrowRight", ariaLabel: "Saltar a la derecha" },
    },
  },
} satisfies Record<string, PlayableMeta>;

/** Ids de los juegos jugables. */
export type PlayableId = keyof typeof META;

/** Datos de un juego jugable; `undefined` si no tiene motor. */
export function getPlayableMeta(id: string): PlayableMeta | undefined {
  return Object.hasOwn(META, id) ? META[id as PlayableId] : undefined;
}
