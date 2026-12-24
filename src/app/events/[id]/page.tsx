import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShareButton } from "@/components/event-actions";
import { EventImage } from "@/components/event-image";
import { ArrowBack, ArrowOut } from "@/components/icons";
import { HAS_AFFILIATE } from "@/components/site-footer";
import { ErrorState } from "@/components/states";
import { getEventById } from "@/lib/events";
import { countryName, formatLocalDate, formatLocalTime, formatPrice, getEventStatus, timeIn } from "@/lib/format";
import { eventJsonLd, siteUrl } from "@/lib/seo";
import { SOURCES } from "@/lib/sources/info";
import { wallClock } from "@/lib/time";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

/** Metadata and the page share one lookup. */
const load = cache(async (id: string) => getEventById(id));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const result = await load((await params).id);
  if (!result.ok) return { title: "Event not available", robots: { index: false } };
  const { event } = result;
  const description = `${event.name}${event.venue ? ` at ${event.venue}` : ""}${event.city ? `, ${event.city}` : ""}. ${formatLocalDate(event.localDate, "long")}, ${formatLocalTime(event.localTime)} local time.`;
  const url = `/events/${encodeURIComponent(event.id)}`;
  return {
    title: event.city ? `${event.name}, ${event.city}` : event.name,
    description,
    alternates: { canonical: url },
    openGraph: { type: "article", title: event.name, description, url, ...(event.imageUrl ? { images: [event.imageUrl] } : {}) },
    twitter: { card: "summary_large_image" },
  };
}

export default async function EventPage({ params }: PageProps) {
  const { id } = await params;
  const result = await load(id);
  if (!result.ok) {
    if (result.error.status === 404) notFound();
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <ErrorState title={result.error.title} detail={result.error.detail} retry={`/events/${id}`} />
      </div>
    );
  }

  const { event } = result;
  const now = new Date();
  const source = SOURCES[event.source];
  const live = getEventStatus(event, now) === "live";
  const off = event.statusCode === "postponed" ? "Postponed" : /^cancel/.test(event.statusCode ?? "") ? "Cancelled" : null;
  const price = formatPrice(event);
  const until = event.endDate ? formatLocalTime(wallClock(new Date(event.endDate), event.timezone).time) : null;
  const clock = timeIn(event.timezone, now);
  const where = [event.venue, event.city, event.state, countryName(event.countryCode)]
    .filter((part, index, all) => part && all.indexOf(part) === index).join(", ");
  const directions = event.coordinates
    ? `https://www.openstreetmap.org/?mlat=${event.coordinates.lat}&mlon=${event.coordinates.lon}#map=17/${event.coordinates.lat}/${event.coordinates.lon}`
    : null;
  const jsonLd = JSON.stringify(eventJsonLd(event, siteUrl())).replace(/</g, "\\u003c");

  return (
    <article className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <Link
        href={event.city ? `/?city=${encodeURIComponent(event.city)}&date=week` : "/"}
        className="inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline"
      >
        <ArrowBack /> {event.city ? `More in ${event.city}` : "All shows"}
      </Link>

      <div className="mt-3 grid gap-7 lg:grid-cols-[1.1fr_1fr] lg:gap-10">
        <figure>
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-night">
            <EventImage src={event.imageUrl} category={event.category} sizes="(max-width: 1024px) 100vw, 600px" priority />
          </div>
          {event.imageUrl && event.imageCredit ? (
            <figcaption className="mt-2 text-sm text-ink-2">Photo: {event.imageCredit}</figcaption>
          ) : null}
        </figure>

        <div className="min-w-0">
          {off || live ? (
            <p className="mb-3 inline-block rounded bg-live px-2.5 py-1 font-bold text-white">{off ?? "On now"}</p>
          ) : null}
          <h1 className={`poster [overflow-wrap:anywhere] ${event.name.length > 60 ? "text-[clamp(1.875rem,4vw,2.75rem)]" : "text-[clamp(2.25rem,6vw,4rem)]"}`}>
            {event.name}
          </h1>
          {event.attractions.length > 1 ? <p className="mt-3 text-lg">With {event.attractions.join(", ")}</p> : null}

          <dl className="mt-6 divide-y divide-line border-y border-line">
            <div className="py-3">
              <dt className="text-sm text-ink-2">When</dt>
              <dd className="mt-0.5 text-lg font-semibold">
                {formatLocalDate(event.localDate, "long")}, {formatLocalTime(event.localTime)}{until ? ` to ${until}` : ""}
                {clock ? <span className="block text-base font-normal text-ink-2">Venue time. It is {clock} there now.</span> : null}
              </dd>
            </div>
            <div className="py-3">
              <dt className="text-sm text-ink-2">Where</dt>
              <dd className="mt-0.5 text-lg font-semibold">
                {where || "To be announced"}
                {directions ? (
                  <a href={directions} target="_blank" rel="noopener noreferrer" className="flex min-h-8 w-fit items-center gap-1 text-base font-normal underline underline-offset-4">
                    See on a map <ArrowOut />
                  </a>
                ) : null}
              </dd>
            </div>
            {price ? <div className="py-3"><dt className="text-sm text-ink-2">Price</dt><dd className="mt-0.5 text-lg font-semibold">{price}</dd></div> : null}
            {event.genre ? <div className="py-3"><dt className="text-sm text-ink-2">Type</dt><dd className="mt-0.5 text-lg font-semibold">{event.genre}</dd></div> : null}
          </dl>

          <div className="mt-6 flex flex-wrap gap-3">
            <a href={event.url} target="_blank" rel={`noopener noreferrer${HAS_AFFILIATE ? " sponsored" : ""}`} className="button">
              {off ? "Check the event page" : source.action} <ArrowOut />
            </a>
            {event.dateTime && !off ? (
              <a href={`/events/${encodeURIComponent(event.id)}/calendar`} className="button button-quiet">Add to calendar</a>
            ) : null}
            <ShareButton title={event.name} />
          </div>

          {event.description ? <p className="mt-6 max-w-prose text-pretty leading-relaxed" dir="auto">{event.description}</p> : null}
          <p className="mt-6 text-[0.9375rem] text-ink-2">
            Listed by {source.name}{source.licence ? ` (${source.licence})` : ""}. Times and prices can change, so check there before you go.
          </p>
        </div>
      </div>
    </article>
  );
}
