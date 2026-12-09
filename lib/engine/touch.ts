// Contrato de los mandos táctiles. Solo tipos y datos: seguro en el servidor.

export type TouchButton = {
  /** `event.code` que pulsa: "ArrowLeft", "Space"… */
  code: string;
  /** Nombre accesible: "Izquierda", "Disparar". */
  ariaLabel: string;
};

/** Los seis botones del mando, siempre en el mismo sitio. */
export type TouchSlot = "up" | "down" | "left" | "right" | "b" | "a";

/** Un hueco sin definir es un botón que el juego no usa: se pinta deshabilitado. */
export type TouchLayout = Partial<Record<TouchSlot, TouchButton>>;
