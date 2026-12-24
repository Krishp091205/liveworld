import { cityName, safeUrl, toNumber } from "../text";
import { isoSeconds } from "../time";
import type { ApiError, CategoryKey, Filters, LiveEvent } from "../types";

/** Optional source. Set TICKETMASTER_API_KEY to switch it on. */
const ROOT = "https://app.ticketmaster.com/discovery/v2";
const REVALIDATE_SECONDS = 420;
const DAY = 86_400_000;

export interface TmEvent {
  id?: string;
  name?: string;
  url?: string;
  info?: string;
  images?: Array<{ url?: string; ratio?: string; width?: number }>;
  dates?: {
    start?: { localDate?: string; localTime?: string; dateTime?: string };
    end?: { dateTime?: string };
    timezone?: string;
    status?: { code?: string };
  };
  priceRanges?: Array<{ currency?: string; min?: number; max?: number }>;
  classifications?: Array<{ primary?: boolean; family?: boolean; segment?: { name?: string }; genre?: { name?: string } }>;
  _embedded?: {
    venues?: Array<{
      name?: string;
      city?: { name?: string };
      state?: { name?: string; stateCode?: string };
      country?: { countryCode?: string };
      location?: { latitude?: string | number; longitude?: string | number };
      timezone?: string;
    }>;
    attractions?: Array<{ name?: string }>;
  };
}

const CATEGORY_NAMES: Record<CategoryKey, string> = {
  music: "Music",
  sports: "Sports",
  arts: "Arts & Theatre",
  family: "Family",
};

export function ticketmasterKey(): string | null {
  return process.env.TICKETMASTER_API_KEY?.trim() || null;
}

function pickImage(images: TmEvent["images"]): string | null {
  const wide = (images ?? []).filter((image) => image.url && image.ratio === "16_9");
  // The smallest wide picture that is still sharp on a phone at 2x.
  const sharp = wide.filter((image) => (image.width ?? 0) >= 640).sort((a, b) => (a.width ?? 0) - (b.width ?? 0));
  return safeUrl((sharp[0] ?? wide[0] ?? images?.find((image) => image.url))?.url);
}

export function normalizeTicketmaster(raw: TmEvent): LiveEvent | null {
  const url = safeUrl(raw?.url);
  if (!raw?.id || !raw.name || !url) return null;
  const venue = raw._embedded?.venues?.[0];
  const lat = toNumber(venue?.location?.latitude);
  const lon = toNumber(venue?.location?.longitude);
  const kind = raw.classifications?.find((item) => item.primary) ?? raw.classifications?.[0];
  const segment = kind?.segment?.name;
  const genre = kind?.genre?.name;
  const price = raw.priceRanges?.[0];
  const category: CategoryKey | null =
    kind?.family || segment === "Family" ? "family"
      : segment === "Music" ? "music"
        : segment === "Sports" ? "sports"
          : segment === "Arts & Theatre" ? "arts" : null;

  return {
    id: raw.id,
    source: "ticketmaster",
    name: raw.name.trim(),
    description: null,
    url,
    imageUrl: pickImage(raw.images),
    imageCredit: null,
    localDate: raw.dates?.start?.localDate ?? null,
    localTime: raw.dates?.start?.localTime ?? null,
    dateTime: raw.dates?.start?.dateTime ?? null,
    endDate: raw.dates?.end?.dateTime ?? null,
    timezone: raw.dates?.timezone ?? venue?.timezone ?? null,
    statusCode: raw.dates?.status?.code ?? null,
    venue: venue?.name ?? null,
    city: cityName(venue?.city?.name),
    state: venue?.state?.name ?? venue?.state?.stateCode ?? null,
    countryCode: venue?.country?.countryCode ?? null,
    coordinates: lat !== null && lon !== null ? { lat, lon } : null,
    category,
    genre: genre && genre !== "Undefined" ? genre : (segment ?? null),
    priceRange:
      price?.currency && typeof price.min === "number" && typeof price.max === "number"
        ? { currency: price.currency, min: price.min, max: price.max }
        : null,
    priceNote: null,
    attractions: (raw._embedded?.attractions ?? []).map((item) => item.name).filter((name): name is string => Boolean(name)),
  };
}

/** A wide UTC window. The exact "is it tonight there" test runs afterwards on every event. */
export function ticketmasterParams(filters: Filters, now: Date): URLSearchParams {
  const params = new URLSearchParams({ size: "200", sort: "date,asc", includeTBA: "no", includeTBD: "no" });
  if (filters.q) params.set("keyword", filters.q);
  if (filters.city) params.set("city", filters.city);
  if (filters.country) params.set("countryCode", filters.country);
  if (filters.category) params.set("classificationName", CATEGORY_NAMES[filters.category]);

  const at = (offset: number) => isoSeconds(new Date(now.getTime() + offset));
  // Start in the past so that shows already on stage are included.
  params.set("startDateTime", at(-DAY / 2));
  if (filters.date === "tonight") params.set("endDateTime", at(1.25 * DAY));
  if (filters.date === "weekend") params.set("endDateTime", at(7 * DAY));
  if (filters.date === "week") params.set("endDateTime", at(8 * DAY));
  return params;
}

export function upstreamError(status: number): ApiError {
  if (status === 404) {
    return { type: "not-found", title: "Event not found", status: 404, detail: "Ticketmaster no longer lists this event." };
  }
  if (status === 401 || status === 403) {
    return { type: "upstream-auth", title: "Ticketmaster did not accept the API key", status: 502, detail: "Check TICKETMASTER_API_KEY on the server." };
  }
  if (status === 429) {
    return { type: "upstream-rate-limit", title: "Ticketmaster is busy", status: 503, detail: "Try again in a few minutes." };
  }
  return { type: "upstream", title: "Ticketmaster did not answer", status: 502, detail: "Try again in a few minutes." };
}

export async function requestTicketmaster<T>(
  path: string,
  params = new URLSearchParams()
): Promise<{ ok: true; data: T } | { ok: false; error: ApiError }> {
  const key = ticketmasterKey();
  if (!key) return { ok: false, error: upstreamError(404) };
  params.set("apikey", key);
  try {
    const response = await fetch(`${ROOT}${path}?${params}`, {
      next: { revalidate: REVALIDATE_SECONDS, tags: ["ticketmaster"] },
      signal: AbortSignal.timeout(8_000),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return { ok: false, error: upstreamError(response.status) };
    return { ok: true, data: (await response.json()) as T };
  } catch {
    return { ok: false, error: upstreamError(0) };
  }
}
