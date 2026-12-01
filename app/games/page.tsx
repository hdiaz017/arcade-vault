import type { Metadata } from "next";
import LibraryClient from "@/components/library-client";
import { getCatalog } from "@/lib/catalog";

export const metadata: Metadata = { title: "Biblioteca" };

export default async function GamesPage() {
  const games = await getCatalog();

  return (
    <div className="fade-in">
      <section className="av-hero">
        <h1 className="flicker">ARCADE VAULT</h1>
        <div className="sub">
          INSERTA UNA MONEDA PARA JUGAR <span className="blink">_</span>
        </div>
      </section>
      <LibraryClient games={games} />
    </div>
  );
}
