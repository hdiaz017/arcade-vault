import Link from "next/link";
import SkinPicker from "@/components/skin-picker";
import type { SkinId } from "@/lib/engine/skins";
import type { GameSnapshot } from "@/lib/engine/types";

type Props = GameSnapshot & {
  name: string;
  paused: boolean;
  gameId: string;
  onTogglePause: () => void;
  onEnd: () => void;
  /** Solo en juegos con skins: sin él no se muestra el selector. */
  skin?: { value: SkinId; onChange: (skin: SkinId) => void };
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
        {props.skin && <SkinPicker skin={props.skin.value} onChange={props.skin.onChange} />}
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
