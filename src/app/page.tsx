import Link from "next/link";
import { EventCard } from "@/components/event-card";
import { FilterBar } from "@/components/filter-bar";
import { EmptyState, ErrorState } from "@/components/states";
import { WorldMap } from "@/components/world-map";
import { groupEvents } from "@/lib/format";
import { keepTonight, parseFilters, toSearchOptions } from "@/lib/queries";
import { searchEvents } from "@/lib/ticketmaster";
import type { Filters } from "@/lib/types";

export const dynamic = "force-dynamic";

function queryFor(filters: Filters, view: Filters["view"]): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category);
  params.set("date", filters.date);
  if (filters.city) params.set("city", filters.city);
  if (filters.country) params.set("country", filters.country);
  if (view === "map") params.set("view", "map");
  const query = params.toString();
  return query ? `?${query}` : "/";
}

function dateLabel(date: Filters["date"]): string {
  return {
    tonight: "Happening tonight around the world",
    weekend: "Happening this weekend",
    week: "Happening in the next 7 days",
    any: "All upcoming events",
  }[date];
}

export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = parseFilters(await searchParams);
  const now = new Date();
  const result = await searchEvents(toSearchOptions(filters, now));
  const events = result.ok ? (filters.date === "tonight" ? keepTonight(result.events, now) : result.events) : [];
  const groups = groupEvents(events, now);
  const localNow = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(now);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-4 pt-10 sm:px-6 lg:px-8">
      <section className="max-w-3xl">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.24em] text-aqua-400">
          <span className="h-1.5 w-1.5 rounded-full bg-aqua-400" aria-hidden="true" />
          Live from the source
        </p>
        <h1 className="mt-4 font-display text-4xl leading-[1.05] tracking-tight sm:text-6xl">
          {dateLabel(filters.date)}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-fog-400">
          Real event listings from the official Ticketmaster Discovery API, grouped by city and shown in each
          venue&apos;s local time. It is {localNow} UTC now — see what is on where you are.
        </p>
      </section>

      <div className="mt-8">
        <FilterBar filters={filters} />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg border border-line bg-night-900 p-1" role="group" aria-label="View mode">
          <Link
            href={queryFor(filters, "list")}
            aria-current={filters.view === "list" ? "page" : undefined}
            className={`rounded-md px-4 py-2 text-sm ${filters.view === "list" ? "bg-night-700 text-fog-100" : "text-fog-400 hover:text-fog-100"}`}
          >
            List
          </Link>
          <Link
            href={queryFor(filters, "map")}
            aria-current={filters.view === "map" ? "page" : undefined}
            className={`rounded-md px-4 py-2 text-sm ${filters.view === "map" ? "bg-night-700 text-fog-100" : "text-fog-400 hover:text-fog-100"}`}
          >
            Map
          </Link>
        </div>
        {result.ok ? (
          <p className="text-sm text-fog-500" aria-live="polite">
            {events.length} {events.length === 1 ? "event" : "events"} across {groups.length}{" "}
            {groups.length === 1 ? "city" : "cities"}
          </p>
        ) : null}
      </div>

      <div className="mt-6">
        {!result.ok ? <ErrorState title={result.error.title} detail={result.error.detail} /> : null}
        {result.ok && events.length === 0 ? (
          <EmptyState message="No events matched these filters in Ticketmaster's live catalogue. Try widening the date, clearing the city, or searching for something else." />
        ) : null}
        {result.ok && events.length > 0 && filters.view === "map" ? (
          <WorldMap events={events} />
        ) : null}
        {result.ok && events.length > 0 && filters.view === "list" ? (
          <div className="space-y-10">
            {groups.map((group) => (
              <section key={group.key} aria-labelledby={`city-${group.key.replace(/[^a-zA-Z0-9]/g, "-")}`}>
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
                  <h2 id={`city-${group.key.replace(/[^a-zA-Z0-9]/g, "-")}`} className="text-xl font-semibold">
                    {group.city}
                    {group.region ? <span className="ml-2 text-sm font-normal text-fog-500">{group.region}</span> : null}
                  </h2>
                  <p className="text-xs text-fog-500">
                    Local time zone: {group.timezone} · times shown as published
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {group.events.map((event) => (
                    <EventCard key={event.id} event={event} now={now} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : null}
      </div>

      <p className="mt-10 text-xs text-fog-500">
        Times are displayed exactly as provided by Ticketmaster for each venue. For the most current status,
        always check the ticketing page before travelling.
      </p>
    </div>
  );
}
