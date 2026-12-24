import { cityName, safeUrl, tidy, toNumber } from "../text";
import { usefulSlots } from "../listings";
import type { CategoryKey, Listing } from "../types";

/** Public and keyless; asked for India only. Docs: https://www.ticketfairy.com/developers (120 requests a minute). */
const ENDPOINT = "https://www.ticketfairy.com/api/v1/events/listing";
const MAX_PAGES = 5;

export interface TfEvent {
  url?: string;
  displayName?: string;
  description?: string | null;
  shortDescription?: string | null;
  eventTypes?: string[] | null;
  startingPrice?: { amount?: string; currency?: string } | null;
  startDate?: string | null;
  hideDate?: boolean;
  endDate?: string | null;
  timezone?: string | null;
  imageURL?: string | null;
  venue?: {
    name?: string | null;
    country?: string | null;
    state?: string | null;
    city?: string | null;
    hidden?: boolean;
    latitude?: string | null;
    longitude?: string | null;
  } | null;
}

interface TfResponse {
  data?: { events?: TfEvent[]; pagination?: { totalPages?: number } };
}

const LABELS: Record<string, { category: CategoryKey; label: string }> = {
  concert: { category: "music", label: "Concert" },
  clubShow: { category: "music", label: "Club night" },
  festival: { category: "music", label: "Festival" },
  comedyShow: { category: "comedy", label: "Comedy" },
  filmScreening: { category: "stage", label: "Film" },
  sportsEvent: { category: "sports", label: "Sport" },
};

function classify(types: string[]): { category: CategoryKey | null; label: string | null } {
  for (const type of Object.keys(LABELS)) {
    if (types.includes(type)) return LABELS[type];
  }
  return { category: null, label: null };
}

export function normalizeTicketFairy(raw: TfEvent, now: Date): Listing | null {
  const url = safeUrl(raw.url);
  const slug = url ? new URL(url).pathname.split("/").filter(Boolean).pop() : null;
  if (!url || !slug || !raw.displayName || !raw.startDate || !raw.timezone || raw.hideDate) return null;
  if (raw.venue?.country && raw.venue.country.toUpperCase() !== "IN") return null;

  const start = Date.parse(raw.startDate);
  const end = raw.endDate ? Date.parse(raw.endDate) : Number.NaN;
  if (!Number.isFinite(start)) return null;
  const slots = usefulSlots(
    [{ start: new Date(start).toISOString(), end: Number.isFinite(end) ? new Date(end).toISOString() : null }],
    now
  );
  if (!slots.length) return null;

  // A hidden venue is shown by city only.
  const full: TfEvent["venue"] = raw.venue?.hidden ? { city: raw.venue.city } : raw.venue;
  const lat = toNumber(full?.latitude);
  const lon = toNumber(full?.longitude);
  const amount = toNumber(raw.startingPrice?.amount);
  const currency = raw.startingPrice?.currency;
  const { category, label } = classify(raw.eventTypes ?? []);

  return {
    slots,
    event: {
      id: `tf-${decodeURIComponent(slug)}`,
      source: "ticketfairy",
      name: raw.displayName.trim(),
      description: tidy(raw.shortDescription || raw.description),
      url,
      imageUrl: safeUrl(raw.imageURL),
      imageCredit: null,
      timezone: raw.timezone,
      statusCode: null,
      venue: full?.name?.trim() || null,
      city: cityName(full?.city),
      state: full?.state?.trim() || null,
      coordinates: lat !== null && lon !== null && (lat !== 0 || lon !== 0) ? { lat, lon } : null,
      category,
      genre: label,
      priceRange: amount !== null && currency ? { currency, min: amount, max: amount } : null,
      priceNote: null,
      attractions: [],
    },
  };
}

async function page(number: number): Promise<TfResponse> {
  const params = new URLSearchParams({
    country: "IN",
    section_type: "upcoming",
    include: "paid_events,free_events",
    sort: "start_date",
    order: "desc",
    size: "200",
    page: String(number),
  });
  const response = await fetch(`${ENDPOINT}?${params}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`Ticket Fairy answered ${response.status}`);
  return (await response.json()) as TfResponse;
}

/**
 * Newest start date first. Once a page reaches starts from two days ago, every later page holds only
 * open-ended bookings that began long ago, so reading stops there.
 */
export async function fetchTicketFairy(now: Date): Promise<Listing[]> {
  const listings: Listing[] = [];
  const cutoff = now.getTime() - 2 * 24 * 60 * 60 * 1000;
  for (let number = 1; number <= MAX_PAGES; number += 1) {
    const { data } = await page(number);
    const events = data?.events ?? [];
    for (const raw of events) {
      const listing = normalizeTicketFairy(raw, now);
      if (listing) listings.push(listing);
    }
    const last = events.at(-1)?.startDate;
    if (!last || Date.parse(last) < cutoff || number >= (data?.pagination?.totalPages ?? 1)) break;
  }
  return listings;
}
