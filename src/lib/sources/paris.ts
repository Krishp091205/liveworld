import { cityName, safeUrl, tidy, toNumber } from "../text";
import { usefulSlots, WINDOW_DAYS } from "../listings";
import { zonedToUtc } from "../time";
import type { CategoryKey, Listing, Slot } from "../types";

/** City of Paris agenda "Que faire à Paris", open data under ODbL. */
const ENDPOINT = "https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/que-faire-a-paris-/exports/json";
const ZONE = "Europe/Paris";

export interface ParisEvent {
  id?: string;
  url?: string;
  title?: string;
  lead_text?: string | null;
  occurrences?: string | null;
  cover_url?: string | null;
  cover_credit?: string | null;
  address_name?: string | null;
  address_city?: string | null;
  lat_lon?: { lat?: number; lon?: number } | null;
  price_type?: string | null;
  qfap_tags?: string | null;
}

const FIELDS = [
  "id", "url", "title", "lead_text", "occurrences", "cover_url", "cover_credit",
  "address_name", "address_city", "lat_lon", "price_type", "qfap_tags",
];

/** Tags that make a listing a show. Workshops, talks and guided walks are left out. */
const TAGS: Array<[tag: string, category: CategoryKey, label: string]> = [
  ["Enfants", "family", "Family"],
  ["Concert", "music", "Concert"],
  ["Spectacle musical", "music", "Musical"],
  ["Humour", "arts", "Comedy"],
  ["Théâtre", "arts", "Theatre"],
  ["Danse", "arts", "Dance"],
  ["Cirque", "arts", "Circus"],
  ["Festival", "music", "Festival"],
];
const NOT_A_SHOW = ["Atelier", "Conférence", "Balade urbaine", "Expo", "Solidarité", "Santé"];

/**
 * "2026-12-26T20:30:00+02:00_2026-12-26T22:00:00+02:00;…"
 * The clock time is right but the feed keeps the summer offset all year, so the offset is ignored
 * and worked out again for Paris.
 */
export function parseOccurrences(value: string | null | undefined): Slot[] {
  return (value ?? "").split(";").flatMap((part) => {
    const [start, end] = part.split("_").map((stamp) => /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})/.exec(stamp ?? ""));
    if (!start) return [];
    return [{
      start: zonedToUtc(start[1], start[2], ZONE).toISOString(),
      end: end ? zonedToUtc(end[1], end[2], ZONE).toISOString() : null,
    }];
  });
}

export function normalizeParis(raw: ParisEvent, now: Date): Listing | null {
  const url = safeUrl(raw.url);
  if (!raw.id || !raw.title || !url) return null;

  const tags = (raw.qfap_tags ?? "").split(";").map((tag) => tag.trim());
  const match = TAGS.find(([tag]) => tags.includes(tag));
  if (!match || tags.some((tag) => NOT_A_SHOW.includes(tag))) return null;

  const slots = usefulSlots(parseOccurrences(raw.occurrences), now);
  if (!slots.length) return null;

  const lat = toNumber(raw.lat_lon?.lat);
  const lon = toNumber(raw.lat_lon?.lon);
  // "Paris 10e" and "PARIS" are the same city to a visitor.
  const city = cityName(raw.address_city) ?? "Paris";

  return {
    slots,
    event: {
      id: `paris-${raw.id}`,
      source: "paris",
      name: raw.title.trim(),
      description: tidy(raw.lead_text),
      url,
      imageUrl: safeUrl(raw.cover_url),
      imageCredit: tidy(raw.cover_credit, 80),
      timezone: ZONE,
      statusCode: null,
      venue: raw.address_name?.trim() || null,
      city: /^paris\b/i.test(city) ? "Paris" : city,
      state: null,
      countryCode: "FR",
      coordinates: lat !== null && lon !== null ? { lat, lon } : null,
      category: match[1],
      genre: match[2],
      priceRange: null,
      priceNote: raw.price_type === "gratuit" ? "Free" : raw.price_type === "payant" ? "Paid" : null,
      attractions: [],
    },
  };
}

export async function fetchParis(now: Date): Promise<Listing[]> {
  const params = new URLSearchParams({
    where: `date_end >= now() and date_start <= now(days=${WINDOW_DAYS})`,
    select: FIELDS.join(","),
  });
  const response = await fetch(`${ENDPOINT}?${params}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`Paris open data answered ${response.status}`);
  const rows = (await response.json()) as ParisEvent[];
  return rows.map((row) => normalizeParis(row, now)).filter((row): row is Listing => row !== null);
}
