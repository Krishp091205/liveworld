import "server-only";

import { unstable_cache } from "next/cache";
import { pickSlot, withSlot } from "./listings";
import { fetchHelsinki } from "./sources/helsinki";
import { fetchParis } from "./sources/paris";
import { fetchTicketFairy } from "./sources/ticketfairy";
import {
  normalizeTicketmaster,
  requestTicketmaster,
  ticketmasterKey,
  ticketmasterParams,
  type TmEvent,
} from "./sources/ticketmaster";
import { matchesFilters } from "./queries";
import { endOf, matchesDate } from "./time";
import type { ApiError, EventResult, EventsResult, Filters, Listing, LiveEvent, SourceId, SourceStatus } from "./types";

/** Open feeds are downloaded again at most once an hour. */
const REFRESH_SECONDS = 3600;

type Feed = { fetchedAt: string; listings: Listing[] };
type OpenSource = Exclude<SourceId, "ticketmaster">;

const loaders: Record<OpenSource, (now: Date) => Promise<Listing[]>> = {
  ticketfairy: fetchTicketFairy,
  paris: fetchParis,
  helsinki: fetchHelsinki,
};

/**
 * The slim result is cached, not the raw download. If a refresh throws, Next.js keeps serving the
 * last good copy, so one feed being down never empties the page.
 */
const loadFeed = unstable_cache(
  async (source: OpenSource): Promise<Feed> => {
    const now = new Date();
    return { fetchedAt: now.toISOString(), listings: await loaders[source](now) };
  },
  ["liveworld-feed-v1"],
  { revalidate: REFRESH_SECONDS, tags: ["feeds"] }
);

async function openFeeds(): Promise<{ listings: Listing[]; sources: SourceStatus[] }> {
  const ids = Object.keys(loaders) as OpenSource[];
  const settled = await Promise.allSettled(ids.map((id) => loadFeed(id)));
  const listings: Listing[] = [];
  const sources = settled.map((result, index): SourceStatus => {
    if (result.status === "rejected") {
      console.error(`[liveworld] feed "${ids[index]}" failed:`, result.reason);
      return { id: ids[index], ok: false, count: 0, fetchedAt: null };
    }
    listings.push(...result.value.listings);
    return { id: ids[index], ok: true, count: result.value.listings.length, fetchedAt: result.value.fetchedAt };
  });
  return { listings, sources };
}

const nothingLoaded: ApiError = {
  type: "all-sources-failed",
  title: "The event feeds are not answering",
  status: 502,
  detail: "None of the sources could be reached just now. Try again in a few minutes.",
};

function byStart(a: LiveEvent, b: LiveEvent): number {
  return (a.dateTime ?? a.localDate ?? "9999").localeCompare(b.dateTime ?? b.localDate ?? "9999");
}

export async function searchEvents(filters: Filters, now = new Date()): Promise<EventsResult> {
  const withTicketmaster = ticketmasterKey() !== null;
  const [open, tm] = await Promise.all([
    openFeeds(),
    withTicketmaster
      ? requestTicketmaster<{ _embedded?: { events?: TmEvent[] } }>("/events.json", ticketmasterParams(filters, now))
      : null,
  ]);

  const sources = [...open.sources];
  const events = open.listings
    .map((listing) => pickSlot(listing, filters.date, now))
    .filter((event): event is LiveEvent => event !== null && matchesFilters(event, filters));

  if (tm) {
    if (!tm.ok) console.error("[liveworld] Ticketmaster failed:", tm.error.title);
    const found = tm.ok
      ? (tm.data._embedded?.events ?? [])
          .map(normalizeTicketmaster)
          .filter((event): event is LiveEvent => event !== null && matchesDate(event, filters.date, now))
      : [];
    events.push(...found);
    sources.unshift({ id: "ticketmaster", ok: tm.ok, count: found.length, fetchedAt: tm.ok ? now.toISOString() : null });
  }

  if (sources.every((source) => !source.ok)) return { ok: false, error: nothingLoaded };

  const countries = new Set(open.listings.map((listing) => listing.event.countryCode));
  for (const event of events) countries.add(event.countryCode);
  if (filters.country) countries.add(filters.country);

  return {
    ok: true,
    events: events.sort(byStart),
    countries: [...countries].filter((code): code is string => Boolean(code && /^[A-Z]{2}$/.test(code))),
    sources,
  };
}

const notFound: ApiError = {
  type: "not-found",
  title: "Event not found",
  status: 404,
  detail: "This event is over, or its source no longer lists it.",
};

/** Takes the id as it appears in the address, encoded or not. */
export async function getEventById(rawId: string, now = new Date()): Promise<EventResult> {
  let id: string;
  try {
    id = decodeURIComponent(rawId);
  } catch {
    return { ok: false, error: notFound };
  }
  if (/^(tf|paris|hel)-/.test(id)) {
    const { listings, sources } = await openFeeds();
    const listing = listings.find((item) => item.event.id === id);
    if (!listing) {
      return { ok: false, error: sources.some((source) => !source.ok) ? nothingLoaded : notFound };
    }
    const next = listing.slots.find((slot) => endOf(slot.start, slot.end) > now.getTime()) ?? listing.slots.at(-1);
    return next ? { ok: true, event: withSlot(listing, next) } : { ok: false, error: notFound };
  }

  if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) return { ok: false, error: notFound };
  const result = await requestTicketmaster<TmEvent>(`/events/${encodeURIComponent(id)}.json`);
  if (!result.ok) return result;
  const event = normalizeTicketmaster(result.data);
  return event ? { ok: true, event } : { ok: false, error: notFound };
}

export async function sourceReport(): Promise<SourceStatus[]> {
  return (await openFeeds()).sources;
}
