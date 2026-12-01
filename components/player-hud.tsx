import Link from "next/link";
import type { GameSnapshot } from "@/lib/engine/types";

type Props = GameSnapshot & {
  name: string;
  paused: boolean;
  gameId: string;
  onTogglePause: () => void;
  onEnd: () => void;
};

export default function Hud(props: Props) {
  const { name, score, lives, level, extra, paused, gameId } = props;
  return (
    <div className="player-hud">
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        <div className="hud-stat">
          <div className="l">Jugador</div>
          <div className="v" style={{ color: "var(--ink)" }}>{name}</div>
        </div>
        <div className="hud-stat">
          <div className="l">Puntuación</div>
          <div className="v">{score.toLocaleString("es-ES")}</div>
        </div>
        {extra && (
          <div className="hud-stat">
            <div className="l">{extra.label}</div>
            <div className="v">{extra.value}</div>
          </div>
        )}
        {lives !== null && (
          <div className="hud-stat lives">
            <div className="l">Vidas</div>
            <div className="v">{"♥ ".repeat(lives).trim() || "—"}</div>
          </div>
        )}
        <div className="hud-stat level">
          <div className="l">Nivel</div>
          <div className="v">{String(level).padStart(2, "0")}</div>
        </div>
      </div>
      <div className="hud-actions">
        <button type="button" className="btn yellow" onClick={props.onTogglePause}>
          {paused ? "REANUDAR" : "PAUSA"}
        </button>
        <button type="button" className="btn magenta" onClick={props.onEnd}>
          FIN
        </button>
        <Link href={`/juegos/${gameId}`} className="btn ghost">
          SALIR
        </Link>
      </div>
    </div>
  );
}
