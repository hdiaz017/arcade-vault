"use client";

import { useEffect, useState, type PointerEvent } from "react";
import type { TouchLayout, TouchSlot } from "@/lib/engine/touch";
import {
  pressVirtualKey,
  releaseAllVirtualKeys,
  releaseVirtualKey,
  subscribeVirtualKeys,
} from "@/lib/engine/virtual-keys";

type Props = { layout: TouchLayout; disabled: boolean };

// Texto visible y nombre accesible (si el juego no lo usa) de cada hueco del mando.
const SLOTS: Record<TouchSlot, { label: string; unused: string }> = {
  up: { label: "▲", unused: "Arriba (sin uso)" },
  down: { label: "▼", unused: "Abajo (sin uso)" },
  left: { label: "◀", unused: "Izquierda (sin uso)" },
  right: { label: "▶", unused: "Derecha (sin uso)" },
  b: { label: "B", unused: "B (sin uso)" },
  a: { label: "A", unused: "A (sin uso)" },
};

const PAD: TouchSlot[] = ["up", "left", "right", "down"];
const ACTIONS: TouchSlot[] = ["b", "a"];

function TouchKey({ slot, layout, disabled }: { slot: TouchSlot; layout: TouchLayout; disabled: boolean }) {
  const button = layout[slot];
  const code = button?.code;
  const { label, unused } = SLOTS[slot];
  const [pressed, setPressed] = useState(false);

  // El brillo sigue al bus: también se apaga si otro suelta todas las teclas.
  useEffect(
    () =>
      subscribeVirtualKeys((event) => {
        if (event.code === code) setPressed(event.type === "down");
      }),
    [code],
  );

  // `:active` solo marca el primer dedo; por eso el estado va en `data-pressed`.
  const press = (event: PointerEvent<HTMLButtonElement>) => {
    if (!code) return;
    event.preventDefault(); // sin foco ni eventos de ratón emulados
    event.currentTarget.setPointerCapture(event.pointerId);
    pressVirtualKey(code);
  };
  const release = () => {
    if (code) releaseVirtualKey(code);
  };

  const isAction = slot === "a" || slot === "b";

  return (
    <button
      type="button"
      className={`touch-key ${slot} ${isAction ? "action pixel" : "dir"}`}
      aria-label={button?.ariaLabel ?? unused}
      data-pressed={pressed}
      disabled={disabled || !button}
      onPointerDown={press}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      {/* U+FE0E: que iOS no pinte ◀ y ▶ como emoji. */}
      {isAction ? label : `${label}\uFE0E`}
    </button>
  );
}

/**
 * Mando en pantalla, igual en todos los juegos: cruceta a la izquierda y B, A a
 * la derecha. Un botón sin definir en `layout` sigue en su sitio, deshabilitado.
 */
export default function TouchControls({ layout, disabled }: Props) {
  useEffect(() => releaseAllVirtualKeys, []);

  return (
    <div className="touch-controls" onContextMenu={(event) => event.preventDefault()}>
      <div className="touch-pad">
        {PAD.map((slot) => (
          <TouchKey key={slot} slot={slot} layout={layout} disabled={disabled} />
        ))}
      </div>
      <div className="touch-actions">
        {ACTIONS.map((slot) => (
          <TouchKey key={slot} slot={slot} layout={layout} disabled={disabled} />
        ))}
      </div>
    </div>
  );
}
