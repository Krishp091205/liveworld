import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuyButton } from "@/components/buy-button";
import { EventImage } from "@/components/event-image";
import { ErrorState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { formatLocalDate, formatLocalTime, formatPrice, getEventStatus } from "@/lib/format";
import { eventJsonLd, siteUrl } from "@/lib/seo";
import { getEventById } from "@/lib/ticketmaster";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const result = await getEventById(id);
  if (!result.ok) return { title: "Event unavailable" };

  const event = result.event;
  const description = [
    `${event.name} at ${event.venue ?? "a venue to be announced"}`,
    event.city ? ` in ${event.city}` : "",
    event.localDate ? ` on ${formatLocalDate(event.localDate)}` : "",
    event.localTime ? ` at ${formatLocalTime(event.localTime)} local time` : "",
    ". Event details supplied by Ticketmaster.",
  ].join("");

  const url = `${siteUrl()}/events/${encodeURIComponent(event.id)}`;
  return {
    title: `${event.name}${event.city ? ` in ${event.city}` : ""}`,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: event.name,
      description,
      url,
      images: event.imageUrl ? [{ url: event.imageUrl }] : undefined,
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function EventPage({ params }: PageProps) {
  const { id } = await params;
  const result = await getEventById(id);

  if (!result.ok) {
    if (result.error.status === 404 || result.error.status === 400) notFound();
    return <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6"><ErrorState title={result.error.title} detail={result.error.detail} /></div>;
  }

  const event = result.event;
  const status = getEventStatus(event);
  const price = formatPrice(event.priceRange);
  const jsonLd = JSON.stringify(eventJsonLd(event, siteUrl())).replace(/</g, "\\u003c");

  const details = [
    { label: "When", value: `${formatLocalDate(event.localDate)} · ${formatLocalTime(event.localTime)}` },
    { label: "Where", value: [event.venue, event.city, event.state, event.countryCode].filter(Boolean).join(", ") || "To be announced" },
    { label: "Time zone", value: event.timezone ?? "Not published" },
    { label: "Category", value: [event.segment, event.genre].filter(Boolean).join(" · ") || "Not published" },
    { label: "Published price range", value: price ?? "Not published" },
    { label: "Ticketmaster status", value: event.statusCode ?? "Not published" },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <article className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <Link href="/?date=tonight" className="text-sm text-fog-400 hover:text-aqua-300">
          ← Back to events
        </Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div className="overflow-hidden rounded-2xl border border-line bg-night-900">
            <div className="relative aspect-[16/9]">
              <EventImage src={event.imageUrl} name={event.name} />
            </div>
          </div>

          <div className="flex flex-col">
            <StatusBadge status={status} />
            <h1 className="mt-4 font-display text-3xl leading-tight sm:text-4xl">{event.name}</h1>
            {event.attractions.length ? (
              <p className="mt-3 text-sm text-fog-400">Featuring {event.attractions.join(", ")}</p>
            ) : null}

            <dl className="mt-6 divide-y divide-line rounded-2xl border border-line bg-night-900 px-5">
              {details.map((item) => (
                <div key={item.label} className="flex justify-between gap-6 py-3 text-sm">
                  <dt className="shrink-0 text-fog-500">{item.label}</dt>
                  <dd className="text-right text-fog-200">{item.value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-6">
              <BuyButton url={event.url} name={event.name} />
            </div>
          </div>
        </div>

        <section className="mt-10 rounded-2xl border border-line bg-night-900/60 p-6 text-sm leading-6 text-fog-400">
          <h2 className="text-base font-semibold text-fog-100">About this listing</h2>
          <p className="mt-2">
            Every field on this page comes from the official Ticketmaster Discovery API. Times are shown exactly
            as published for this venue&apos;s local time zone. Availability and pricing can change at any moment;
            the ticket page linked above is the source of truth.
          </p>
          <p className="mt-3 text-xs text-fog-500">
            The buy button may be a tracked affiliate link. If you purchase through it, LIVEWORLD may earn a
            commission at no additional cost to you. See the disclosure in the footer.
          </p>
        </section>
      </article>
    </>
  );
}
