import { NextResponse } from "next/server";
import { sourceReport } from "@/lib/events";

export const dynamic = "force-dynamic";

/** Shows whether each feed is healthy. The daily cron calls this, which also refreshes stale feeds. */
export async function GET() {
  const sources = await sourceReport();
  return NextResponse.json(
    { ok: sources.every((source) => source.ok), sources },
    { headers: { "Cache-Control": "no-store" } }
  );
}
