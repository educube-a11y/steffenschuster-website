import type { Metadata } from "next";
import { Nav } from "@/components/Nav";
import { MOTIVE } from "@/lib/malvorlagen";
import { Bestaetigung } from "./Bestaetigung";
import "../malvorlagen.css";

export const metadata: Metadata = { title: "Eure Malvorlagen — Clara & Äffchen", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string | string[] }> }) {
  const { t } = await searchParams;
  return (
    <div className="mv">
      <Nav />
      <main>
        <Bestaetigung t={typeof t === "string" ? t : ""} motive={MOTIVE.map((m) => ({ ...m }))} />
      </main>
    </div>
  );
}
