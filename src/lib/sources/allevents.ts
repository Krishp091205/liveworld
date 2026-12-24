import { INDIA_ZONE } from "../india";
import { usefulSlots, WINDOW_DAYS } from "../listings";
import { cityName, safeUrl, tidy, toNumber } from "../text";
import { wallClock } from "../time";
import type { CategoryKey, Listing } from "../types";

/**
 * AllEvents: concerts, comedy and theatre in every large Indian city. Needs ALLEVENTS_API_KEY.
 * Docs: https://developer.allevents.in/docs
 *
 * Every call that returns data costs credits and holds at most 10 events, so this reads one page per
 * city, once a day. More pages or cities mean more credits.
 */
const ENDPOINT = "https://developer.allevents.in/v1/events/list_es";
const DEFAULT_CITIES = "Mumbai:Maharashtra,Delhi:Delhi,Bengaluru:Karnataka,Hyderabad:Telangana,Pune:Maharashtra,Chennai:Tamil Nadu,Kolkata:West Bengal,Goa:Goa";
const CATEGORIES = "music,comedy,theatre,dance,festivals,performances";

export interface AeEvent {
  event_id?: string;
  eventname?: string;
  event_url?: string;
  start_at?: string;
  end_at?: string;
  schedule?: { has_multiple_dates?: boolean; next_date?: string | null } | null;
  is_online?: boolean;
  venue?: {
    name?: string | null;
    city?: string | null;
    state?: string | null;
    country?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  } | null;
  categories?: string[];
  thumb_url?: string | null;
  banner_url?: string | null;
  price?: { currency?: string | null; min?: number | null; max?: number | null; is_free?: boolean } | null;
}

export function allEventsKey(): string | null {
  return process.env.ALLEVENTS_API_KEY?.trim() || null;
}

const KINDS: Array<[slug: string, category: CategoryKey, label: string]> = [
  ["comedy", "comedy", "Comedy"],
  ["theatre", "stage", "Theatre"],
  ["dance", "stage", "Dance"],
  ["music", "music", "Music"],
  ["concerts", "music", "Concert"],
  ["festivals", "music", "Festival"],
  ["performances", "stage", "Performance"],
];

/** next.config.ts only allows pictures from AllEvents' own servers. */
function ownImage(value: string | null | undefined): string | null {
  const url = safeUrl(value);
  return url && new URL(url).hostname.endsWith(".allevents.in") ? url : null;
}

export function normalizeAllEvents(raw: AeEvent, now: Date): Listing | null {
  const url = safeUrl(raw.event_url);
  if (!raw.event_id || !raw.eventname || !url || raw.is_online) return null;
  if (raw.venue?.country && !/^(india|in)$/i.test(raw.venue.country)) return null;

  // For a series, start_at is the first night, which may be long gone.
  const series = raw.schedule?.has_multiple_dates;
  const start = Date.parse((series ? raw.schedule?.next_date : raw.start_at) ?? "");
  if (!Number.isFinite(start)) return null;
  const end = Date.parse(raw.end_at ?? "");
  const known = !series && Number.isFinite(end) && end > start;
  const slots = usefulSlots([{ start: new Date(start).toISOString(), end: known ? new Date(end).toISOString() : null }], now);
  if (!slots.length) return null;

  const kind = KINDS.find(([slug]) => raw.categories?.includes(slug));
  const lat = toNumber(raw.venue?.latitude);
  const lon = toNumber(raw.venue?.longitude);
  const min = toNumber(raw.price?.min);
  const max = toNumber(raw.price?.max) ?? min;
  const currency = raw.price?.currency;

  return {
    slots,
    event: {
      id: `ae-${raw.event_id}`,
      source: "allevents",
      name: raw.eventname.trim(),
      description: null,
      // Kept exactly as sent, tracking part included, as the API terms ask.
      url,
      imageUrl: ownImage(raw.banner_url) ?? ownImage(raw.thumb_url),
      imageCredit: null,
      timezone: INDIA_ZONE,
      statusCode: null,
      venue: tidy(raw.venue?.name, 100),
      city: cityName(raw.venue?.city),
      state: raw.venue?.state ?? null,
      coordinates: lat !== null && lon !== null ? { lat, lon } : null,
      category: kind?.[1] ?? null,
      genre: kind?.[2] ?? null,
      priceRange: !raw.price?.is_free && min !== null && max !== null && currency ? { currency, min, max } : null,
      priceNote: raw.price?.is_free ? "Free" : null,
      attractions: [],
    },
  };
}

export function cityList(): Array<{ city: string; state: string }> {
  return (process.env.ALLEVENTS_CITIES || DEFAULT_CITIES)
    .split(",")
    .map((pair) => pair.split(":").map((part) => part.trim()))
    .filter(([city]) => city)
    .map(([city, state]) => ({ city, state: state ?? "" }));
}

async function readCity(city: { city: string; state: string }, key: string, now: Date): Promise<AeEvent[]> {
  const day = (offset: number) => wallClock(new Date(now.getTime() + offset * 86_400_000), INDIA_ZONE).date;
  const params = new URLSearchParams({
    city: city.city,
    country: "India",
    category: CATEGORIES,
    sdate: day(0),
    edate: day(WINDOW_DAYS),
    sort: "popular",
    reqRows: "10",
  });
  if (city.state) params.set("state", city.state);

  const response = await fetch(`${ENDPOINT}?${params}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
    headers: { Accept: "application/json", "X-API-Key": key },
  });
  const body = (await response.json().catch(() => null)) as { data?: AeEvent[] | false; code?: string; message?: string } | null;
  if (!response.ok) throw new Error(`AllEvents, ${city.city}: ${body?.code ?? response.status}`);
  return Array.isArray(body?.data) ? body.data : [];
}

/** After a total failure, such as used-up credits, wait before asking again. */
const PAUSE = 3_600_000;
let pausedUntil = 0;

export async function fetchAllEvents(now: Date): Promise<Listing[]> {
  const key = allEventsKey();
  if (!key) return [];
  if (now.getTime() < pausedUntil) throw new Error("AllEvents is paused after a failure");

  const settled = await Promise.allSettled(cityList().map((city) => readCity(city, key, now)));
  const failures = settled.filter((result) => result.status === "rejected");
  for (const failure of failures) console.error("[liveworld]", (failure.reason as Error).message);
  if (failures.length === settled.length) {
    pausedUntil = now.getTime() + PAUSE;
    throw new Error("AllEvents failed for every city");
  }

  const found = new Map<string, Listing>();
  for (const result of settled) {
    if (result.status !== "fulfilled") continue;
    for (const raw of result.value) {
      const listing = normalizeAllEvents(raw, now);
      if (listing) found.set(listing.event.id, listing);
    }
  }
  return [...found.values()];
}
