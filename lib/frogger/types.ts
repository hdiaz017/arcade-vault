// Tipos del motor de Frogger. No se exportan fuera de `lib/frogger/`.

export type Direction = "up" | "down" | "left" | "right";

export type EntityType = "car" | "truck" | "log" | "turtle";

export type Entity = {
  col: number; // columna del borde izquierdo, en celdas (con decimales)
  width: number; // celdas
  type: EntityType;
  submerged?: boolean; // solo tortugas
  cycleOffset?: number; // solo tortugas: desfase en el ciclo de inmersión, en s
};

export type Lane = {
  row: number;
  speed: number; // celdas por segundo
  dir: 1 | -1;
  entities: Entity[];
  length: number; // celdas del carril para el loop continuo
};

export type Frog = {
  col: number;
  row: number;
  animating: boolean;
  animT: number; // s transcurridos del salto
  targetCol: number;
  targetRow: number;
  facing: Direction;
};
