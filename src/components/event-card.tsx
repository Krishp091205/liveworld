import Link from "next/link";
import { EventImage } from "./event-image";
import { StatusBadge } from "./status-badge";
import { BuyButton } from "./buy-button";
import { formatLocalDate, formatLocalTime, formatPrice, getEventStatus } from "@/lib/format";
import type { LiveEvent } from "@/lib/types";

export function EventCard({ event, now = new Date() }: { event: LiveEvent; now?: Date }) {
  const status = getEventStatus(event, now);
  const cancelled = event.statusCode === "canceled" || event.statusCode === "postponed";
  const price = formatPrice(event.priceRange);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-night-900 transition-colors hover:border-aqua-400/40">
      <div className="relative aspect-[16/9] overflow-hidden bg-night-800">
        <EventImage src={event.imageUrl} name={event.name} />
        <div className="absolute left-3 top-3">
          <StatusBadge status={status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div>
          <h3 className="text-base font-semibold leading-snug text-fog-100">
            <Link href={`/events/${encodeURIComponent(event.id)}`} className="rounded-sm hover:text-aqua-300">
              {event.name}
            </Link>
          </h3>
          <p className="mt-1 text-sm text-fog-400">
            {[event.venue, event.city].filter(Boolean).join(" · ") || "Venue to be announced"}
          </p>
        </div>

        <dl className="grid gap-1 text-sm text-fog-300">
          <div className="flex justify-between gap-4">
            <dt className="text-fog-500">When</dt>
            <dd className="text-right">
              {formatLocalDate(event.localDate)} · {formatLocalTime(event.localTime)}
            </dd>
          </div>
          {event.segment ? (
            <div className="flex justify-between gap-4">
              <dt className="text-fog-500">Category</dt>
              <dd className="text-right">{event.segment}</dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-4">
            <dt className="text-fog-500">Price</dt>
            <dd className="text-right">{price ?? <span className="text-fog-500">Not published</span>}</dd>
          </div>
        </dl>

        {cancelled ? (
          <p className="rounded-lg border border-coral-400/30 bg-coral-400/10 px-3 py-2 text-xs text-coral-400">
            Status from Ticketmaster: {event.statusCode}
          </p>
        ) : null}

        <div className="mt-auto pt-1">
          <BuyButton url={event.url} name={event.name} compact />
        </div>
      </div>
    </article>
  );
}
