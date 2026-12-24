import { INDIA_ZONE } from "../india";
import { usefulSlots, WINDOW_DAYS } from "../listings";
import { decode, safeUrl, tidy, toNumber } from "../text";
import { wallClock, zonedToUtc } from "../time";
import type { CategoryKey, Listing, SourceId } from "../types";

/**
 * Indian venues that publish their own programme through The Events Calendar, a WordPress plugin with
 * a public JSON feed. To add a venue, check that https://<site>/wp-json/tribe/events/v1/events answers,
 * then add a line here and in info.ts.
 */
const VENUES = {
  bic: { site: "https://bangaloreinternationalcentre.org", venue: "Bangalore International Centre", city: "Bengaluru", state: "Karnataka" },
  mog: { site: "https://museumofgoa.com", venue: "Museum of Goa", city: "Goa", state: "Goa" },
} as const satisfies Partial<Record<SourceId, { site: string; venue: string; city: string; state: string }>>;

export type VenueId = keyof typeof VENUES;

export interface VenueEvent {
  id?: number;
  url?: string;
  title?: string;
  description?: string;
  excerpt?: string;
  image?: { url?: string } | false;
  all_day?: boolean;
  start_date?: string;
  end_date?: string;
  cost?: string;
  categories?: Array<{ name?: string }>;
  venue?: { venue?: string } | unknown[];
}

const KINDS: Array<[words: RegExp, category: CategoryKey, label: string]> = [
  [/\b(kids|children|family|young)\b/i, "family", "Family"],
  [/\b(comedy|stand-?up)\b/i, "comedy", "Comedy"],
  [/\b(music|concert|gig)\b/i, "music", "Music"],
  [/\b(film|cinema|screening|documentary)\b/i, "stage", "Film"],
  [/\b(theatre|play|drama)\b/i, "stage", "Theatre"],
  [/\bdance\b/i, "stage", "Dance"],
  [/\bperforming arts\b/i, "stage", "Performance"],
  [/\bworkshops?\b/i, "talks", "Workshop"],
];

function classify(event: VenueEvent): [CategoryKey, string] {
  const tags = (event.categories ?? []).map((item) => item.name ?? "").join(" | ");
  // The venue's own labels come first, the title only when they say nothing.
  for (const text of [tags, event.title ?? ""]) {
    const match = KINDS.find(([words]) => words.test(text));
    if (match) return [match[1], match[2]];
  }
  return ["talks", "Talk"];
}

function price(cost: string | undefined) {
  const text = decode(cost ?? "").trim();
  if (/^free$/i.test(text)) return { priceRange: null, priceNote: "Free" };
  const amount = /^(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)$/i.exec(text);
  const value = amount ? toNumber(amount[1].replace(/,/g, "")) : null;
  return value !== null
    ? { priceRange: { currency: "INR", min: value, max: value }, priceNote: null }
    : { priceRange: null, priceNote: tidy(text, 24) };
}

/** Clock times are read as Indian time: some of these sites leave their zone set to UTC by mistake. */
function instant(value: string | undefined): string | null {
  const match = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/.exec(value ?? "");
  return match ? zonedToUtc(match[1], match[2], INDIA_ZONE).toISOString() : null;
}

export function normalizeVenue(id: VenueId, raw: VenueEvent, now: Date): Listing | null {
  const home = VENUES[id];
  const url = safeUrl(raw.url);
  const start = instant(raw.start_date);
  const name = tidy(raw.title, 160);
  if (!raw.id || !url || !name || !start || raw.all_day) return null;

  const slots = usefulSlots([{ start, end: instant(raw.end_date) }], now);
  if (!slots.length) return null;

  const [category, genre] = classify(raw);
  const room = !Array.isArray(raw.venue) ? tidy((raw.venue as { venue?: string } | undefined)?.venue, 80) : null;
  return {
    slots,
    event: {
      id: `${id}-${raw.id}`,
      source: id,
      name,
      description: tidy(raw.excerpt) ?? tidy(raw.description),
      url,
      imageUrl: raw.image ? safeUrl(raw.image.url) : null,
      imageCredit: null,
      timezone: INDIA_ZONE,
      statusCode: null,
      venue: room && room !== home.venue ? `${room}, ${home.venue}` : home.venue,
      city: home.city,
      state: home.state,
      coordinates: null,
      category,
      genre,
      ...price(raw.cost),
      attractions: [],
    },
  };
}

export async function fetchVenue(id: VenueId, now: Date): Promise<Listing[]> {
  const day = (offset: number) => wallClock(new Date(now.getTime() + offset * 86_400_000), INDIA_ZONE).date;
  const params = new URLSearchParams({ per_page: "50", start_date: day(0), end_date: day(WINDOW_DAYS) });
  const response = await fetch(`${VENUES[id].site}/wp-json/tribe/events/v1/events?${params}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`${VENUES[id].venue} answered ${response.status}`);
  const body = (await response.json()) as { events?: VenueEvent[] };
  return (body.events ?? []).map((raw) => normalizeVenue(id, raw, now)).filter((item): item is Listing => item !== null);
}
