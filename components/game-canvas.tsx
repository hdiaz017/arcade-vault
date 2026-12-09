import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import type { SkinId } from "@/lib/engine/skins";
import type { CreateGame, GameCallbacks, GameHandle } from "@/lib/engine/types";

type Callbacks = GameCallbacks & {
  /** Se ha creado un motor: lo que quede de la partida anterior ya no vale. */
  onCreate: () => void;
};

type Props = Callbacks & {
  /** Motor del juego: una función estable; si cambia, la partida se reinicia. */
  createGame: CreateGame;
  title: string;
  /** Aquí queda la partida en curso para que el reproductor la controle. */
  gameRef: RefObject<GameHandle | null>;
  /** Skin con el que nace la partida; los cambios posteriores van por `setSkin`. */
  skin?: SkinId;
};

/** Monta el canvas, crea el motor al mostrarse y lo destruye al ocultarse. */
export default function GameCanvas({
  createGame,
  title,
  gameRef,
  skin,
  onCreate,
  onChange,
  onGameOver,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Los callbacks y el skin se guardan en refs: si cambian, la partida no se reinicia.
  const callbacksRef = useRef<Callbacks>({ onCreate, onChange, onGameOver });
  const skinRef = useRef(skin);
  useLayoutEffect(() => {
    callbacksRef.current = { onCreate, onChange, onGameOver };
    skinRef.current = skin;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const callbacks: GameCallbacks = {
      onChange: (snapshot) => callbacksRef.current.onChange(snapshot),
      onGameOver: (finalScore) => callbacksRef.current.onGameOver(finalScore),
    };
    // Sin skin se llama como siempre: los juegos sin skins no reciben opciones.
    const game = skinRef.current
      ? createGame(canvas, callbacks, { skin: skinRef.current })
      : createGame(canvas, callbacks);
    gameRef.current = game;
    callbacksRef.current.onCreate();
    return () => {
      game.destroy();
      gameRef.current = null;
    };
  }, [createGame, gameRef]);

  return <canvas ref={canvasRef} className="game-canvas" aria-label={`Partida de ${title}`} />;
}
