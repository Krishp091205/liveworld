import type { SourceId } from "../types";

/** Who each listing comes from and how to credit it. Shown on event pages and in the footer. */
export const SOURCES: Record<SourceId, { name: string; home: string; covers: string; action: string }> = {
  allevents: { name: "Data from AllEvents", home: "https://allevents.in", covers: "Concerts, comedy and theatre in large cities. Updated daily", action: "Get tickets" },
  ticketfairy: { name: "Ticket Fairy", home: "https://www.ticketfairy.com", covers: "Club nights and festivals", action: "Get tickets" },
  bic: { name: "Bangalore International Centre", home: "https://bangaloreinternationalcentre.org", covers: "Music, film and talks in Bengaluru", action: "See event page" },
  mog: { name: "Museum of Goa", home: "https://museumofgoa.com", covers: "Film, talks and workshops in Goa", action: "See event page" },
};
