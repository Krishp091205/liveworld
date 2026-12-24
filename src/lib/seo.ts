import type { LiveEvent } from "./types";

function schemaStatus(code: string | null): string {
  if (code === "canceled" || code === "cancelled") return "https://schema.org/EventCancelled";
  if (code === "postponed") return "https://schema.org/EventPostponed";
  if (code === "rescheduled") return "https://schema.org/EventRescheduled";
  return "https://schema.org/EventScheduled";
}

export function eventJsonLd(event: LiveEvent, base: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.name,
    description: event.description ?? undefined,
    startDate: event.dateTime ?? event.localDate ?? undefined,
    endDate: event.endDate ?? undefined,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: schemaStatus(event.statusCode),
    url: `${base}/events/${encodeURIComponent(event.id)}`,
    location: {
      "@type": "Place",
      name: event.venue ?? event.city ?? undefined,
      address: {
        "@type": "PostalAddress",
        addressLocality: event.city ?? undefined,
        addressRegion: event.state ?? undefined,
        addressCountry: event.countryCode ?? undefined,
      },
      geo: event.coordinates
        ? { "@type": "GeoCoordinates", latitude: event.coordinates.lat, longitude: event.coordinates.lon }
        : undefined,
    },
    image: event.imageUrl ? [event.imageUrl] : undefined,
    offers: event.priceRange
      ? { "@type": "Offer", url: event.url, price: event.priceRange.min, priceCurrency: event.priceRange.currency }
      : undefined,
  };
}

export function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  return vercel ? `https://${vercel}` : "http://localhost:3000";
}
