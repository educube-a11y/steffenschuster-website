import type { Metadata } from "next";
import { Nav } from "@/components/Nav";
import { Abmeldung } from "./Abmeldung";
import "../malvorlagen.css";

export const metadata: Metadata = { title: "Abmelden — Clara & Äffchen", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string | string[] }> }) {
  const { t } = await searchParams;
  return (
    <div className="mv">
      <Nav />
      <main>
        <Abmeldung t={typeof t === "string" ? t : ""} />
      </main>
    </div>
  );
}
