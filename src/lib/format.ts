import type { EventGroup, EventPriceRange, EventStatus, LiveEvent } from "./types";

export function todayInTimezone(timeZone: string | null, now = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timeZone || "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);
    const year = parts.find((part) => part.type === "year")?.value;
    const month = parts.find((part) => part.type === "month")?.value;
    const day = parts.find((part) => part.type === "day")?.value;
    return year && month && day ? `${year}-${month}-${day}` : now.toISOString().slice(0, 10);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

export function formatLocalDate(localDate: string | null): string {
  if (!localDate || !/^\d{4}-\d{2}-\d{2}$/.test(localDate)) return "Date to be announced";
  try {
    return new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }).format(new Date(`${localDate}T12:00:00Z`));
  } catch {
    return localDate;
  }
}

export function formatLocalTime(localTime: string | null): string {
  if (!localTime) return "Time to be announced";
  const [hours, minutes] = localTime.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return "Time to be announced";
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour = hours % 12 || 12;
  return `${hour}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

export function formatPrice(range: EventPriceRange | null): string | null {
  if (!range) return null;
  try {
    const formatter = new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: range.currency,
      maximumFractionDigits: 0,
    });
    return range.min === range.max
      ? formatter.format(range.min)
      : `${formatter.format(range.min)} – ${formatter.format(range.max)}`;
  } catch {
    return null;
  }
}

export function getEventStatus(event: LiveEvent, now = new Date()): EventStatus {
  const start = event.dateTime ? Date.parse(event.dateTime) : Number.NaN;
  const end = event.endDate ? Date.parse(event.endDate) : Number.NaN;
  const current = now.getTime();

  if (Number.isFinite(start) && start <= current) {
    const stillRunning = Number.isFinite(end) ? end >= current : current - start <= 4 * 60 * 60 * 1000;
    if (stillRunning) return "live";
  }

  if (event.localDate && event.localDate === todayInTimezone(event.timezone, now)) return "tonight";
  return "upcoming";
}

export function hasCoordinates(event: LiveEvent): boolean {
  return event.coordinates !== null;
}

export function groupEvents(events: LiveEvent[], now = new Date()): EventGroup[] {
  const groups = new Map<string, EventGroup>();

  for (const event of events) {
    const city = event.city || "Location to be announced";
    const region = [event.state, event.countryCode].filter(Boolean).join(", ");
    const timezone = event.timezone || "Time zone to be announced";
    const key = `${city}|${region}|${timezone}`;

    let group = groups.get(key);
    if (!group) {
      group = { key, city, region, timezone, events: [] };
      groups.set(key, group);
    }
    group.events.push(event);
  }

  const statusRank: Record<EventStatus, number> = { live: 0, tonight: 1, upcoming: 2 };

  return Array.from(groups.values())
    .map((group) => ({
      ...group,
      events: group.events.sort((a, b) => {
        const statusDiff = statusRank[getEventStatus(a, now)] - statusRank[getEventStatus(b, now)];
        if (statusDiff !== 0) return statusDiff;
        const dateDiff = (a.localDate ?? "9999").localeCompare(b.localDate ?? "9999");
        if (dateDiff !== 0) return dateDiff;
        return (a.localTime ?? "99:99").localeCompare(b.localTime ?? "99:99");
      }),
    }))
    .sort((a, b) => b.events.length - a.events.length || a.city.localeCompare(b.city));
}
