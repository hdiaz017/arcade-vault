"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import CrtFrame, { CrtPause } from "@/components/crt-frame";
import GameCanvas from "@/components/game-canvas";
import GameOverModal from "@/components/game-over-modal";
import Hud from "@/components/player-hud";
import TouchControls from "@/components/touch-controls";
import { isTextField } from "@/lib/engine/keyboard";
import { getPlayableMeta } from "@/lib/engine/meta";
import { getGameFactory } from "@/lib/engine/registry";
import type { SkinId } from "@/lib/engine/skins";
import type { GameHandle } from "@/lib/engine/types";
import { releaseAllVirtualKeys } from "@/lib/engine/virtual-keys";
import { saveScore } from "@/lib/scores/queries";
import { canSaveScore } from "@/lib/scores/rules";
import { useSession } from "@/lib/auth/session";
import { setSkinPreference, useSkinPreference } from "@/lib/skin-preference";
import { createClient } from "@/lib/supabase/client";

type Props = { gameId: string; title: string };

type SaveState = "idle" | "saving" | "saved" | "error" | "reserved";

const TOUCH_QUERY = "(hover: none) and (pointer: coarse)";
const TOUCH_PAUSE_HINT = "PULSA REANUDAR"; // en un móvil no hay tecla P

function subscribeTouch(onChange: () => void) {
  const query = window.matchMedia(TOUCH_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const isTouchDevice = () => window.matchMedia(TOUCH_QUERY).matches;

// En el servidor no se sabe: hasta saberlo no se crea ningún juego que dependa de ello.
const unknownDevice = () => null;

// Un botón con el foco se volvería a activar al pulsar Espacio durante la partida.
function releaseFocus() {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

/** Reproductor de un juego real. Quien lo usa debe darle `key={gameId}`. */
export default function GamePlayer({ gameId, title }: Props) {
  const meta = getPlayableMeta(gameId);
  const createGame = getGameFactory(gameId);
  if (!meta || !createGame) throw new Error(`El juego "${gameId}" no es jugable`);

  const user = useSession();
  const storedSkin = useSkinPreference(gameId);
  // Los juegos sin skins no reciben skin: se crean y se ven como siempre.
  const skin = meta.skins ? storedSkin : undefined;
  const touch = useSyncExternalStore<boolean | null>(
    subscribeTouch,
    isTouchDevice,
    unknownDevice,
  );
  const playable = !meta.needsKeyboard || touch === false || meta.touch !== undefined;
  const needsTouchNotice = !playable && touch === true;
  // Mandos en pantalla: solo en táctil y si el juego los declara.
  const touchLayout = touch === true ? meta.touch : undefined;
  const gameRef = useRef<GameHandle | null>(null);
  const [snapshot, setSnapshot] = useState(meta.initial);
  const [paused, setPaused] = useState(false);
  const [finalScore, setFinalScore] = useState<number | null>(null);
  const [nameEdit, setNameEdit] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const matchRef = useRef(0); // identifica la partida a la que pertenece un guardado
  const savingRef = useRef(false); // bloquea un segundo envío antes de que React repinte

  const name = nameEdit ?? user?.name ?? "INVITADO";
  const over = finalScore !== null;

  useEffect(() => {
    gameRef.current?.setPaused(paused);
  }, [paused]);

  // Con los mandos deshabilitados no llega el `pointerup`: se suelta todo aquí.
  useEffect(() => {
    if (paused || over) releaseAllVirtualKeys();
  }, [paused, over]);

  // Cambio de skin en vivo: no reinicia la partida ni quita la pausa.
  useEffect(() => {
    if (skin) gameRef.current?.setSkin?.(skin);
  }, [skin]);

  const changeSkin = (value: SkinId) => {
    releaseFocus();
    setSkinPreference(gameId, value);
  };

  // Tecla P y pausa automática; sin partida en curso no hacen nada.
  useEffect(() => {
    if (!playable || over) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "KeyP" || event.repeat || isTextField(event.target)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return; // atajos del navegador
      setPaused((p) => !p);
    };
    const onBlur = () => setPaused(true);
    const onVisibilityChange = () => {
      if (document.hidden) setPaused(true);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [playable, over]);

  const togglePause = () => {
    releaseFocus();
    if (playable && !over) setPaused((p) => !p);
  };

  // El motor responde con `onGameOver`, igual que cuando la partida termina sola.
  const end = () => {
    releaseFocus();
    gameRef.current?.end();
  };

  const handleGameOver = (score: number) => {
    setFinalScore(score);
    setPaused(false);
  };

  // Al volver a la ruta React conserva el estado: hay que limpiarlo.
  const resetMatchState = () => {
    matchRef.current += 1;
    savingRef.current = false;
    setPaused(false);
    setFinalScore(null);
    setSaveState("idle");
  };

  const restart = () => {
    gameRef.current?.restart();
    resetMatchState();
  };

  const save = async (score: number) => {
    if (savingRef.current || saveState === "saved") return;
    if (!canSaveScore(name, score)) return;
    const supabase = createClient();
    const match = matchRef.current;
    savingRef.current = true;
    setSaveState("saving");
    const result = await saveScore(supabase, {
      gameId,
      name,
      score,
      userId: user?.id,
    });
    if (match !== matchRef.current) return; // ya empezó otra partida
    savingRef.current = false;
    setSaveState(
      result.ok ? "saved" : result.reason === "name-reserved" ? "reserved" : "error",
    );
  };

  return (
    <div className={`av-player fade-in${touchLayout ? " is-touch" : ""}`}>
      <Hud
        name={name}
        score={snapshot.score}
        lives={snapshot.lives}
        level={snapshot.level}
        extra={snapshot.extra}
        paused={paused}
        gameId={gameId}
        onTogglePause={togglePause}
        onEnd={end}
        skin={skin && { value: skin, onChange: changeSkin }}
      />
      <div className="crt-slot">
        <CrtFrame title={title}>
          {playable && (
            <GameCanvas
              createGame={createGame}
              title={title}
              gameRef={gameRef}
              skin={skin}
              onCreate={resetMatchState}
              onChange={setSnapshot}
              onGameOver={handleGameOver}
            />
          )}
          {needsTouchNotice && (
            <div className="crt-content">
              <div className="pixel neon-yellow" style={{ fontSize: 16, lineHeight: 1.8, padding: 24 }}>
                {meta.touchNotice}
              </div>
            </div>
          )}
          {paused && !over && (
            <CrtPause hint={touch ? TOUCH_PAUSE_HINT : meta.pauseHint} />
          )}
        </CrtFrame>
      </div>
      {touchLayout && <TouchControls layout={touchLayout} disabled={paused || over} />}
      {finalScore !== null && (
        <GameOverModal
          score={finalScore}
          name={name}
          saved={saveState === "saved"}
          saving={saveState === "saving"}
          error={saveState === "error"}
          nameReserved={saveState === "reserved"}
          nameLocked={!!user}
          canSave={canSaveScore(name, finalScore)}
          onName={setNameEdit}
          onSave={() => save(finalScore)}
          onRestart={restart}
        />
      )}
    </div>
  );
}
