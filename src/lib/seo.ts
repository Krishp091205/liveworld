import type { LiveEvent } from "./types";

function schemaStatus(code: string | null): string {
  if (code === "canceled") return "https://schema.org/EventCancelled";
  if (code === "postponed") return "https://schema.org/EventPostponed";
  if (code === "rescheduled") return "https://schema.org/EventRescheduled";
  return "https://schema.org/EventScheduled";
}

export function eventJsonLd(event: LiveEvent, siteUrl: string) {
  const address: Record<string, string> = {};
  if (event.venue) address.name = event.venue;
  if (event.city) address.addressLocality = event.city;
  if (event.state) address.addressRegion = event.state;
  if (event.countryCode) address.addressCountry = event.countryCode;

  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.name,
    startDate: event.dateTime ?? event.localDate ?? undefined,
    endDate: event.endDate ?? undefined,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: schemaStatus(event.statusCode),
    url: `${siteUrl.replace(/\/$/, "")}/events/${encodeURIComponent(event.id)}`,
    location: {
      "@type": "Place",
      name: event.venue || event.city || "Venue to be announced",
      address: Object.keys(address).length ? address : undefined,
      geo: event.coordinates
        ? { "@type": "GeoCoordinates", latitude: event.coordinates.lat, longitude: event.coordinates.lon }
        : undefined,
    },
    image: event.imageUrl ? [event.imageUrl] : undefined,
    offers: event.priceRange
      ? {
          "@type": "Offer",
          url: event.url || undefined,
          price: event.priceRange.min,
          priceCurrency: event.priceRange.currency,
        }
      : undefined,
  };
}

export function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}
