import { NextRequest, NextResponse } from "next/server";
import { abholen, darfAbholen, quittieren } from "@/lib/malvorlagen";

export const dynamic = "force-dynamic";
const nein = () => NextResponse.json({ fehler: "Nicht autorisiert" }, { status: 401 });

export async function GET(req: NextRequest) {
  if (!darfAbholen(req.headers.get("authorization"))) return nein();
  return NextResponse.json(await abholen(), { headers: { "cache-control": "no-store" } });
}
export async function POST(req: NextRequest) {
  if (!darfAbholen(req.headers.get("authorization"))) return nein();
  await quittieren((await req.json().catch(() => null)) ?? {});
  return NextResponse.json({ ok: true });
}
