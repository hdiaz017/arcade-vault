// Contrato de los mandos táctiles. Solo tipos y datos: seguro en el servidor.

export type TouchButton = {
  /** `event.code` que pulsa: "ArrowLeft", "Space"… */
  code: string;
  /** Texto visible: "◀", "DISPARO". */
  label: string;
  /** Nombre accesible: "Izquierda", "Disparar". */
  ariaLabel: string;
};

export type TouchLayout = {
  /** Grupo bajo el pulgar izquierdo. */
  left: TouchButton[];
  /** Grupo bajo el pulgar derecho. */
  right: TouchButton[];
};
