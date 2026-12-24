import { fold } from "./text";
import type { CategoryKey, DateFilter, Filters, LiveEvent } from "./types";

type RawParams = Record<string, string | string[] | undefined>;

export const CATEGORIES: Array<{ value: CategoryKey | ""; label: string }> = [
  { value: "", label: "Everything" },
  { value: "music", label: "Music" },
  { value: "arts", label: "Stage & film" },
  { value: "family", label: "Family" },
  { value: "sports", label: "Sport" },
];

export const DATES: Array<{ value: DateFilter; label: string }> = [
  { value: "tonight", label: "Tonight" },
  { value: "weekend", label: "This weekend" },
  { value: "week", label: "Next 7 days" },
  { value: "any", label: "Any date" },
];

export const PAGE_SIZE = 40;
const MAX_SHOWN = 400;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? (value[0] ?? "") : (value ?? "")).trim();
}

export function parseFilters(params: RawParams): Filters {
  const category = first(params.category);
  const date = first(params.date);
  const country = first(params.country).toUpperCase();
  const show = Number.parseInt(first(params.show), 10);

  return {
    q: first(params.q).slice(0, 120),
    category: CATEGORIES.some((item) => item.value === category) ? (category as CategoryKey | "") : "",
    date: DATES.some((item) => item.value === date) ? (date as DateFilter) : "tonight",
    city: first(params.city).slice(0, 80),
    country: /^[A-Z]{2}$/.test(country) ? country : "",
    view: first(params.view) === "map" ? "map" : "list",
    show: Number.isFinite(show) ? Math.min(Math.max(show, PAGE_SIZE), MAX_SHOWN) : PAGE_SIZE,
  };
}

/** The address of the home page with some filters changed. Defaults are left out. */
export function hrefFor(filters: Filters, change: Partial<Filters> = {}): string {
  // A changed filter means a new list, so the row count starts again.
  const next = { ...filters, show: PAGE_SIZE, ...change };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.category) params.set("category", next.category);
  if (next.date !== "tonight") params.set("date", next.date);
  if (next.city) params.set("city", next.city);
  if (next.country) params.set("country", next.country);
  if (next.view === "map") params.set("view", "map");
  if (next.show > PAGE_SIZE) params.set("show", String(next.show));
  const query = params.toString();
  return query ? `/?${query}` : "/";
}

/** Text, place and category filters. The date is handled by matchesDate. */
export function matchesFilters(event: LiveEvent, filters: Filters): boolean {
  if (filters.category && event.category !== filters.category) return false;
  if (filters.country && event.countryCode !== filters.country) return false;
  if (filters.city && !fold(event.city ?? "").includes(fold(filters.city))) return false;
  if (filters.q) {
    const haystack = fold([event.name, event.venue, event.city, event.genre, ...event.attractions].filter(Boolean).join(" "));
    return fold(filters.q).split(/\s+/).every((word) => haystack.includes(word));
  }
  return true;
}
