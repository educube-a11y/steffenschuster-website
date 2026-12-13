"use client";

import { useState } from "react";

export function Anmeldung({ motive, einwilligung }: { motive: { id: string; name: string; datei: string }[]; einwilligung: string }) {
  const [stand, setStand] = useState<"offen" | "sendet" | "fertig">("offen");
  const [fehler, setFehler] = useState("");
  const [email, setEmail] = useState("");

  async function senden(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setStand("sendet");
    setFehler("");
    try {
      const r = await fetch("/api/malvorlagen/anmelden", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, vorname: f.get("vorname"), motiv: f.get("motiv"), website: f.get("website"), einwilligung: f.get("einwilligung") === "ja" }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok) return setStand("fertig");
      setFehler(j.fehler ?? "Das hat nicht geklappt. Bitte versuch es noch einmal.");
    } catch {
      setFehler("Keine Verbindung. Bitte versuch es noch einmal.");
    }
    setStand("offen");
  }

  if (stand === "fertig")
    return (
      <div role="status" style={{ marginTop: 40 }}>
        <h2>Schau in dein Postfach</h2>
        <p>
          Wir haben eine Mail an <strong>{email}</strong> geschickt. Klick auf den Link darin, dann öffnen sich beide Malvorlagen. Nichts da? Dann sieh bitte im Spam-Ordner nach.
        </p>
      </div>
    );

  return (
    <form onSubmit={senden} className="mv-raster">
      <fieldset>
        <legend>Womit fangt ihr an?</legend>
        <div className="mv-motive">
          {motive.map((m, i) => (
            <label key={m.id} className="mv-motiv">
              <input type="radio" name="motiv" value={m.id} defaultChecked={i === 0} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/malvorlagen/${m.datei}.webp`} alt={`Ausmalbild: ${m.name}`} width={640} height={904} />
              {m.name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mv-form">
        <label className="feld">
          E-Mail-Adresse
          <input type="email" required maxLength={254} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="feld">
          Dein Vorname (freiwillig)
          <input type="text" name="vorname" maxLength={30} autoComplete="given-name" />
        </label>
        <div className="mv-topf" aria-hidden="true">
          <label>
            Webseite <input type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <label className="mv-ja">
          <input type="checkbox" name="einwilligung" value="ja" required />
          <span>{einwilligung}</span>
        </label>
        {fehler && (
          <p role="alert" className="mv-fehler">
            {fehler}
          </p>
        )}
        <div>
          <button type="submit" className="mv-knopf" disabled={stand === "sendet"}>
            {stand === "sendet" ? "Wird gesendet …" : "Malvorlagen schicken"}
          </button>
        </div>
        <p className="klein">
          Wir geben deine Adresse nicht weiter. Mehr dazu im <a href="/datenschutz#malvorlagen">Datenschutz</a>.
        </p>
      </div>
    </form>
  );
}
