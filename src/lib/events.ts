import "server-only";

import { unstable_cache } from "next/cache";
import { pickSlot, withSlot } from "./listings";
import { matchesFilters } from "./queries";
import { allEventsKey, fetchAllEvents } from "./sources/allevents";
import { fetchTicketFairy } from "./sources/ticketfairy";
import { fetchVenue } from "./sources/venues";
import { endOf } from "./time";
import type { ApiError, CategoryKey, EventResult, EventsResult, Filters, Listing, LiveEvent, SourceId, SourceStatus } from "./types";

const HOUR = 3600;
type Feed = { fetchedAt: string; listings: Listing[] };

/**
 * The slim result is cached, not the raw download. If a refresh throws, Next.js keeps serving the
 * last good copy, so one feed being down never empties the page.
 */
function cached(id: SourceId, load: (now: Date) => Promise<Listing[]>, seconds: number) {
  return unstable_cache(
    async (): Promise<Feed> => {
      const now = new Date();
      return { fetchedAt: now.toISOString(), listings: await load(now) };
    },
    ["liveworld-india-v1", id],
    { revalidate: seconds, tags: ["feeds", `feed-${id}`] }
  );
}

const feeds: Record<SourceId, () => Promise<Feed>> = {
  // Paid by the call, so once a day.
  allevents: cached("allevents", fetchAllEvents, 24 * HOUR),
  ticketfairy: cached("ticketfairy", fetchTicketFairy, HOUR),
  bic: cached("bic", (now) => fetchVenue("bic", now), HOUR),
  mog: cached("mog", (now) => fetchVenue("mog", now), HOUR),
};

export function activeSources(): SourceId[] {
  return (Object.keys(feeds) as SourceId[]).filter((id) => id !== "allevents" || allEventsKey());
}

/** Requests that arrive together share one download. Without this, each would spend AllEvents credits. */
const running = new Map<SourceId, Promise<Feed>>();

function loadFeed(id: SourceId): Promise<Feed> {
  const current = running.get(id);
  if (current) return current;
  const next = feeds[id]().finally(() => running.delete(id));
  running.set(id, next);
  return next;
}

async function loadAll(): Promise<{ listings: Listing[]; sources: SourceStatus[] }> {
  const ids = activeSources();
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

export async function searchEvents(filters: Filters, now = new Date()): Promise<EventsResult> {
  const { listings, sources } = await loadAll();
  if (sources.every((source) => !source.ok)) return { ok: false, error: nothingLoaded };

  const events = listings
    .map((listing) => pickSlot(listing, filters.date, now))
    .filter((event): event is LiveEvent => event !== null && matchesFilters(event, filters))
    .sort((a, b) => (a.dateTime ?? "9999").localeCompare(b.dateTime ?? "9999"));

  // Choices for the filters come from everything still ahead, not only what is showing.
  const ahead = listings.filter((listing) => pickSlot(listing, "any", now));
  const cities = new Set(ahead.map((listing) => listing.event.city).filter((city): city is string => city !== null));
  if (filters.city) cities.add(filters.city);
  const categories = new Set(ahead.map((listing) => listing.event.category).filter((item): item is CategoryKey => item !== null));

  return { ok: true, events, cities: [...cities].sort(), categories: [...categories], sources };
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
  const { listings, sources } = await loadAll();
  const listing = listings.find((item) => item.event.id === id);
  if (!listing) return { ok: false, error: sources.some((source) => !source.ok) ? nothingLoaded : notFound };
  const next = listing.slots.find((slot) => endOf(slot.start, slot.end) > now.getTime()) ?? listing.slots.at(-1);
  return next ? { ok: true, event: withSlot(listing, next) } : { ok: false, error: notFound };
}

export async function sourceReport(): Promise<SourceStatus[]> {
  return (await loadAll()).sources;
}
