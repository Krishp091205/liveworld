# LIVEWORLD

What's on across India. Gigs, comedy, theatre, film and talks, from real listings that update every day.

It runs without any API key. Adding an AllEvents key fills in the large cities.

```bash
npm install
npm run dev      # http://localhost:3000
```

## What it does

- **India map.** Drag through the next three weeks and see which cities have shows on each day.
- **Guide.** Shows grouped by city, soonest first. Filter by date, type or city, or search an artist, show or venue.
- **Street map.** Every show with a known position.
- **Event pages.** Time, place, price in rupees, ticket link, calendar file and share button.

## Where the data comes from

| Source | Covers | Key | Refreshed |
| --- | --- | --- | --- |
| [AllEvents](https://developer.allevents.in) | Concerts, comedy and theatre in 8 large cities | Yes | Daily |
| [Ticket Fairy](https://www.ticketfairy.com/developers) | Club nights and festivals | None | Hourly |
| [Bangalore International Centre](https://bangaloreinternationalcentre.org) | Music, film and talks | None | Hourly |
| [Museum of Goa](https://museumofgoa.com) | Film, talks and workshops | None | Hourly |

Without the key, expect a short list, mostly in Bengaluru, Goa and Delhi.

### AllEvents credits

The free trial is 100 credits, given once. The site makes one call per city per day, so 8 by default. At one credit a call, as in the AllEvents documentation, a trial lasts about 12 days. After that, choose a paid plan or remove the key. Fewer cities in `ALLEVENTS_CITIES` use fewer credits. Set the key only for Production in Vercel, so previews do not spend it.

Their terms ask for the "Data from AllEvents" link and the untouched event links. Both are built in, so keep them.

### How it stays fresh

- Feeds that are out of date are downloaded again on the next visit.
- On Vercel, a daily job calls `/api/status`, so the data also refreshes on days with no visitors.
- If a feed fails, its last good copy stays up. With no copy, the page says a source is missing.
- `/api/status` shows the health, size and age of each feed.

### Rules for listings

- Nothing is invented. A missing price or image stays missing.
- Exhibitions and anything longer than two days are left out.
- "Tonight" runs from 4 PM, and past midnight until 5 AM.
- City names are unified: Bangalore is Bengaluru, New Delhi is Delhi.

### Add a venue

Many Indian venues run The Events Calendar on WordPress, which has a public feed. If `https://<site>/wp-json/tribe/events/v1/events` answers with JSON, add the venue to `src/lib/sources/venues.ts`, `sources/info.ts`, `events.ts`, the `SourceId` type, and its image host to `next.config.ts`.

## The map border

Both maps use Natural Earth's Indian view of the national border. Street tiles draw borders differently, so they load only at city zoom, with no national border in view.

## Deploy

Import the repository in Vercel and deploy. No settings are required. Add `ALLEVENTS_API_KEY` when you have one. `vercel.json` holds the daily job.

## Code map

```
src/lib/sources/   one file per kind of feed: download it and turn it into one shape
src/lib/events.ts  merges the feeds, caches them, runs searches
src/lib/india.ts   cities and the map projection
src/lib/time.ts    time zones, "tonight" and "this weekend"
src/components/    interface
src/app/           pages, API routes, sitemap, share image
tests/             unit tests, using trimmed copies of real responses
```

```bash
npm run check    # types, lint, tests and a production build
```

Built with Next.js, React, TypeScript, Tailwind CSS and MapLibre GL.
