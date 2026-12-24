import Link from "next/link";
import { formatLocalDate, formatLocalTime, formatPrice, getEventStatus } from "@/lib/format";
import type { LiveEvent } from "@/lib/types";
import { EventImage } from "./event-image";

export function EventRow({ event, now, showDate }: { event: LiveEvent; now: Date; showDate: boolean }) {
  const live = getEventStatus(event, now) === "live";
  const off = event.statusCode === "canceled" || event.statusCode === "cancelled" || event.statusCode === "postponed";
  const [clock, half] = formatLocalTime(event.localTime).split(" ");
  const price = formatPrice(event);

  return (
    <li className="border-t border-line first:border-t-0">
      <Link
        href={`/events/${encodeURIComponent(event.id)}`}
        className="group grid grid-cols-[4.75rem_minmax(0,1fr)_auto] items-start gap-x-3 px-3 py-3.5 transition-colors sm:grid-cols-[5.5rem_4.5rem_minmax(0,1fr)_auto] sm:gap-x-4 sm:px-4 [@media(hover:hover)]:hover:bg-white"
      >
        <span className="pt-0.5">
          <span className="poster block text-2xl tabular-nums sm:text-[1.75rem]">
            {clock}<span className="ml-0.5 text-sm font-bold">{half}</span>
          </span>
          {showDate ? <span className="mt-1 block whitespace-nowrap text-sm text-ink-2">{formatLocalDate(event.localDate)}</span> : null}
        </span>
        <span className="relative hidden h-[4.5rem] w-[4.5rem] overflow-hidden rounded bg-night sm:block">
          <EventImage src={event.imageUrl} category={event.category} sizes="72px" />
        </span>
        <span className="min-w-0">
          <span className={`line-clamp-2 text-[1.0625rem] font-semibold leading-snug [overflow-wrap:anywhere] ${off ? "line-through" : "group-hover:underline"}`}>
            {event.name}
          </span>
          <span className="mt-1 line-clamp-2 text-[0.9375rem] leading-snug text-ink-2">
            {[event.genre, event.venue].filter(Boolean).join(", ") || "Venue to be announced"}
          </span>
          {off ? (
            <span className="mt-1.5 inline-block text-sm font-bold text-live">
              {event.statusCode === "postponed" ? "Postponed" : "Cancelled"}
            </span>
          ) : live ? (
            <span className="mt-1.5 inline-block rounded bg-live px-2 py-0.5 text-sm font-bold text-white">On now</span>
          ) : null}
        </span>
        <span className="max-w-24 pt-1 text-right text-[0.9375rem] font-semibold tabular-nums sm:max-w-none">{price}</span>
      </Link>
    </li>
  );
}
