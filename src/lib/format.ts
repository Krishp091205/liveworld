import { endOf, matchesDate, wallClock } from "./time";
import type { EventGroup, EventStatus, LiveEvent } from "./types";

export function formatLocalDate(localDate: string | null, style: "short" | "long" = "short"): string {
  if (!localDate || !/^\d{4}-\d{2}-\d{2}$/.test(localDate)) return "Date to be announced";
  return new Intl.DateTimeFormat("en-GB", {
    weekday: style,
    day: "numeric",
    month: style,
    timeZone: "UTC",
  }).format(new Date(`${localDate}T12:00:00Z`));
}

export function formatLocalTime(localTime: string | null): string {
  const match = /^(\d{2}):(\d{2})/.exec(localTime ?? "");
  if (!match) return "Time TBA";
  const hours = Number(match[1]);
  return `${hours % 12 || 12}:${match[2]} ${hours >= 12 ? "PM" : "AM"}`;
}

export function formatPrice(event: Pick<LiveEvent, "priceRange" | "priceNote" | "source">): string | null {
  const range = event.priceRange;
  if (!range) return event.priceNote;
  if (range.min === 0 && range.max === 0) return "Free";
  try {
    // A fixed locale keeps the server and the browser in agreement.
    const money = new Intl.NumberFormat("en", { style: "currency", currency: range.currency, maximumFractionDigits: 0 });
    if (range.min !== range.max) return `${money.format(range.min)} – ${money.format(range.max)}`;
    return event.source === "ticketfairy" ? `From ${money.format(range.min)}` : money.format(range.min);
  } catch {
    return null;
  }
}

export function countryName(code: string | null): string | null {
  if (!code) return null;
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function getEventStatus(event: LiveEvent, now = new Date()): EventStatus {
  if (event.dateTime && Date.parse(event.dateTime) <= now.getTime() && endOf(event.dateTime, event.endDate) > now.getTime()) {
    return "live";
  }
  return matchesDate(event, "tonight", now) ? "tonight" : "upcoming";
}

/** One group per city, the city whose show starts soonest first. Input must be in start order. */
export function groupEvents(events: LiveEvent[]): EventGroup[] {
  const groups = new Map<string, EventGroup>();
  for (const event of events) {
    const city = event.city ?? "Place to be announced";
    const key = `${city}|${event.countryCode ?? ""}`;
    const group = groups.get(key);
    if (group) {
      group.events.push(event);
    } else {
      groups.set(key, {
        key,
        city,
        region: countryName(event.countryCode) ?? "",
        timezone: event.timezone,
        events: [event],
      });
    }
  }
  return [...groups.values()];
}

export function timeIn(timezone: string | null, now: Date): string | null {
  return timezone ? formatLocalTime(wallClock(now, timezone).time) : null;
}
