import { endOf, matchesDate, wallClock } from "./time";
import type { DateFilter, Listing, LiveEvent, Slot } from "./types";

/** Open feeds are kept this far ahead; further out they are patchy. */
export const WINDOW_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

/** Anything longer is an exhibition or an open-ended booking, not a show on a night. */
const LONGEST_SHOW = 2 * DAY;

export function usefulSlots(slots: Slot[], now: Date): Slot[] {
  const horizon = now.getTime() + WINDOW_DAYS * DAY;
  return slots
    .filter(({ start, end }) => {
      const from = Date.parse(start);
      if (!Number.isFinite(from) || from > horizon) return false;
      const to = endOf(start, end);
      return to > now.getTime() - DAY && to >= from && to - from <= LONGEST_SHOW;
    })
    .sort((a, b) => a.start.localeCompare(b.start));
}

export function withSlot(listing: Listing, slot: Slot): LiveEvent {
  const wall = wallClock(new Date(slot.start), listing.event.timezone);
  return { ...listing.event, localDate: wall.date, localTime: wall.time, dateTime: slot.start, endDate: slot.end };
}

/** The first performance that fits the date tab, or null. */
export function pickSlot(listing: Listing, date: DateFilter, now: Date): LiveEvent | null {
  for (const slot of listing.slots) {
    const event = withSlot(listing, slot);
    if (matchesDate(event, date, now)) return event;
  }
  return null;
}
