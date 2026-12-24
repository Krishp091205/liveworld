"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { INDIA_PATH } from "@/data/india-path";
import { formatLocalDate } from "@/lib/format";
import { findCity, MAP_HEIGHT, MAP_WIDTH, onMap } from "@/lib/india";

export interface CityDay {
  city: string;
  /** Number of shows on each day, in the order of `days`. */
  shows: number[];
}

/** Drag through the coming days and see which cities have something on. */
export function IndiaMap({ days, cities }: { days: string[]; cities: CityDay[] }) {
  const totals = useMemo(() => days.map((_, day) => cities.reduce((sum, city) => sum + city.shows[day], 0)), [days, cities]);
  const [day, setDay] = useState(() => Math.max(totals.findIndex((total) => total > 0), 0));

  const lit = cities
    .filter((city) => city.shows[day] > 0)
    .sort((a, b) => b.shows[day] - a.shows[day] || a.city.localeCompare(b.city));
  const label = day === 0 ? "Today" : day === 1 ? "Tomorrow" : formatLocalDate(days[day]);
  const summary = totals[day] ? `${totals[day]} ${totals[day] === 1 ? "show" : "shows"}` : "nothing listed";
  const later = totals.findIndex((total, index) => index > day && total > 0);
  const most = Math.max(...totals, 1);

  return (
    <section
      aria-label="Shows across India, day by day"
      className="on-night grid overflow-hidden rounded-lg bg-night text-paper md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]"
    >
      <div className="relative mx-auto w-full max-w-[26rem] p-4 md:order-2 md:max-w-none md:py-6">
        <div className="relative mx-auto w-full max-w-[30rem]" style={{ aspectRatio: `${MAP_WIDTH} / ${MAP_HEIGHT}` }}>
          <svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
            <path d={INDIA_PATH} fill="var(--color-night-2)" stroke="#6d87b3" strokeWidth="0.08" strokeLinejoin="round" />
          </svg>
          {cities.map((entry) => {
            const known = findCity(entry.city);
            if (!known) return null;
            const { x, y } = onMap(known);
            const on = entry.shows[day];
            const size = on ? Math.min(12 + Math.sqrt(on) * 4, 30) : 6;
            return (
              <span
                key={entry.city}
                className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                style={{ left: `${(x / MAP_WIDTH) * 100}%`, top: `${(y / MAP_HEIGHT) * 100}%` }}
              >
                <span
                  className={`shrink-0 rounded-full transition-[width,height,background-color] duration-200 ${on ? "bg-lamp" : "bg-haze/50"}`}
                  style={{ width: size, height: size }}
                />
                {on ? <span className="absolute left-full ml-1.5 whitespace-nowrap text-[0.9375rem] font-bold">{entry.city}</span> : null}
              </span>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col justify-between gap-5 px-4 pb-4 sm:px-6 md:order-1 md:py-7">
        <div aria-live="polite" className="min-h-[9.5rem]">
          <p className="poster text-[clamp(2rem,5vw,3.25rem)]">{label}</p>
          <p className="mt-1 text-lg text-haze">{totals[day] ? `${summary} in ${lit.length} ${lit.length === 1 ? "city" : "cities"}` : "Nothing listed for this day yet"}</p>
          <ul className="mt-2 flex flex-wrap gap-x-5">
            {lit.slice(0, 8).map((entry) => (
              <li key={entry.city}>
                <Link
                  href={`/?city=${encodeURIComponent(entry.city)}#shows`}
                  className="inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-4"
                >
                  {entry.city} <span className="font-normal text-haze">{entry.shows[day]}</span>
                </Link>
              </li>
            ))}
          </ul>
          {!totals[day] && later > 0 ? (
            <button type="button" onClick={() => setDay(later)} className="min-h-11 font-semibold text-lamp underline underline-offset-4">
              Go to the next show
            </button>
          ) : null}
        </div>

        <label className="block">
          <span className="flex h-12 items-end gap-[3px] px-3" aria-hidden="true">
            {totals.map((total, index) => (
              <span
                key={days[index]}
                className={`flex-1 rounded-t-[2px] ${index === day ? "bg-lamp" : "bg-[#6d87b3]"}`}
                style={{ height: total ? `${20 + (total / most) * 80}%` : 2 }}
              />
            ))}
          </span>
          <span className="sr-only">Day</span>
          <input
            className="hours"
            type="range"
            min={0}
            max={days.length - 1}
            value={day}
            onChange={(event) => setDay(Number(event.target.value))}
            aria-valuetext={`${label}, ${summary}`}
          />
          <span className="flex justify-between text-sm text-haze" aria-hidden="true">
            <span>Today</span><span>{formatLocalDate(days.at(-1) ?? null)}</span>
          </span>
        </label>
      </div>
    </section>
  );
}
