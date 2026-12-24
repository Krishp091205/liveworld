import { describe, expect, it } from "vitest";
import { pickSlot } from "@/lib/listings";
import { parseFilters } from "@/lib/queries";
import { normalizeHelsinki, type HelsinkiEvent } from "@/lib/sources/helsinki";
import { normalizeParis, parseOccurrences, type ParisEvent } from "@/lib/sources/paris";
import { normalizeTicketFairy, type TfEvent } from "@/lib/sources/ticketfairy";
import { normalizeTicketmaster, ticketmasterParams } from "@/lib/sources/ticketmaster";
import helsinki from "./fixtures/helsinki.json";
import paris from "./fixtures/paris.json";
import ticketfairy from "./fixtures/ticketfairy.json";

// The fixtures are trimmed copies of real responses saved on this day.
const now = new Date("2026-12-24T08:00:00Z");

describe("Ticket Fairy", () => {
  const listings = (ticketfairy as TfEvent[]).map((raw) => normalizeTicketFairy(raw, now));
  it("reads a real club night in Bengaluru", () => {
    const gig = listings.find((item) => item?.event.city === "Bengaluru");
    expect(gig?.event).toMatchObject({ countryCode: "IN", category: "music", priceRange: { currency: "INR", min: 499 } });
    expect(gig && pickSlot(gig, "week", now)).toMatchObject({ localDate: "2026-12-25", localTime: "19:00:00" });
  });
  it("drops bookings that stay open for years", () => expect(listings.at(-1)).toBeNull());
  it("refuses links that are not http", () => {
    expect(normalizeTicketFairy({ ...(ticketfairy as TfEvent[])[0], url: "javascript:alert(1)" }, now)).toBeNull();
  });
});

describe("Paris", () => {
  it("ignores the wrong winter offset in the feed", () => {
    expect(parseOccurrences("2026-12-26T20:30:00+02:00_2026-12-26T22:00:00+02:00")).toEqual([
      { start: "2026-12-26T19:30:00.000Z", end: "2026-12-26T21:00:00.000Z" },
    ]);
    expect(parseOccurrences(null)).toEqual([]);
  });
  it("keeps the concert and drops the workshop", () => {
    const [concert, workshop] = (paris as ParisEvent[]).map((raw) => normalizeParis(raw, now));
    expect(concert?.event).toMatchObject({ category: "music", countryCode: "FR" });
    expect(workshop).toBeNull();
  });
});

describe("Helsinki", () => {
  it("keeps the play and drops the playground morning", () => {
    const [play, playground] = (helsinki as unknown as HelsinkiEvent[]).map((raw) => normalizeHelsinki(raw, now));
    expect(play?.event).toMatchObject({ genre: "Theatre", countryCode: "FI" });
    expect(playground).toBeNull();
  });
});

describe("Ticketmaster", () => {
  it("sends dates in the only format the API accepts", () => {
    const params = ticketmasterParams(parseFilters({}), new Date("2026-12-24T08:00:00.123Z"));
    expect(params.get("startDateTime")).toBe("2026-12-23T20:00:00Z");
    expect(params.get("endDateTime")).toBe("2026-12-25T14:00:00Z");
  });
  it("copes with an event that has almost nothing filled in", () => {
    expect(normalizeTicketmaster({ id: "x", name: "Show", url: "https://www.ticketmaster.com/x" })).toMatchObject({ city: null, priceRange: null });
    expect(normalizeTicketmaster({ id: "x" })).toBeNull();
  });
});
