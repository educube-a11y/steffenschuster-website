import { NextRequest, NextResponse } from "next/server";
import { anmelden } from "@/lib/malvorlagen";

export const dynamic = "force-dynamic";

/** Adresse für die Links in der Mail. Nie aus der Anfrage übernommen, sonst ließen sich Links fälschen. */
const basis = () => (process.env.CONTEXT === "production" || !process.env.NETLIFY ? process.env.SITE_BASE_URL || "https://steffenschuster.de" : process.env.DEPLOY_PRIME_URL || "https://steffenschuster.de");

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return NextResponse.json({ fehler: "Ungültige Anfrage" }, { status: 400 });
  const ip = req.headers.get("x-nf-client-connection-ip") ?? "unbekannt";
  const { status, fehler } = await anmelden(b, ip, basis());
  return NextResponse.json(fehler ? { fehler } : { ok: true }, { status });
}
