import crypto from "crypto";
import nodemailer from "nodemailer";

/**
 * Malvorlagen gegen Mailadresse, mit Bestätigung per Mail (Double-Opt-in).
 * Die Webseite ist nur Zwischenstation: Bestätigte Adressen holt der eigene Server alle 10 Minuten ab
 * (/api/malvorlagen/abholen) und quittiert sie, danach werden sie hier gelöscht.
 *
 * Umgebung: KONTAKTE_TOKEN (Abholen und Signatur), SMTP_HOST, SMTP_USER, SMTP_PASS.
 */

export const EINWILLIGUNG =
  "Ja, schickt mir die Malvorlagen und ab und zu Neues von Clara & Äffchen per E-Mail. Abmelden kann ich mich jederzeit mit einem Klick.";
export const MOTIVE = [
  { id: "rucksack", name: "Rucksack packen", datei: "clara-rucksack" },
  { id: "fenster", name: "Fensterplatz", datei: "clara-fenster" },
  { id: "tisch", name: "Am Tisch", datei: "clara-tisch" },
  { id: "sessel", name: "Kuscheln im Sessel", datei: "clara-sessel" },
  { id: "kalender", name: "Die zwei Kalender", datei: "clara-kalender" },
] as const;

/** So lange gilt der Link in der Mail. */
const GUELTIG_TAGE = 7;
const STUNDE = 3600_000;
const MAIL = /^[^\s@"<>(),;:\\]+@[^\s@"<>(),;:\\]+\.[^\s@"<>(),;:\\]{2,}$/;

const geheim = () => process.env.KONTAKTE_TOKEN?.trim() ?? "";
export const eingerichtet = () => Boolean(geheim() && process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
const hmac = (t: string) => crypto.createHmac("sha256", geheim()).update(t).digest("hex");
const gleich = (a: string, b: string) => {
  const [x, y] = [a, b].map((s) => crypto.createHash("sha256").update(s).digest());
  return crypto.timingSafeEqual(x, y);
};
export const darfAbholen = (kopf: string | null) => Boolean(geheim()) && gleich(kopf ?? "", `Bearer ${geheim()}`);

// ─── Ablage ──────────────────────────────────────────────────────────────────

interface Ablage {
  get(k: string): Promise<unknown>;
  set(k: string, v: unknown): Promise<void>;
  delete(k: string): Promise<void>;
  list(prefix: string): Promise<string[]>;
}
const global_ = globalThis as unknown as { __malvorlagen?: Map<string, unknown> };
/** Auf Netlify: Blobs. Lokal: Arbeitsspeicher, beim Neustart leer. */
async function ablage(): Promise<Ablage> {
  if (process.env.NETLIFY) {
    const { getStore } = await import("@netlify/blobs");
    const s = getStore({ name: "malvorlagen", consistency: "strong" });
    return {
      get: (k) => s.get(k, { type: "json" }),
      set: async (k, v) => void (await s.setJSON(k, v)),
      delete: (k) => s.delete(k),
      list: async (prefix) => (await s.list({ prefix })).blobs.map((b) => b.key),
    };
  }
  const m = (global_.__malvorlagen ??= new Map());
  return { get: async (k) => m.get(k) ?? null, set: async (k, v) => void m.set(k, v), delete: async (k) => void m.delete(k), list: async (p) => [...m.keys()].filter((k) => k.startsWith(p)) };
}

// ─── Schlüssel: <Zeit>-<Zufall>-<Signatur> ───────────────────────────────────

const neuerSchluessel = () => {
  const roh = `${Date.now()}-${crypto.randomBytes(16).toString("hex")}`;
  return `${roh}-${hmac(roh).slice(0, 32)}`;
};
/** Anlagezeitpunkt, oder null bei erfundenen Schlüsseln. */
function schluesselZeit(t: unknown): number | null {
  if (!geheim() || typeof t !== "string") return null;
  const m = t.match(/^((\d{13})-[0-9a-f]{32})-([0-9a-f]{32})$/);
  return m && gleich(m[3], hmac(m[1]).slice(0, 32)) ? Number(m[2]) : null;
}

interface Anmeldung {
  email: string;
  vorname: string;
  motiv: string;
  herkunft: string;
  einwilligung: string;
  angemeldet: string;
  bestaetigt?: string;
}

// ─── Anmelden ────────────────────────────────────────────────────────────────

/** Höchstens `max` Versuche je Stunde und Merkmal (IP oder Adresse), gespeichert nur als Prüfsumme. */
async function zuOft(a: Ablage, merkmal: string, max: number) {
  const k = `limit/${Math.floor(Date.now() / STUNDE)}-${hmac(merkmal).slice(0, 24)}`;
  const n = Number((await a.get(k)) ?? 0) + 1;
  await a.set(k, n);
  return n > max;
}

export async function anmelden(b: Record<string, unknown>, ip: string, basis: string): Promise<{ status: number; fehler?: string }> {
  // Honigtopf: Menschen sehen das Feld nicht
  if (typeof b.website === "string" && b.website) return { status: 200 };
  const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
  if (email.length > 254 || !MAIL.test(email)) return { status: 400, fehler: "Bitte prüf die E-Mail-Adresse." };
  if (b.einwilligung !== true) return { status: 400, fehler: "Bitte setz das Häkchen, damit wir dir schreiben dürfen." };
  if (!eingerichtet()) return { status: 503, fehler: "Die Anmeldung ist gerade nicht möglich. Bitte versuch es später noch einmal." };
  const a = await ablage();
  if ((await zuOft(a, `ip:${ip}`, 8)) || (await zuOft(a, `mail:${email}`, 2))) return { status: 429, fehler: "Das waren viele Versuche. Schau bitte in dein Postfach, auch im Spam-Ordner, oder versuch es in einer Stunde noch einmal." };
  // Nur Buchstaben: sonst ließen sich über das Namensfeld fremde Texte verschicken
  const vorname = typeof b.vorname === "string" ? b.vorname.replace(/[^\p{L}\p{M}' -]/gu, "").trim().slice(0, 30) : "";
  const motiv = MOTIVE.find((m) => m.id === b.motiv)?.name ?? "";
  const t = neuerSchluessel();
  const eintrag: Anmeldung = { email, vorname, motiv, herkunft: "Malvorlagen", einwilligung: EINWILLIGUNG, angemeldet: new Date().toISOString() };
  await a.set(`offen/${t}`, eintrag);
  try {
    await mailSenden(eintrag, t, basis);
  } catch (e) {
    console.error("Malvorlagen: Mailversand:", (e as Error).message);
    await a.delete(`offen/${t}`);
    return { status: 502, fehler: "Die Mail ließ sich nicht verschicken. Bitte versuch es später noch einmal." };
  }
  return { status: 200 };
}

async function mailSenden(e: Anmeldung, t: string, basis: string) {
  const ja = `${basis}/malvorlagen/bestaetigen?t=${t}`;
  const nein = `${basis}/malvorlagen/abmelden?t=${t}`;
  const hallo = e.vorname ? `Hallo ${e.vorname},` : "Hallo,";
  const absender = process.env.SMTP_USER!;
  const post = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 465), secure: true, auth: { user: absender, pass: process.env.SMTP_PASS }, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 8000 });
  await post.sendMail({
    from: { name: "Clara & Äffchen", address: absender },
    to: { name: "", address: e.email },
    subject: "Ein Klick noch, dann könnt ihr malen",
    text: `${hallo}\n\nschön, dass ihr mitmalt. Bitte bestätige kurz deine Adresse, dann öffnen sich die Malvorlagen:\n\n${ja}\n\nDer Link gilt ${GUELTIG_TAGE} Tage.\n\nDu hast dich nicht angemeldet? Dann ignoriere diese Mail, wir löschen deine Adresse von selbst.\n\nAbmelden: ${nein}\n\neducube GmbH, Steffen Schuster\nImpressum: ${basis}/impressum · Datenschutz: ${basis}/datenschutz\n`,
    html: `<div style="font-family:Georgia,serif;max-width:520px;margin:0 auto;padding:24px;color:#244f59;font-size:17px;line-height:1.6"><p>${hallo}</p><p>schön, dass ihr mitmalt. Bitte bestätige kurz deine Adresse, dann öffnen sich die Malvorlagen.</p><p style="margin:28px 0"><a href="${ja}" style="background:#b0552d;color:#fff;text-decoration:none;padding:14px 26px;border-radius:999px;font-family:Arial,sans-serif;font-weight:bold">Malvorlagen öffnen</a></p><p style="font-size:14px">Der Link gilt ${GUELTIG_TAGE} Tage. Du hast dich nicht angemeldet? Dann ignoriere diese Mail, wir löschen deine Adresse von selbst.</p><p style="font-size:12px;color:#5d7278;font-family:Arial,sans-serif">educube GmbH, Steffen Schuster · <a href="${basis}/impressum" style="color:#5d7278">Impressum</a> · <a href="${basis}/datenschutz" style="color:#5d7278">Datenschutz</a> · <a href="${nein}" style="color:#5d7278">Abmelden</a></p></div>`,
  });
}

// ─── Bestätigen, Abmelden ────────────────────────────────────────────────────

/** "neu" = gerade bestätigt, "alt" = echter Link, aber schon benutzt oder abgelaufen, null = ungültig. */
export async function bestaetigen(t: unknown): Promise<"neu" | "alt" | null> {
  const zeit = schluesselZeit(t);
  if (zeit === null) return null;
  const a = await ablage();
  const e = (await a.get(`offen/${t}`)) as Anmeldung | null;
  if (!e || Date.now() - zeit > GUELTIG_TAGE * 24 * STUNDE) return "alt";
  await a.set(`fertig/${t}`, { ...e, bestaetigt: new Date().toISOString() });
  await a.delete(`offen/${t}`);
  return "neu";
}

export async function abmelden(t: unknown): Promise<boolean> {
  if (schluesselZeit(t) === null) return false;
  const a = await ablage();
  await a.set(`ab/${t}`, { zeit: new Date().toISOString() });
  await Promise.all([a.delete(`offen/${t}`), a.delete(`fertig/${t}`)]);
  return true;
}

// ─── Abholen durch den eigenen Server ────────────────────────────────────────

const JE_LAUF = 100;
export async function abholen() {
  const a = await ablage();
  // Aufräumen: Unbestätigtes nach 7 Tagen, Zähler nach 2 Stunden
  for (const k of await a.list("offen/")) if (Date.now() - Number(k.slice(6, 19)) > GUELTIG_TAGE * 24 * STUNDE) await a.delete(k);
  for (const k of await a.list("limit/")) if (Number(k.slice(6).split("-")[0]) < Date.now() / STUNDE - 2) await a.delete(k);
  const holen = async (p: string) =>
    (await Promise.all((await a.list(p)).slice(0, JE_LAUF).map(async (k) => ({ schluessel: k.slice(p.length), ...((await a.get(k)) as object | null) })))).filter((x) => Object.keys(x).length > 1);
  return { kontakte: await holen("fertig/"), abmeldungen: await holen("ab/") };
}

/** Empfang quittiert: Kopien hier löschen. Getrennt nach Art, damit eine Abmeldung dazwischen nicht verloren geht. */
export async function quittieren(b: { kontakte?: unknown; abmeldungen?: unknown }) {
  const a = await ablage();
  const weg = async (p: string, l: unknown) => {
    for (const t of Array.isArray(l) ? l.slice(0, JE_LAUF) : []) if (schluesselZeit(t) !== null) await a.delete(`${p}${t}`);
  };
  await weg("fertig/", b.kontakte);
  await weg("ab/", b.abmeldungen);
}
