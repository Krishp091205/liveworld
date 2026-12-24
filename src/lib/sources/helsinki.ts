import { cityName, safeUrl, tidy, toNumber } from "../text";
import { usefulSlots, WINDOW_DAYS } from "../listings";
import { isoSeconds } from "../time";
import type { CategoryKey, Listing } from "../types";

/** City of Helsinki "Linked Events", CC BY 4.0. Docs: https://dev.hel.fi/apis/linkedevents/ */
const ENDPOINT = "https://api.hel.fi/linkedevents/v1/event/";
const MAX_PAGES = 4;
const ZONE = "Europe/Helsinki";

type Translated = { en?: string | null; fi?: string | null; sv?: string | null } | null | undefined;

export interface HelsinkiEvent {
  id?: string;
  data_source?: string;
  name?: Translated;
  short_description?: Translated;
  start_time?: string | null;
  end_time?: string | null;
  event_status?: string | null;
  info_url?: Translated;
  offers?: Array<{ is_free?: boolean; info_url?: Translated }>;
  images?: Array<{ url?: string; license?: string | null; photographer_name?: string | null }>;
  keywords?: Array<{ id?: string }>;
  location?: {
    name?: Translated;
    address_locality?: Translated;
    position?: { coordinates?: [number, number] } | null;
  } | null;
}

/** Subject codes from the Finnish ontology that mark a show. Order decides the label. */
const SHOWS: Array<[code: string, category: CategoryKey, label: string]> = [
  ["yso:p11185", "music", "Concert"],
  ["yso:p24765", "music", "Gig"],
  ["yso:p9244", "arts", "Comedy"],
  ["yso:p19376", "arts", "Drag show"],
  ["yso:p2315", "arts", "Theatre"],
  ["yso:p2625", "arts", "Theatre"],
  ["yso:p1235", "arts", "Film"],
  ["yso:p1278", "arts", "Dance"],
];

/**
 * The same feed lists peer groups, health advice and playground mornings. Those are not shows, and
 * some are private in nature, so anything carrying one of these codes is dropped.
 */
const NOT_A_SHOW = new Set([
  "yso:p10727", // participation
  "yso:p1947", // well-being
  "yso:p2149", // guidance
  "yso:p14004", // conversation
  "yso:p916", // physical training
  "yso:p12878", // peer support
  "yso:p2608", // memory disorders
  "yso:p1949", // mental health
  "yso:p5121", // exhibitions
  "yso:p8105", // playgrounds
]);
const FOR_CHILDREN = new Set(["yso:p4354", "yso:p13050", "yso:p4363", "yso:p316"]);

function pick(value: Translated): string | null {
  return value?.en?.trim() || value?.fi?.trim() || value?.sv?.trim() || null;
}

export function normalizeHelsinki(raw: HelsinkiEvent, now: Date): Listing | null {
  const name = pick(raw.name);
  if (!raw.id || !name || !raw.start_time) return null;

  const codes = new Set((raw.keywords ?? []).map((keyword) => keyword.id ?? ""));
  const show = SHOWS.find(([code]) => codes.has(code));
  if (!show || [...codes].some((code) => NOT_A_SHOW.has(code))) return null;

  const slots = usefulSlots([{ start: raw.start_time, end: raw.end_time ?? null }], now);
  if (!slots.length) return null;

  const [lon, lat] = raw.location?.position?.coordinates ?? [];
  const latitude = toNumber(lat);
  const longitude = toNumber(lon);
  // Other images are licensed for the city's own use only.
  const image = raw.images?.find((item) => item.license === "cc_by");
  const offer = raw.offers?.[0];

  return {
    slots,
    event: {
      id: `hel-${raw.id}`,
      source: "helsinki",
      name,
      description: tidy(pick(raw.short_description)),
      url:
        safeUrl(pick(offer?.info_url)) ??
        safeUrl(pick(raw.info_url)) ??
        `https://tapahtumat.hel.fi/en/events/${raw.id}`,
      imageUrl: safeUrl(image?.url),
      imageCredit: tidy(image?.photographer_name, 80),
      timezone: ZONE,
      statusCode:
        raw.event_status === "EventCancelled" ? "canceled" : raw.event_status === "EventPostponed" ? "postponed" : null,
      venue: pick(raw.location?.name),
      city: cityName(pick(raw.location?.address_locality)) ?? "Helsinki",
      state: null,
      countryCode: "FI",
      coordinates: latitude !== null && longitude !== null ? { lat: latitude, lon: longitude } : null,
      category: [...codes].some((code) => FOR_CHILDREN.has(code)) ? "family" : show[1],
      genre: show[2],
      priceRange: null,
      priceNote: offer?.is_free ? "Free" : offer ? "Paid" : null,
      attractions: [],
    },
  };
}

export async function fetchHelsinki(now: Date): Promise<Listing[]> {
  const params = new URLSearchParams({
    format: "json",
    page_size: "100",
    start: "now",
    end: isoSeconds(new Date(now.getTime() + WINDOW_DAYS * 86_400_000)).slice(0, 10),
    max_duration: "1d",
    include: "location,keywords",
    sort: "start_time",
    event_type: "General",
    super_event_type: "none",
    keyword: SHOWS.map(([code]) => code).join(","),
  });

  const listings: Listing[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    params.set("page", String(page));
    const response = await fetch(`${ENDPOINT}?${params}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error(`Helsinki Linked Events answered ${response.status}`);
    const body = (await response.json()) as { data?: HelsinkiEvent[]; meta?: { next?: string | null } };
    for (const raw of body.data ?? []) {
      const listing = normalizeHelsinki(raw, now);
      if (listing) listings.push(listing);
    }
    if (!body.meta?.next) break;
  }
  return listings;
}
