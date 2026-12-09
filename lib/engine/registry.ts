// Motor de cada juego jugable. Solo se importa desde código cliente.

import type { PlayableId } from "./meta";
import type { CreateGame } from "./types";
import { createArkanoidGame } from "@/lib/arkanoid/engine";
import { createAsteroidsGame } from "@/lib/asteroids/engine";
import { createFroggerGame } from "@/lib/frogger/engine";
import { createTetrisGame } from "@/lib/tetris/engine";

// El tipo obliga a tener los mismos ids que `meta.ts`: ni uno más ni uno menos.
const FACTORIES: Record<PlayableId, CreateGame> = {
  asteroids: createAsteroidsGame,
  tetris: createTetrisGame,
  arkanoid: createArkanoidGame,
  frogger: createFroggerGame,
};

/** Motor de un juego; `undefined` si no tiene. */
export function getGameFactory(id: string): CreateGame | undefined {
  return Object.hasOwn(FACTORIES, id) ? FACTORIES[id as PlayableId] : undefined;
}
