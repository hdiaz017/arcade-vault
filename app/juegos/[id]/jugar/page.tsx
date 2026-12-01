import type { Metadata } from "next";
import { notFound } from "next/navigation";
import GamePlayer from "@/components/game-player";
import { getCatalogGame } from "@/lib/catalog";
import { GAMES } from "@/lib/games";

// Igual que el detalle: 404 real para ids desconocidos (params fuera de Suspense).
export const instant = false;

export function generateStaticParams() {
  return GAMES.map((g) => ({ id: g.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/juegos/[id]/jugar">): Promise<Metadata> {
  const { id } = await params;
  const game = await getCatalogGame(id);
  return { title: game ? `Jugar ${game.title}` : "Juego no encontrado" };
}

export default async function PlayPage({
  params,
}: PageProps<"/juegos/[id]/jugar">) {
  const { id } = await params;
  const game = await getCatalogGame(id);
  if (!game) notFound();

  // `key`: al pasar de un juego a otro no se arrastra nada de la partida anterior.
  return <GamePlayer key={game.id} gameId={game.id} title={game.title} />;
}
