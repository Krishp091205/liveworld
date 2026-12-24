import type { SourceId } from "../types";

/** Who each listing comes from and how to credit it. Shown on cards and in the footer. */
export const SOURCES: Record<SourceId, { name: string; home: string; licence: string | null; covers: string; action: string }> = {
  ticketmaster: {
    name: "Ticketmaster",
    home: "https://www.ticketmaster.com",
    licence: null,
    covers: "Worldwide",
    action: "Buy tickets",
  },
  ticketfairy: {
    name: "Ticket Fairy",
    home: "https://www.ticketfairy.com",
    licence: null,
    covers: "Club nights and festivals worldwide",
    action: "Get tickets",
  },
  paris: {
    name: "Ville de Paris, Que faire à Paris",
    home: "https://opendata.paris.fr/explore/dataset/que-faire-a-paris-/",
    licence: "ODbL",
    covers: "Paris",
    action: "See event page",
  },
  helsinki: {
    name: "City of Helsinki, Linked Events",
    home: "https://api.hel.fi/linkedevents/v1/",
    licence: "CC BY 4.0",
    covers: "Helsinki region",
    action: "See event page",
  },
};
