"use client";

import { useEffect, useState, type PointerEvent } from "react";
import type { TouchButton, TouchLayout } from "@/lib/engine/touch";
import {
  pressVirtualKey,
  releaseAllVirtualKeys,
  releaseVirtualKey,
  subscribeVirtualKeys,
} from "@/lib/engine/virtual-keys";

type Props = { layout: TouchLayout; disabled: boolean };

function TouchKey({ button, disabled }: { button: TouchButton; disabled: boolean }) {
  const { code, label, ariaLabel } = button;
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
    event.preventDefault(); // sin foco ni eventos de ratón emulados
    event.currentTarget.setPointerCapture(event.pointerId);
    pressVirtualKey(code);
  };
  const release = () => releaseVirtualKey(code);

  // Un solo signo es una dirección (tecla cuadrada); una palabra, una acción (redonda).
  const isDirection = label.length === 1;

  return (
    <button
      type="button"
      className={`touch-key ${isDirection ? "dir" : "action pixel"}`}
      aria-label={ariaLabel}
      data-pressed={pressed}
      disabled={disabled}
      onPointerDown={press}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      {/* U+FE0E: que iOS no pinte ◀ y ▶ como emoji. */}
      {isDirection ? `${label}︎` : label}
    </button>
  );
}

/** Mandos en pantalla: cada botón pulsa una tecla virtual mientras se toca. */
export default function TouchControls({ layout, disabled }: Props) {
  useEffect(() => releaseAllVirtualKeys, []);

  return (
    <div className="touch-controls" onContextMenu={(event) => event.preventDefault()}>
      {(["left", "right"] as const).map((side) => (
        <div key={side} className={`touch-group ${side}`}>
          {layout[side].map((button) => (
            <TouchKey key={button.code} button={button} disabled={disabled} />
          ))}
        </div>
      ))}
    </div>
  );
}
