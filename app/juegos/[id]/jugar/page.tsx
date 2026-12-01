import type { Metadata } from "next";
import { notFound } from "next/navigation";
import GamePlayer from "@/components/game-player";
import PlayerClient from "@/components/player-client";
import { GAMES, getGame } from "@/lib/data";
import { getPlayableMeta } from "@/lib/engine/meta";

// Igual que el detalle: 404 real para ids desconocidos (params fuera de Suspense).
export const instant = false;

export function generateStaticParams() {
  return GAMES.map((g) => ({ id: g.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/juegos/[id]/jugar">): Promise<Metadata> {
  const { id } = await params;
  const game = getGame(id);
  return { title: game ? `Jugar ${game.title}` : "Juego no encontrado" };
}

export default async function PlayPage({
  params,
}: PageProps<"/juegos/[id]/jugar">) {
  const { id } = await params;
  const game = getGame(id);
  if (!game) notFound();

  // Los juegos reales usan el reproductor común; el resto, la demo.
  // `key`: al pasar de un juego a otro no se arrastra nada de la partida anterior.
  if (getPlayableMeta(game.id)) {
    return <GamePlayer key={game.id} gameId={game.id} title={game.title} />;
  }

  return <PlayerClient gameId={game.id} title={game.title} />;
}
