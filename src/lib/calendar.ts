import { endOf } from "./time";
import type { LiveEvent } from "./types";

const stamp = (instant: number) => `${new Date(instant).toISOString().slice(0, 19).replace(/[-:]/g, "")}Z`;
const escape = (value: string) => value.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");

/** RFC 5545 wants lines of at most 75 bytes, continued with a leading space. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  const lines: string[] = [];
  let current = "";
  for (const character of line) {
    if (encoder.encode(current + character).length > 74) {
      lines.push(current);
      current = ` ${character}`;
    } else {
      current += character;
    }
  }
  return [...lines, current].join("\r\n");
}

export function toCalendar(event: LiveEvent, now = new Date()): string | null {
  if (!event.dateTime) return null;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//LIVEWORLD//Events//EN",
    "BEGIN:VEVENT",
    `UID:${event.id}@liveworld`,
    `DTSTAMP:${stamp(now.getTime())}`,
    `DTSTART:${stamp(Date.parse(event.dateTime))}`,
    `DTEND:${stamp(endOf(event.dateTime, event.endDate))}`,
    `SUMMARY:${escape(event.name)}`,
    `LOCATION:${escape([event.venue, event.city].filter(Boolean).join(", "))}`,
    `URL:${event.url}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].map(fold).join("\r\n");
}
