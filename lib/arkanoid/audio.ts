// Sonidos de una partida de Arkanoid.

import { BOUNCE_SOUND_URL, BREAK_SOUND_URL } from "./constants";

export type GameAudio = {
  playBounce: () => void; // pared, techo y pala
  playBreak: () => void; // bloque roto
  stop: () => void; // corta lo que esté sonando
};

/** Si un sonido no carga o el navegador no deja reproducirlo, no suena y ya está. */
export function createGameAudio(): GameAudio {
  const bounce = new Audio(BOUNCE_SOUND_URL);
  const breaking = new Audio(BREAK_SOUND_URL);
  const playing = new Set<HTMLAudioElement>();

  // Cada efecto suena en una copia, para que puedan solaparse.
  const play = (source: HTMLAudioElement) => {
    const copy = source.cloneNode() as HTMLAudioElement;
    const release = () => {
      playing.delete(copy);
    };
    playing.add(copy);
    copy.addEventListener("ended", release, { once: true });
    // También rechaza si `stop` llega antes de que empiece a sonar.
    copy.play().catch(release);
  };

  return {
    playBounce: () => play(bounce),
    playBreak: () => play(breaking),
    stop: () => {
      for (const copy of playing) copy.pause();
      playing.clear();
    },
  };
}
