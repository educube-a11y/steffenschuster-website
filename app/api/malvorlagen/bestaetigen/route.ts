import { NextRequest, NextResponse } from "next/server";
import { bestaetigen } from "@/lib/malvorlagen";

export const dynamic = "force-dynamic";
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  const stand = await bestaetigen(b?.t);
  return NextResponse.json({ stand }, { status: stand ? 200 : 404 });
}
