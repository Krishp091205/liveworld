# LIVEWORLD

What's on tonight, city by city. A live guide to gigs, club nights and theatre around the world, shown in each venue's own time.

It runs on real listings from public event feeds and **needs no API key**.

```bash
npm install
npm run dev      # http://localhost:3000
```

## What it does

- **Night map.** Drag through the next 24 hours, watch night cross the planet, and see which cities light up with shows.
- **Guide.** Shows grouped by city, soonest first. Filter by date, type, country, or search an artist, venue or city.
- **Street map.** Every show as a clustered pin.
- **Event pages.** Local time, place, price, ticket link, calendar file and share button.

## Where the data comes from

| Source | Covers | Key | Licence |
| --- | --- | --- | --- |
| [Ticket Fairy](https://www.ticketfairy.com/developers) | Club nights and festivals worldwide | None | Public API |
| [Ville de Paris](https://opendata.paris.fr/explore/dataset/que-faire-a-paris-/) | Paris | None | ODbL |
| [City of Helsinki](https://dev.hel.fi/apis/linkedevents/) | Helsinki region | None | CC BY 4.0 |
| [Ticketmaster](https://developer.ticketmaster.com) | Worldwide | Free, optional | API terms |

Without a Ticketmaster key, coverage is deepest in Paris, Helsinki and the Tulum area, with single shows elsewhere. Adding the key is the biggest upgrade available.

### How it stays fresh

- Open feeds are downloaded again once they are an hour old, when someone visits. Ticketmaster answers are kept for seven minutes.
- On Vercel, a daily job calls `/api/status`, so the data also refreshes on days with no visitors.
- If a feed fails, its last good copy stays up. With no copy, the page says a source is missing.
- `/api/status` shows the health, size and age of each open feed.

### Rules for listings

- Nothing is invented. A missing price or image stays missing.
- Exhibitions, courses, tours and bookings longer than two days are left out.
- "Tonight" means tonight at the venue: from 4 PM, and past midnight until 5 AM.
- Paris publishes summer UTC offsets all year, so times are worked out again from the clock time.
- Helsinki's feed includes support groups and health sessions. Those are filtered out.
- Helsinki photos appear only when licensed CC BY.

## Settings

All optional. See `.env.example`.

| Variable | Purpose |
| --- | --- |
| `TICKETMASTER_API_KEY` | Adds Ticketmaster. Server only. |
| `NEXT_PUBLIC_SITE_URL` | Address used in share links and the sitemap. |
| `NEXT_PUBLIC_AFFILIATE_LINKS` | `true` shows the affiliate disclosure. |

## Deploy

Import the repository in Vercel and deploy. No settings are required. `vercel.json` holds the daily job.

## Code map

```
src/lib/sources/   one file per feed: download it and turn it into one shape
src/lib/events.ts  merges the feeds, caches them, runs searches
src/lib/time.ts    time zones, "tonight" and "this weekend"
src/lib/sun.ts     where it is night
src/components/    interface
src/app/           pages, API routes, sitemap, share image
tests/             unit tests, using trimmed copies of real responses
```

To add a feed, write `src/lib/sources/<name>.ts` returning `Listing[]`, then register it in `events.ts` and `sources/info.ts`.

```bash
npm run check    # types, lint, tests and a production build
```

Built with Next.js, React, TypeScript, Tailwind CSS and MapLibre GL.
