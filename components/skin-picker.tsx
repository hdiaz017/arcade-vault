import { SKIN_IDS, SKIN_LABELS, type SkinId } from "@/lib/engine/skins";

type Props = {
  skin: SkinId;
  onChange: (skin: SkinId) => void;
};

/** Botones CLÁSICO / NEÓN / RETRO: cambian el aspecto sin tocar la partida. */
export default function SkinPicker({ skin, onChange }: Props) {
  return (
    <div className="skin-picker" role="group" aria-label="Aspecto del juego">
      {SKIN_IDS.map((id) => (
        <button
          key={id}
          type="button"
          className="btn skin-opt"
          aria-pressed={id === skin}
          onClick={() => onChange(id)}
        >
          {SKIN_LABELS[id]}
        </button>
      ))}
    </div>
  );
}
