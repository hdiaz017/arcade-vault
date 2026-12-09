import type { Game } from "./types";

// Fichas de los juegos (textos y portada). Cuáles se muestran lo decide la tabla
// `games` de la base: ver `lib/catalog.ts`.
export const GAMES: Game[] = [
  {
    id: "asteroids",
    title: "ASTEROIDS",
    short: "Parte las rocas y sobrevive al campo de asteroides.",
    long: "Tu nave deriva en un espacio sin bordes: lo que sale por un lado vuelve por el otro. Parte cada asteroide en fragmentos más pequeños, atrapa el triple disparo y aguanta nivel tras nivel con solo tres vidas.",
    cat: "SHOOTER",
    cover: "cover-asteroids",
    color: "cyan",
    best: 32500,
    plays: "1.2K",
  },
  {
    id: "tetris",
    title: "TETRIS",
    short: "Encaja piezas, limpia líneas y esquiva la tuerca.",
    long: "Las piezas caen en un pozo de 10 por 20. Muévelas, gíralas y suéltalas para completar líneas: cuatro de golpe valen mucho más. Cada 10 líneas sube el nivel y la caída se acelera. Entre las piezas clásicas se cuela una tuerca con un hueco en el centro.",
    cat: "PUZZLE",
    cover: "cover-tetris",
    color: "magenta",
    best: 48200,
    plays: "1.8K",
  },
  {
    id: "arkanoid",
    title: "ARKANOID",
    short: "Devuelve la bola y rompe todos los bloques.",
    long: "Mueve la pala con el ratón o las flechas para que la bola no caiga. Cada bloque roto vale 10 puntos y cada uno de los 5 niveles acelera la bola. Tienes tres vidas para limpiarlos todos.",
    cat: "ARCADE",
    cover: "cover-arkanoid",
    color: "yellow",
    best: 1980,
    plays: "1.5K",
  },
  {
    id: "frogger",
    title: "FROGGER",
    short: "Cruza la carretera y el río sin convertirte en papilla.",
    long: "Guía a tu rana a través de una carretera repleta de coches y un río de troncos y tortugas flotantes. Llena las cinco bocas del otro lado para completar la ronda; cada nivel acelera el tráfico y acorta el tiempo. Tres vidas y mucho asfalto por delante.",
    cat: "ARCADE",
    cover: "cover-frogger",
    color: "green",
    best: 2400,
    plays: "0.9K",
  },
];
