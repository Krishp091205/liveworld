"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatLocalTime } from "@/lib/format";
import { isDark, nightPath } from "@/lib/sun";
import { wallClock } from "@/lib/time";

export interface CityPoint {
  city: string;
  countryCode: string | null;
  lat: number;
  lon: number;
  timezone: string | null;
  /** Start and end of each show, in epoch minutes. */
  shows: Array<[start: number, end: number]>;
}

const STEP_MINUTES = 30;
const STEPS = 48;
/** The map is cropped to where people live: 84° N to 58° S. */
const TOP = 6;
const HEIGHT = 142;

const place = (lat: number, lon: number) => ({
  left: `${((lon + 180) / 360) * 100}%`,
  top: `${((90 - lat - TOP) / HEIGHT) * 100}%`,
});

export function NightMap({ cities, now }: { cities: CityPoint[]; now: number }) {
  const [step, setStep] = useState(0);
  const instant = now + step * STEP_MINUTES * 60_000;

  const { lit, total } = useMemo(() => {
    const minute = instant / 60_000;
    const on = cities
      .map((city) => ({ ...city, on: city.shows.filter(([start, end]) => start <= minute + STEP_MINUTES && end > minute).length }))
      .filter((city) => city.on > 0)
      .sort((a, b) => b.on - a.on);
    return { lit: on, total: on.reduce((sum, city) => sum + city.on, 0) };
  }, [cities, instant]);

  const busiest = useMemo(() => {
    let best = { step: 0, on: 0 };
    for (let candidate = 0; candidate <= STEPS; candidate += 1) {
      const minute = now / 60_000 + candidate * STEP_MINUTES;
      const on = cities.reduce(
        (sum, city) => sum + city.shows.filter(([start, end]) => start <= minute + STEP_MINUTES && end > minute).length, 0);
      if (on > best.on) best = { step: candidate, on };
    }
    return best.step;
  }, [cities, now]);

  // Name the busiest cities, skipping any label that would sit on top of another.
  const named = useMemo(() => {
    const chosen: typeof lit = [];
    for (const city of lit) {
      if (chosen.every((other) => Math.abs(other.lat - city.lat) > 11 || Math.abs(other.lon - city.lon) > 48)) chosen.push(city);
      if (chosen.length === 6) break;
    }
    return new Set(chosen.map((city) => city.city));
  }, [lit]);

  const ahead = step === 0 ? "Right now" : `In ${Math.floor(step / 2) || ""}${step % 2 ? "½" : ""} ${step <= 2 ? "hour" : "hours"}`;
  const summary = total
    ? `${total} ${total === 1 ? "show" : "shows"} on in ${lit.length} ${lit.length === 1 ? "city" : "cities"}`
    : "No listed shows on at this hour";
  const lead = lit[0];
  const leadTime = lead ? formatLocalTime(wallClock(new Date(instant), lead.timezone).time) : null;

  return (
    <section aria-label="Shows across the world over the next 24 hours" className="on-night overflow-hidden rounded-lg bg-night text-paper">
      <div className="relative w-full overflow-hidden bg-[#a9c4d4]" style={{ aspectRatio: `360 / ${HEIGHT}` }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static decorative vector */}
        <img src="/land.svg" alt="" className="absolute inset-0 h-full w-full" />
        <svg viewBox={`0 ${TOP} 360 ${HEIGHT}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path d={nightPath(instant)} fill="var(--color-night)" fillOpacity="0.86" />
        </svg>
        {lit.map((city) => {
          const size = Math.min(8 + Math.sqrt(city.on) * 3, 22);
          const dark = isDark(city.lat, city.lon, instant);
          const west = city.lon > 110;
          return (
            <Link
              key={`${city.city}|${city.countryCode}`}
              href={`/?city=${encodeURIComponent(city.city)}${city.countryCode ? `&country=${city.countryCode}` : ""}&date=week#shows`}
              style={place(city.lat, city.lon)}
              className="absolute grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center"
              aria-label={`${city.city}, ${city.on} ${city.on === 1 ? "show" : "shows"} on`}
            >
              <span className="shrink-0 rounded-full border-[1.5px] border-ink bg-lamp" style={{ width: size, height: size }} />
              {named.has(city.city) ? (
                <span
                  className={`pointer-events-none absolute hidden whitespace-nowrap text-[0.8125rem] font-bold sm:block ${west ? "right-7" : "left-7"} ${dark ? "text-paper" : "text-ink"}`}
                >
                  {city.city}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>

      <div className="grid gap-x-8 gap-y-1 px-4 pb-3 pt-4 sm:px-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:items-center">
        <p aria-live="polite" className="min-h-[3.25rem]">
          <span className="block text-lg font-bold">{ahead}: {summary}</span>
          <span className="block text-[0.9375rem] text-haze">
            {lead ? `Busiest is ${lead.city}, where it is ${leadTime}` : "Move the slider to find the next one"}
          </span>
        </p>
        <div>
        <label className="block">
          <span className="sr-only">Hours from now</span>
          <input
            className="hours"
            type="range"
            min={0}
            max={STEPS}
            value={step}
            onChange={(event) => setStep(Number(event.target.value))}
            aria-valuetext={`${ahead}. ${summary}`}
          />
          <span className="flex justify-between text-sm text-haze" aria-hidden="true">
            <span>Now</span><span>+12 h</span><span>+24 h</span>
          </span>
        </label>
          <button
            type="button"
            onClick={() => setStep(step === busiest ? 0 : busiest)}
            className="mt-1 min-h-11 font-semibold text-lamp underline underline-offset-4"
          >
            {step === busiest && busiest !== 0 ? "Back to now" : "Go to the busiest hour"}
          </button>
        </div>
      </div>
    </section>
  );
}
