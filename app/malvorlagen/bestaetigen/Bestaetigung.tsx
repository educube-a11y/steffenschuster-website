"use client";

import { useEffect, useRef, useState } from "react";

/** Bestätigt erst im Browser: Mailprogramme, die Links vorab prüfen, lösen so keine Bestätigung aus. */
export function Bestaetigung({ t, motive }: { t: string; motive: { id: string; name: string; datei: string }[] }) {
  const [stand, setStand] = useState<"laedt" | "neu" | "alt" | "ungueltig" | "fehler">("laedt");
  const los = useRef(false);
  async function senden() {
    setStand("laedt");
    try {
      const r = await fetch("/api/malvorlagen/bestaetigen", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ t }) });
      if (r.status === 404) return setStand("ungueltig");
      if (!r.ok) return setStand("fehler");
      setStand((await r.json()).stand);
    } catch {
      setStand("fehler");
    }
  }
  useEffect(() => {
    if (los.current) return; // React ruft Effekte in der Entwicklung doppelt auf
    los.current = true;
    void senden();
  }); // eslint-disable-line react-hooks/exhaustive-deps

  if (stand === "laedt") return <p role="status">Einen Moment, die Malvorlagen werden geholt …</p>;
  if (stand === "fehler")
    return (
      <>
        <h1>Das hat gerade nicht geklappt</h1>
        <button type="button" className="mv-knopf" onClick={() => void senden()}>
          Noch einmal versuchen
        </button>
      </>
    );
  if (stand === "ungueltig")
    return (
      <>
        <h1>Dieser Link passt nicht</h1>
        <p>Vielleicht fehlt beim Kopieren ein Stück. Öffne den Link direkt aus der Mail oder melde dich neu an.</p>
        <a className="mv-knopf" href="/malvorlagen">
          Zur Anmeldung
        </a>
      </>
    );
  return (
    <>
      <h1>Viel Spaß beim Malen</h1>
      <p>{stand === "neu" ? "Danke, deine Adresse ist bestätigt. Hier sind eure fünf Bilder im Format A4." : "Dieser Link wurde schon benutzt oder ist älter als sieben Tage. Eure Bilder bekommt ihr trotzdem."}</p>
      <div className="mv-motive mv-laden" style={{ maxWidth: 820, margin: "32px 0 48px" }}>
        {motive.map((m) => (
          <a key={m.id} href={`/malvorlagen/${m.datei}.pdf`} download className="mv-motiv">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/malvorlagen/${m.datei}.webp`} alt="" width={640} height={904} />
            {m.name} herunterladen
          </a>
        ))}
      </div>
      <h2>Wer sind die beiden?</h2>
      <p>Clara hat zwei Zuhause. Äffchen kommt immer mit. Ihre Geschichten gibt es zum Vorlesen.</p>
      <a href="/buecher/clara-und-aeffchen">Die Bücher ansehen</a>
    </>
  );
}
