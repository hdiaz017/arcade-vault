// Catálogo de juegos. Solo se importa desde el servidor.

import { cacheLife } from "next/cache";
import { getPlayableMeta } from "@/lib/engine/meta";
import { GAMES } from "@/lib/games";
import { listGames } from "@/lib/scores/queries";
import { createPublicClient } from "@/lib/supabase/public";
import type { Game } from "@/lib/types";

/**
 * Juegos registrados en la tabla `games`, en orden de alta. Solo salen los que
 * además tienen ficha (`lib/games.ts`) y motor (`lib/engine/meta.ts`).
 */
export async function getCatalog(): Promise<Game[]> {
  "use cache";
  cacheLife("minutes");

  const result = await listGames(createPublicClient());
  // Lanzar evita guardar en caché un catálogo vacío por un fallo puntual.
  if (!result.ok) throw new Error("No se pudo cargar el catálogo de juegos");

  return result.data.flatMap(({ id, title }) => {
    const game = GAMES.find((g) => g.id === id);
    return game && getPlayableMeta(id) ? [{ ...game, title }] : [];
  });
}

export async function getCatalogGame(id: string): Promise<Game | undefined> {
  const games = await getCatalog();
  return games.find((g) => g.id === id);
}
