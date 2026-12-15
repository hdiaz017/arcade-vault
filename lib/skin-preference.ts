"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_SKIN, isSkinId, type SkinId } from "@/lib/engine/skins";

// Skin elegido por el jugador, uno por juego: `av_skin_<gameId>` en localStorage.
// Mismo patrón de store de módulo que `lib/auth/session.ts`.

const keyOf = (gameId: string) => `av_skin_${gameId}`;
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb); // cambios desde otras pestañas
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function emit() {
  listeners.forEach((cb) => cb());
}

/** Skin guardado; si falta o no es válido, `DEFAULT_SKIN`. */
function readSkin(gameId: string): SkinId {
  try {
    const raw = localStorage.getItem(keyOf(gameId));
    return isSkinId(raw) ? raw : DEFAULT_SKIN;
  } catch {
    return DEFAULT_SKIN; // almacenamiento bloqueado
  }
}

const getServerSnapshot = () => DEFAULT_SKIN;

export function useSkinPreference(gameId: string): SkinId {
  return useSyncExternalStore(subscribe, () => readSkin(gameId), getServerSnapshot);
}

export function setSkinPreference(gameId: string, skin: SkinId): void {
  try {
    localStorage.setItem(keyOf(gameId), skin);
  } catch {
    // Sin almacenamiento el skin solo dura hasta recargar.
  }
  emit();
}
