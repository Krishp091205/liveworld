import { NextResponse } from "next/server";
import { searchEvents } from "@/lib/events";
import { parseFilters } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const filters = parseFilters(Object.fromEntries(new URL(request.url).searchParams));
  const result = await searchEvents(filters);
  if (!result.ok) {
    return NextResponse.json(result, { status: result.error.status, headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json(
    { ok: true, total: result.events.length, sources: result.sources, events: result.events },
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
  );
}
