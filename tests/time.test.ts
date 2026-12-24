import { describe, expect, it } from "vitest";
import { isDark, subsolarPoint } from "@/lib/sun";
import { isoSeconds, matchesDate, wallClock, weekendOf, zonedToUtc } from "@/lib/time";

function show(timezone: string, start: string, end: string | null = null) {
  const wall = wallClock(new Date(start), timezone);
  return { timezone, dateTime: start, endDate: end, localDate: wall.date, localTime: wall.time };
}

describe("zones", () => {
  it("handles winter and summer offsets", () => {
    expect(isoSeconds(zonedToUtc("2026-12-26", "20:30:00", "Europe/Paris"))).toBe("2026-12-26T19:30:00Z");
    expect(isoSeconds(zonedToUtc("2027-07-14", "20:30:00", "Europe/Paris"))).toBe("2027-07-14T18:30:00Z");
    expect(isoSeconds(zonedToUtc("2026-12-25", "19:00:00", "Asia/Kolkata"))).toBe("2026-12-25T13:30:00Z");
  });
  it("falls back to UTC for an unknown zone", () => {
    expect(wallClock(new Date("2026-12-24T10:00:00Z"), "Not/AZone").time).toBe("10:00:00");
  });
  it("writes timestamps without milliseconds", () => {
    expect(isoSeconds(new Date("2026-12-24T08:00:00.123Z"))).toBe("2026-12-24T08:00:00Z");
  });
});

describe("weekend", () => {
  it.each([
    ["2026-12-24", "2026-12-25"], // Thursday
    ["2026-12-25", "2026-12-25"], // Friday
    ["2026-12-26", "2026-12-25"], // Saturday stays in this weekend
    ["2026-12-27", "2026-12-25"], // Sunday stays in this weekend
    ["2026-12-28", "2027-01-01"], // Monday
  ])("on %s starts %s", (today, from) => expect(weekendOf(today).from).toBe(from));
});

describe("tonight, at the venue", () => {
  const evening = new Date("2026-12-24T14:00:00Z"); // 7:30 PM in Mumbai
  it("uses the venue's date", () => {
    expect(matchesDate(show("Asia/Kolkata", "2026-12-24T15:30:00Z"), "tonight", evening)).toBe(true);
    expect(matchesDate(show("Asia/Kolkata", "2026-12-25T15:30:00Z"), "tonight", evening)).toBe(false);
  });
  it("leaves out the morning and anything finished", () => {
    expect(matchesDate(show("America/New_York", "2026-12-24T15:00:00Z"), "tonight", evening)).toBe(false);
    expect(matchesDate(show("Asia/Kolkata", "2026-12-24T11:00:00Z", "2026-12-24T13:00:00Z"), "tonight", evening)).toBe(false);
  });
  it("already shows the coming evening just after midnight", () => {
    const small = new Date("2026-12-23T20:30:00Z"); // 2 AM on the 24th in Mumbai
    expect(matchesDate(show("Asia/Kolkata", "2026-12-24T15:30:00Z"), "tonight", small)).toBe(true);
  });
  it("keeps a club night going after midnight", () => {
    const small = new Date("2026-12-24T20:30:00Z"); // 2 AM on the 25th in Mumbai
    expect(matchesDate(show("Asia/Kolkata", "2026-12-24T16:30:00Z", "2026-12-24T23:00:00Z"), "tonight", small)).toBe(true);
  });
});

describe("sun", () => {
  it("stands over the tropic of Capricorn at the December solstice", () => {
    const sun = subsolarPoint(Date.UTC(2026, 11, 21, 12));
    expect(sun.lat).toBeCloseTo(-23.4, 0);
    expect(Math.abs(sun.lon)).toBeLessThan(2);
  });
  it("puts Mumbai in the dark at 10 PM and in daylight at noon", () => {
    expect(isDark(19, 72.8, Date.parse("2026-12-24T16:30:00Z"))).toBe(true);
    expect(isDark(19, 72.8, Date.parse("2026-12-24T06:30:00Z"))).toBe(false);
  });
});
