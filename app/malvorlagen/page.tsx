import type { Metadata } from "next";
import { Nav } from "@/components/Nav";
import { EINWILLIGUNG, MOTIVE } from "@/lib/malvorlagen";
import { Anmeldung } from "./Anmeldung";
import "./malvorlagen.css";

export const metadata: Metadata = {
  title: "Malvorlagen von Clara & Äffchen — Steffen Schuster",
  description: "Zwei Ausmalbilder von Clara und Äffchen zum Ausdrucken, kostenlos per E-Mail.",
  alternates: { canonical: "https://www.steffenschuster.de/malvorlagen" },
  openGraph: { title: "Malvorlagen von Clara & Äffchen", description: "Zwei Ausmalbilder zum Ausdrucken, kostenlos per E-Mail.", images: ["/buecher/clara-und-aeffchen/og-clara-und-aeffchen.jpg"] },
};

export default function MalvorlagenPage() {
  return (
    <div className="mv">
      <Nav />
      <main>
        <h1>Stifte raus, Clara und Äffchen warten</h1>
        <p>Zwei Ausmalbilder zum Ausdrucken, kostenlos. Such mit deinem Kind aus, womit ihr anfangt. Ihr bekommt beide.</p>
        <Anmeldung motive={MOTIVE.map((m) => ({ ...m }))} einwilligung={EINWILLIGUNG} />
      </main>
    </div>
  );
}
