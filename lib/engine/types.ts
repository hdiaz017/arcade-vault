// Contrato común entre los motores de juego y React.

import type { SkinId } from "./skins";

export type GameSnapshot = {
  score: number;
  level: number;
  lives: number | null; // null: el juego no tiene vidas
  extra?: { label: string; value: string };
};

export type GameCallbacks = {
  onChange: (snapshot: GameSnapshot) => void;
  onGameOver: (finalScore: number) => void;
};

export type GameHandle = {
  setPaused: (paused: boolean) => void;
  end: () => void; // termina la partida (botón FIN)
  restart: () => void;
  destroy: () => void; // cancela el frame y quita los listeners
  /**
   * Cambia el aspecto en vivo sin tocar la partida; en pausa redibuja un frame.
   * Obligatorio en los juegos con `skins: true` en `meta.ts`.
   */
  setSkin?: (skin: SkinId) => void;
};

export type GameOptions = {
  /** Aspecto inicial; sin él, `DEFAULT_SKIN`. */
  skin?: SkinId;
};

export type CreateGame = (
  canvas: HTMLCanvasElement,
  callbacks: GameCallbacks,
  options?: GameOptions,
) => GameHandle;
