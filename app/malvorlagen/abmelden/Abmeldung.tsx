"use client";

import { useState } from "react";

export function Abmeldung({ t }: { t: string }) {
  const [stand, setStand] = useState<"offen" | "sendet" | "fertig" | "fehler">("offen");
  async function senden() {
    setStand("sendet");
    const r = await fetch("/api/malvorlagen/abmelden", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ t }) }).catch(() => null);
    setStand(r?.ok ? "fertig" : "fehler");
  }
  if (stand === "fertig")
    return (
      <div role="status">
        <h1>Du bist abgemeldet</h1>
        <p>Wir schreiben dir nicht mehr. Alles Gute für euch.</p>
      </div>
    );
  return (
    <>
      <h1>Keine Mails mehr?</h1>
      <p>Mit einem Klick bist du raus.</p>
      {stand === "fehler" && (
        <p role="alert" className="mv-fehler">
          Das hat nicht geklappt. Schreib uns sonst kurz an <a href="mailto:info@educube.de">info@educube.de</a>.
        </p>
      )}
      <button type="button" className="mv-knopf" disabled={stand === "sendet"} onClick={senden}>
        Abmelden
      </button>
    </>
  );
}
