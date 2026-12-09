// Teclas virtuales: los mandos táctiles las pulsan y `createKeyboard` las
// escucha. Solo cliente.

type VirtualKeyEvent = { type: "down" | "up"; code: string };
type Listener = (event: VirtualKeyEvent) => void;

const listeners = new Set<Listener>();
const pressedCodes = new Set<string>();

const emit = (event: VirtualKeyEvent) => {
  for (const listener of listeners) listener(event);
};

export function pressVirtualKey(code: string): void {
  // Repetir una tecla ya pulsada no emite nada: no se emula la autorrepetición.
  if (pressedCodes.has(code)) return;
  pressedCodes.add(code);
  emit({ type: "down", code });
}

export function releaseVirtualKey(code: string): void {
  // `delete` devuelve false si ya estaba suelta (p. ej. tras soltarlas todas).
  if (pressedCodes.delete(code)) emit({ type: "up", code });
}

export function releaseAllVirtualKeys(): void {
  for (const code of [...pressedCodes]) releaseVirtualKey(code);
}

/** Devuelve la función que da de baja al oyente. */
export function subscribeVirtualKeys(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
