// Teclado de una partida. Las teclas se identifican por `event.code`.
// También recibe las teclas virtuales de los mandos táctiles.

import { subscribeVirtualKeys } from "@/lib/engine/virtual-keys";

/** Lo que el juego puede consultar sobre el teclado. */
export type KeyboardState = {
  /** `true` mientras la tecla siga pulsada. */
  isDown: (code: string) => boolean;
  /** `true` una sola vez por pulsación: al consultarla se consume. */
  pressed: (code: string) => boolean;
};

export type Keyboard = KeyboardState & {
  /** Olvida las teclas mantenidas y las pulsaciones sin consumir. */
  clear: () => void;
  /** Quita los listeners de la ventana y de las teclas virtuales. */
  destroy: () => void;
};

// Teclas con las que el navegador desplazaría la página.
const SCROLL_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"]);

/** En los campos de texto las teclas se escriben: no controlan el juego. */
export const isTextField = (target: EventTarget | null) =>
  target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;

/**
 * Empieza a escuchar el teclado.
 * `isCapturing` indica si la partida está en curso y sin pausa; solo entonces
 * se impide que las flechas y Espacio desplacen la página.
 * `onKeyDown`, opcional, recibe en orden cada pulsación de la partida, incluidas
 * las de la autorrepetición (`repeat`). Tampoco se llama sin `isCapturing`.
 */
export function createKeyboard(
  isCapturing: () => boolean,
  onKeyDown?: (code: string, repeat: boolean) => void,
): Keyboard {
  const held = new Set<string>();
  const justPressed = new Set<string>();
  const listeners = new AbortController();
  const { signal } = listeners;

  const clear = () => {
    held.clear();
    justPressed.clear();
  };

  const press = (code: string, repeat: boolean, capturing: boolean) => {
    // La autorrepetición mantiene la tecla, pero no cuenta como otra pulsación.
    if (!held.has(code) && !repeat) justPressed.add(code);
    held.add(code);
    if (capturing) onKeyDown?.(code, repeat);
  };

  window.addEventListener(
    "keydown",
    (event) => {
      if (isTextField(event.target)) return;
      const capturing = isCapturing();
      if (SCROLL_KEYS.has(event.code) && capturing) event.preventDefault();
      press(event.code, event.repeat, capturing);
    },
    { signal },
  );

  // Soltar se atiende siempre, aunque el foco haya pasado a un campo de texto.
  window.addEventListener("keyup", (event) => held.delete(event.code), { signal });

  // Sin foco no llegan los `keyup`: se olvida todo para que nada quede pulsado.
  window.addEventListener("blur", clear, { signal });

  const unsubscribe = subscribeVirtualKeys(({ type, code }) => {
    if (type === "down") press(code, false, isCapturing());
    else held.delete(code);
  });

  return {
    isDown: (code) => held.has(code),
    // `delete` devuelve true solo si la pulsación estaba pendiente.
    pressed: (code) => justPressed.delete(code),
    clear,
    destroy: () => {
      listeners.abort();
      unsubscribe();
      clear();
    },
  };
}
