import { describe, expect, it } from "vitest";
import { toCalendar } from "@/lib/calendar";
import { formatLocalTime, formatPrice } from "@/lib/format";
import { hrefFor, matchesFilters, parseFilters } from "@/lib/queries";
import { cityName, tidy } from "@/lib/text";
import type { LiveEvent } from "@/lib/types";

const event = {
  id: "tf-a", source: "ticketfairy", name: "Björk, live; one night", venue: "Sala", city: "Bengaluru", state: "Karnataka",
  category: "music", genre: "Concert", attractions: [], url: "https://example.com/a",
  dateTime: "2026-12-24T22:00:00.000Z", endDate: null,
} as unknown as LiveEvent;

describe("filters", () => {
  it("falls back to safe defaults", () => {
    expect(parseFilters({ date: "never", category: "x", show: "-5" })).toMatchObject({ date: "any", category: "", show: 40 });
  });
  it("round-trips through the address", () => {
    const filters = parseFilters({ city: "Delhi", date: "week", view: "map" });
    const back = parseFilters(Object.fromEntries(new URL(hrefFor(filters), "http://x").searchParams));
    expect(back).toEqual(filters);
  });
  it("finds names without their accents", () => {
    expect(matchesFilters(event, parseFilters({ q: "bjork karnataka", city: "bengaluru" }))).toBe(true);
    expect(matchesFilters(event, parseFilters({ q: "bjork", city: "Mumbai" }))).toBe(false);
  });
});

describe("text", () => {
  it("formats times and prices", () => {
    expect(formatLocalTime("00:05:00")).toBe("12:05 AM");
    expect(formatLocalTime(null)).toBe("Time TBA");
    expect(formatPrice({ source: "ticketfairy", priceNote: null, priceRange: { currency: "INR", min: 499, max: 499 } })).toBe("From ₹499");
  });
  it("cleans feed text", () => {
    expect(cityName("PUNE")).toBe("Pune");
    expect(cityName("bangalore")).toBe("Bengaluru");
    expect(cityName("New Delhi")).toBe("Delhi");
    expect(tidy("<b>Rock</b>  &#038; roll")).toBe("Rock & roll");
  });
});

it("writes a valid calendar entry", () => {
  const text = toCalendar(event, new Date("2026-12-24T08:00:00Z")) ?? "";
  expect(text).toContain("DTSTART:20261224T220000Z");
  expect(text).toContain("DTEND:20261225T010000Z");
  expect(text).toContain("SUMMARY:Björk\\, live\\; one night");
  expect(text.split("\r\n").every((line) => new TextEncoder().encode(line).length <= 75)).toBe(true);
});
