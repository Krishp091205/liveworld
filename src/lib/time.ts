import type { DateFilter, LiveEvent } from "./types";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Shows without a published end are treated as running for three hours. */
export const ASSUMED_LENGTH = 3 * HOUR;

/** A night out runs past midnight, so the day only rolls over at 5 AM. */
const NIGHT_ROLLOVER = 5 * HOUR;
const EVENING_STARTS = 16;

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

/** The calendar date and clock time in a zone. Unknown zones fall back to UTC. */
export function wallClock(instant: Date, timeZone: string | null): { date: string; time: string } {
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = formatterFor(timeZone || "UTC");
  } catch {
    formatter = formatterFor("UTC");
  }
  const parts: Record<string, string> = {};
  for (const part of formatter.formatToParts(instant)) parts[part.type] = part.value;
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}:${parts.second}`,
  };
}

/** Turn a clock time in a zone into a UTC instant, allowing for daylight saving. */
export function zonedToUtc(date: string, time: string, timeZone: string): Date {
  const asUtc = Date.parse(`${date}T${time}Z`);
  const offsetAt = (instant: number) => {
    const wall = wallClock(new Date(instant), timeZone);
    return Date.parse(`${wall.date}T${wall.time}Z`) - instant;
  };
  const guess = asUtc - offsetAt(asUtc);
  return new Date(asUtc - offsetAt(guess));
}

/** UTC timestamp without milliseconds. Ticketmaster rejects any other shape. */
export function isoSeconds(date: Date): string {
  return `${date.toISOString().slice(0, 19)}Z`;
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T12:00:00Z`) + days * DAY).toISOString().slice(0, 10);
}

export function endOf(start: string, end: string | null): number {
  const parsed = end ? Date.parse(end) : Number.NaN;
  return Number.isFinite(parsed) ? parsed : Date.parse(start) + ASSUMED_LENGTH;
}

/** Friday to Sunday. On a Saturday or Sunday this is the weekend already under way. */
export function weekendOf(today: string): { from: string; to: string } {
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
  const toFriday = weekday === 0 ? -2 : 5 - weekday;
  const from = addDays(today, toFriday);
  return { from, to: addDays(from, 2) };
}

type Timed = Pick<LiveEvent, "localDate" | "localTime" | "dateTime" | "endDate" | "timezone">;

/** Does this performance belong in a date tab, judged by the clock at the venue? */
export function matchesDate(event: Timed, filter: DateFilter, now: Date): boolean {
  const { localDate, localTime, dateTime, endDate, timezone } = event;
  if (!localDate) return filter === "any";

  const today = wallClock(now, timezone).date;
  const over = dateTime ? endOf(dateTime, endDate) <= now.getTime() : localDate < today;
  if (over) return false;

  if (filter === "any") return true;
  if (filter === "week") return localDate <= addDays(today, 7);
  if (filter === "weekend") {
    const { from, to } = weekendOf(today);
    return localDate >= from && localDate <= to;
  }

  // Tonight.
  if (!dateTime || !localTime) return localDate === today;
  const night = (instant: number) => wallClock(new Date(instant - NIGHT_ROLLOVER), timezone).date;
  const hour = Number(localTime.slice(0, 2));
  // In the small hours both the night still going and the coming evening count.
  const sameNight = localDate === today || night(Date.parse(dateTime)) === night(now.getTime());
  return sameNight && (hour >= EVENING_STARTS || hour < 5);
}
