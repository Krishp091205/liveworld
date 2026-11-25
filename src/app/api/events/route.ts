import { NextResponse } from "next/server";
import { keepTonight, parseFilters, toSearchOptions } from "@/lib/queries";
import { searchEvents } from "@/lib/ticketmaster";
import type { Filters } from "@/lib/types";

export const dynamic = "force-dynamic";

const CACHE_HEADER = "public, s-maxage=420, stale-while-revalidate=600";

export async function GET(request: Request) {
  const incoming = new URL(request.url).searchParams;
  const params: Record<string, string> = {};
  for (const key of ["q", "category", "date", "city", "country", "view"]) {
    const value = incoming.get(key);
    if (value) params[key] = value;
  }

  const filters: Filters = parseFilters(params);
  const result = await searchEvents(toSearchOptions(filters));
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: result.error.status, headers: { "Cache-Control": "no-store" } }
    );
  }

  const events = filters.date === "tonight" ? keepTonight(result.events) : result.events;
  return NextResponse.json(
    { ok: true, events, total: events.length, filters },
    { status: 200, headers: { "Cache-Control": CACHE_HEADER } }
  );
}
