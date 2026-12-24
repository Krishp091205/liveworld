import { toCalendar } from "@/lib/calendar";
import { getEventById } from "@/lib/events";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const result = await getEventById((await params).id);
  const calendar = result.ok ? toCalendar(result.event) : null;
  if (!calendar) return new Response("This event has no calendar entry.", { status: result.ok ? 404 : result.error.status });
  return new Response(calendar, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="liveworld-event.ics"',
      "Cache-Control": "no-store",
    },
  });
}
