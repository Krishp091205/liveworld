import type { Metadata } from "next";
import Link from "next/link";
import { EventRow } from "@/components/event-row";
import { FilterBar } from "@/components/filter-bar";
import { IndiaMap, type CityDay } from "@/components/india-map";
import { ErrorState, Notice } from "@/components/states";
import { StreetMap } from "@/components/street-map";
import { searchEvents } from "@/lib/events";
import { groupEvents } from "@/lib/format";
import { INDIA_ZONE } from "@/lib/india";
import { hrefFor, PAGE_SIZE, parseFilters } from "@/lib/queries";
import { addDays, wallClock } from "@/lib/time";
import type { Filters, LiveEvent } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Rows shown per city before "see all". Keeps one busy city from burying the rest. */
const PER_CITY = 5;
const CITIES_SHOWN = 24;

const HEADINGS: Record<Filters["date"], string> = {
  any: "What's on across India",
  tonight: "On tonight across India",
  weekend: "On this weekend across India",
  week: "The next seven days across India",
};

const MAP_DAYS = 21;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const filters = parseFilters(await searchParams);
  if (!filters.city) return { alternates: { canonical: "/" } };
  return { title: `Shows in ${filters.city}`, alternates: { canonical: `/?city=${encodeURIComponent(filters.city)}` } };
}

/** How many shows each city has on each of the coming days. */
function byDay(events: LiveEvent[], days: string[]): CityDay[] {
  const cities = new Map<string, CityDay>();
  for (const event of events) {
    const day = days.indexOf(event.localDate ?? "");
    if (!event.city || day < 0) continue;
    const entry = cities.get(event.city) ?? { city: event.city, shows: days.map(() => 0) };
    entry.shows[day] += 1;
    cities.set(event.city, entry);
  }
  return [...cities.values()];
}

export default async function HomePage({ searchParams }: Props) {
  const filters = parseFilters(await searchParams);
  const now = new Date();
  const [result, wide] = await Promise.all([searchEvents(filters, now), searchEvents(parseFilters({}), now)]);
  const today = wallClock(now, INDIA_ZONE).date;
  const days = Array.from({ length: MAP_DAYS }, (_, index) => addDays(today, index));

  const events = result.ok ? result.events : [];
  const groups = groupEvents(events);
  const single = groups.length === 1;
  const down = result.ok ? result.sources.filter((source) => !source.ok) : [];
  const showMap = filters.view === "map";
  const heading = filters.city ? `What's on in ${filters.city}` : HEADINGS[filters.date];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-4 pt-7 sm:px-6 sm:pt-10">
      <h1 className="poster max-w-[16ch] text-[clamp(2.75rem,9vw,5.5rem)]">{heading}</h1>
      <p className="mt-3 max-w-prose text-pretty text-lg text-ink-2">
        Gigs, comedy, theatre, film and talks, from live listings that update every day.
      </p>

      {wide.ok && !showMap ? (
        <div className="mt-6"><IndiaMap days={days} cities={byDay(wide.events, days)} /></div>
      ) : null}

      <div id="shows" className="mt-8 scroll-mt-4">
        <FilterBar filters={filters} cities={result.ok ? result.cities : []} categories={result.ok ? result.categories : []} />
      </div>

      {result.ok ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="font-semibold">
            {events.length} {events.length === 1 ? "show" : "shows"} in {groups.length} {groups.length === 1 ? "city" : "cities"}
          </p>
          <Link href={hrefFor(filters, { view: showMap ? "list" : "map" })} scroll={false} className="button button-quiet">
            {showMap ? "Show as a list" : "Show on a map"}
          </Link>
        </div>
      ) : null}
      {down.length ? (
        <p className="mt-3 rounded-md bg-paper px-4 py-3 text-[0.9375rem]">
          {down.length === 1 ? "One source is" : `${down.length} sources are`} not answering, so some shows may be missing.
        </p>
      ) : null}

      <div className="mt-5">
        {!result.ok ? <ErrorState title={result.error.title} detail={result.error.detail} retry={hrefFor(filters)} /> : null}

        {result.ok && !events.length ? (
          <Notice
            title="No shows match"
            detail={filters.q || filters.city || filters.category
              ? "Try a wider date, or clear the search."
              : "Nothing is listed for this date yet. Look a little further ahead."}
          >
            <Link href={hrefFor(filters, { date: "any" })} scroll={false} className="button">Show the next 30 days</Link>
            <Link href="/" className="button button-quiet">Clear all filters</Link>
          </Notice>
        ) : null}

        {events.length && showMap ? <StreetMap events={events} listHref={hrefFor(filters, { view: "list" })} /> : null}

        {events.length && !showMap ? (
          <div className="space-y-9">
            {groups.slice(0, single ? 1 : CITIES_SHOWN).map((group, index) => {
              const rows = group.events.slice(0, single ? filters.show : PER_CITY);
              const rest = group.events.length - rows.length;
              return (
                <section key={group.key} aria-labelledby={`city-${index}`} className="lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-8">
                  <div className="mb-3 flex items-baseline justify-between gap-4 lg:sticky lg:top-4 lg:mb-0 lg:block lg:self-start">
                    <h2 id={`city-${index}`} className="poster text-3xl [overflow-wrap:anywhere] lg:text-4xl">{group.city}</h2>
                    <p className="shrink-0 text-right text-[0.9375rem] text-ink-2 lg:mt-2 lg:text-left">
                      {group.region}
                    </p>
                  </div>
                  <div>
                    <ul className="overflow-hidden rounded-lg bg-paper">
                      {rows.map((event) => (
                        <EventRow key={event.id} event={event} now={now} showDate={filters.date !== "tonight"} />
                      ))}
                    </ul>
                    {rest > 0 ? (
                      <Link
                        href={single
                          ? hrefFor(filters, { show: filters.show + PAGE_SIZE })
                          : `${hrefFor(filters, { city: group.city })}#shows`}
                        scroll={!single}
                        className="mt-1 inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
                      >
                        {single ? `Show more (${rest} left)` : `All ${group.events.length} shows in ${group.city}`}
                      </Link>
                    ) : null}
                  </div>
                </section>
              );
            })}
            {!single && groups.length > CITIES_SHOWN ? (
              <p className="text-ink-2">
                {groups.length - CITIES_SHOWN} more cities have shows. Choose a city above to see them.
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
