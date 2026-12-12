import { NextRequest, NextResponse } from "next/server";
import { abmelden } from "@/lib/malvorlagen";

export const dynamic = "force-dynamic";
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  const ok = await abmelden(b?.t);
  return NextResponse.json({ ok }, { status: ok ? 200 : 404 });
}
