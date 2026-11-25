import "server-only";

import { metric } from "@vercel/functions";
import { normalizeEvent } from "./normalize";
import type {
  ApiError,
  CategoryKey,
  EventResult,
  EventsResult,
  SearchOptions,
  TmEvent,
  TmEventsResponse,
} from "./types";

const ROOT = "https://app.ticketmaster.com/discovery/v2";
const REVALIDATE_SECONDS = 420;

/** Custom metrics are a Vercel feature; never let a local/dev emission break a request. */
function emitMetric(name: string, value: number, attributes: Record<string, string>) {
  try {
    metric(name, value, attributes);
  } catch {
    // No-op outside a Vercel Function invocation.
  }
}

const CATEGORY_NAMES: Record<CategoryKey, string> = {
  music: "Music",
  sports: "Sports",
  arts: "Arts & Theatre",
  family: "Family",
};

function configError(): ApiError {
  return {
    type: "https://liveworld.app/errors/unconfigured",
    title: "Ticketmaster is not configured",
    status: 503,
    detail: "Add TICKETMASTER_API_KEY to the server environment to load events.",
  };
}

function upstreamError(status: number): ApiError {
  if (status === 401 || status === 403) {
    return {
      type: "https://liveworld.app/errors/upstream-auth",
      title: "Ticketmaster rejected the API key",
      status: 502,
      detail: "The key is present but Ticketmaster did not accept it. Check the key in your Vercel environment variables.",
    };
  }
  if (status === 429) {
    return {
      type: "https://liveworld.app/errors/upstream-rate-limit",
      title: "Ticketmaster is rate limiting requests",
      status: 503,
      detail: "Try again shortly. Responses are cached for seven minutes to reduce upstream calls.",
    };
  }
  return {
    type: "https://liveworld.app/errors/upstream",
    title: "Ticketmaster is unavailable",
    status: 502,
    detail: "The official event API did not return a usable response. Nothing was substituted.",
  };
}

async function request<T>(
  path: string,
  params: URLSearchParams,
  endpoint: "events.search" | "event.detail"
): Promise<{ ok: true; data: T } | { ok: false; error: ApiError }> {
  const apiKey = process.env.TICKETMASTER_API_KEY;
  if (!apiKey) return { ok: false, error: configError() };

  params.set("apikey", apiKey);
  const startedAt = performance.now();
  let outcome = "success";

  try {
    const response = await fetch(`${ROOT}${path}?${params.toString()}`, {
      next: { revalidate: REVALIDATE_SECONDS, tags: ["ticketmaster"] },
      signal: AbortSignal.timeout(8000),
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      outcome = String(response.status);
      return { ok: false, error: upstreamError(response.status) };
    }

    return { ok: true, data: (await response.json()) as T };
  } catch {
    outcome = "network_error";
    return { ok: false, error: upstreamError(0) };
  } finally {
    emitMetric("ticketmaster.request", 1, { outcome, endpoint });
    emitMetric("ticketmaster.duration_ms", performance.now() - startedAt, { outcome, endpoint });
  }
}

function clean(value: string | undefined, max = 120): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
}

export async function searchEvents(options: SearchOptions = {}): Promise<EventsResult> {
  const params = new URLSearchParams();
  const keyword = clean(options.keyword);
  const city = clean(options.city, 80);
  const country = clean(options.country, 2)?.toUpperCase();
  const from = clean(options.from, 40);
  const to = clean(options.to, 40);
  const sort = clean(options.sort, 40) ?? "date,asc";

  if (keyword) params.set("keyword", keyword);
  if (city) params.set("city", city);
  if (country && /^[A-Z]{2}$/.test(country)) params.set("countryCode", country);
  if (options.category) params.set("classificationName", CATEGORY_NAMES[options.category]);
  if (from) params.set("startDateTime", from);
  if (to) params.set("endDateTime", to);

  const size = Math.min(Math.max(options.size ?? 100, 1), 200);
  const page = Math.min(Math.max(options.page ?? 0, 0), Math.floor((1000 - size) / size));
  params.set("size", String(size));
  params.set("page", String(page));
  params.set("sort", sort);
  params.set("includeTBA", "no");
  params.set("includeTBD", "no");

  const result = await request<TmEventsResponse>("/events.json", params, "events.search");
  if (!result.ok) return result;

  const rawEvents = result.data._embedded?.events ?? [];
  const events = rawEvents
    .map((event: TmEvent) => normalizeEvent(event))
    .filter((event): event is NonNullable<typeof event> => event !== null);

  return { ok: true, events, total: result.data.page?.totalElements ?? events.length };
}

export async function getEventById(id: string): Promise<EventResult> {
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) {
    return {
      ok: false,
      error: {
        type: "https://liveworld.app/errors/invalid-id",
        title: "Invalid event id",
        status: 400,
        detail: "That event id is not in a recognised format.",
      },
    };
  }

  const result = await request<TmEvent>(`/events/${encodeURIComponent(id)}.json`, new URLSearchParams(), "event.detail");
  if (!result.ok) return result;

  const event = normalizeEvent(result.data);
  if (!event) {
    return {
      ok: false,
      error: {
        type: "https://liveworld.app/errors/not-found",
        title: "Event not found",
        status: 404,
        detail: "Ticketmaster did not return a usable event for this id.",
      },
    };
  }

  return { ok: true, event };
}
