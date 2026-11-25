import { todayInTimezone } from "./format";
import type { CategoryKey, DateFilter, Filters, LiveEvent, SearchOptions } from "./types";

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function isoDay(date: Date): string {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function parseFilters(params: RawParams): Filters {
  const category = first(params.category);
  const date = first(params.date);
  const view = first(params.view);

  const allowedCategories: CategoryKey[] = ["music", "sports", "arts", "family"];
  const allowedDates: DateFilter[] = ["tonight", "weekend", "week", "any"];

  return {
    q: first(params.q).slice(0, 120),
    category: allowedCategories.includes(category as CategoryKey) ? (category as CategoryKey) : "",
    date: allowedDates.includes(date as DateFilter) ? (date as DateFilter) : "tonight",
    city: first(params.city).slice(0, 80),
    country: first(params.country).slice(0, 2).toUpperCase(),
    view: view === "map" ? "map" : "list",
  };
}

/** Build the upstream query. Date windows use UTC; local-day checks happen after normalization. */
export function toSearchOptions(filters: Filters, now = new Date()): SearchOptions {
  const options: SearchOptions = {
    keyword: filters.q || undefined,
    city: filters.city || undefined,
    country: filters.country || undefined,
    category: filters.category || undefined,
    size: 100,
    sort: "date,asc",
  };

  if (filters.date === "any") return options;

  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);

  if (filters.date === "tonight") {
    options.from = now.toISOString();
    options.to = new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString();
    return options;
  }

  if (filters.date === "weekend") {
    const daysUntilFriday = (5 - start.getUTCDay() + 7) % 7;
    start.setUTCDate(start.getUTCDate() + daysUntilFriday);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 2);
    end.setUTCHours(23, 59, 59, 999);
    options.from = start.toISOString();
    options.to = end.toISOString();
    return options;
  }

  options.from = `${isoDay(start)}T00:00:00Z`;
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 7);
  end.setUTCHours(23, 59, 59, 999);
  options.to = end.toISOString();
  return options;
}

/** "Tonight" is judged in the venue's own time zone. */
export function keepTonight(events: LiveEvent[], now = new Date()): LiveEvent[] {
  return events.filter((event) => event.localDate && event.localDate === todayInTimezone(event.timezone, now));
}
