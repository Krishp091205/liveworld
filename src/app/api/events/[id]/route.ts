import { NextResponse } from "next/server";
import { getEventById } from "@/lib/ticketmaster";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await getEventById(id);

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: result.error.status, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    { ok: true, event: result.event },
    { status: 200, headers: { "Cache-Control": "public, s-maxage=420, stale-while-revalidate=600" } }
  );
}
