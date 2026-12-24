import { NextResponse } from "next/server";
import { getEventById } from "@/lib/events";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const result = await getEventById((await params).id);
  return NextResponse.json(result, {
    status: result.ok ? 200 : result.error.status,
    headers: { "Cache-Control": result.ok ? "public, s-maxage=300, stale-while-revalidate=600" : "no-store" },
  });
}
