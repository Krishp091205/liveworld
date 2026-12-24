import { describe, expect, it } from "vitest";
import { findCity, MAP_HEIGHT, MAP_WIDTH, onMap, CITIES } from "@/lib/india";
import { pickSlot } from "@/lib/listings";
import { normalizeAllEvents, type AeEvent } from "@/lib/sources/allevents";
import { normalizeTicketFairy, type TfEvent } from "@/lib/sources/ticketfairy";
import { normalizeVenue, type VenueEvent } from "@/lib/sources/venues";
import ticketfairy from "./fixtures/ticketfairy.json";
import venues from "./fixtures/venues.json";

// The Ticket Fairy and venue fixtures are trimmed copies of real responses saved on this day.
const now = new Date("2026-12-24T08:00:00Z");

describe("Ticket Fairy", () => {
  const listings = (ticketfairy as TfEvent[]).map((raw) => normalizeTicketFairy(raw, now));
  it("reads a real club night in Bengaluru", () => {
    const gig = listings.find((item) => item?.event.city === "Bengaluru");
    expect(gig?.event).toMatchObject({ category: "music", priceRange: { currency: "INR", min: 499 } });
    expect(gig && pickSlot(gig, "week", now)).toMatchObject({ localDate: "2026-12-25", localTime: "19:00:00" });
  });
  it("files New Delhi under Delhi", () => expect(listings.some((item) => item?.event.city === "Delhi")).toBe(true));
  it("drops anything outside India", () => expect(listings.at(-1)).toBeNull());
  it("refuses links that are not http", () => {
    expect(normalizeTicketFairy({ ...(ticketfairy as TfEvent[])[0], url: "javascript:alert(1)" }, now)).toBeNull();
  });
});

describe("venue calendars", () => {
  const bic = (venues.bic as VenueEvent[]).map((raw) => normalizeVenue("bic", raw, now));
  const mog = (venues.mog as VenueEvent[]).map((raw) => normalizeVenue("mog", raw, now));
  it("reads a concert talk at Bangalore International Centre", () => {
    expect(bic[0]?.event).toMatchObject({ city: "Bengaluru", category: "music" });
    expect(bic[0]?.slots[0].start).toBe("2027-01-05T13:00:00.000Z");
  });
  it("reads Goa times as Indian time although the site says UTC", () => {
    expect(mog[0] && pickSlot(mog[0], "any", now)).toMatchObject({ localTime: "11:30:00", genre: "Film", priceNote: "Free" });
  });
  it("reads a rupee price", () => expect(mog[1]?.event.priceRange).toEqual({ currency: "INR", min: 600, max: 600 }));
});

// Written from the documented response, https://developer.allevents.in/docs. Not a real event.
const sample: AeEvent = {
  event_id: "800",
  eventname: "Sample show",
  event_url: "https://allevents.in/mumbai/sample/800?utm_source=ae_api",
  start_at: "2026-12-26T19:00:00+05:30",
  end_at: "2026-12-26T19:00:00+05:30",
  schedule: { has_multiple_dates: false, next_date: null },
  is_online: false,
  venue: { name: "Hall", city: "Mumbai", state: "MH", country: "India", latitude: 19.1, longitude: 72.8 },
  categories: ["performances", "comedy"],
  price: { currency: "INR", min: 499, max: 999, is_free: false },
};

describe("AllEvents", () => {
  it("maps the documented fields and keeps the tracking link", () => {
    const listing = normalizeAllEvents(sample, now);
    expect(listing?.event).toMatchObject({ id: "ae-800", city: "Mumbai", category: "comedy", url: sample.event_url });
    expect(listing?.slots).toEqual([{ start: "2026-12-26T13:30:00.000Z", end: null }]);
  });
  it("uses the next date of a series", () => {
    const series = { ...sample, start_at: "2026-10-01T19:00:00+05:30", schedule: { has_multiple_dates: true, next_date: "2026-12-30T19:00:00+05:30" } };
    expect(normalizeAllEvents(series, now)?.slots[0].start).toBe("2026-12-30T13:30:00.000Z");
  });
  it("leaves out online events and other countries", () => {
    expect(normalizeAllEvents({ ...sample, is_online: true }, now)).toBeNull();
    expect(normalizeAllEvents({ ...sample, venue: { country: "Pakistan" } }, now)).toBeNull();
  });
});

describe("map of India", () => {
  it("places every city inside the picture", () => {
    for (const city of CITIES) {
      const { x, y } = onMap(city);
      expect(x > 0 && x < MAP_WIDTH && y > 0 && y < MAP_HEIGHT, city.name).toBe(true);
    }
  });
  it("knows old city names", () => expect(findCity("Bombay")?.name).toBe("Mumbai"));
});
