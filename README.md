# LIVEWORLD

A dark, mobile-first events discovery site built with Next.js App Router and TypeScript. It shows only real listings returned by the official Ticketmaster Discovery API and sends visitors to Ticketmaster through the tracked event URL supplied by the API.

## What is built

**Phase 1 — complete**

- "Happening tonight around the world" home view, grouped by city and time zone, with venue-local date/time.
- URL-driven filters: category (music, sports, arts, family), date, city, two-letter country code, and free-text search.
- Event cards with image fallbacks, status badges (`Live now`, `Tonight`, `Upcoming`), published price ranges when present, and a tracked "Buy tickets" link that opens in a new tab.
- Dedicated event URLs, SEO metadata, Open Graph tags, and JSON-LD `Event` structured data.
- Loading skeletons, friendly empty/error states, skip link, visible focus rings, high-contrast dark palette, and reduced-motion support.
- Affiliate disclosure in the footer and next to every buy button.

**Phase 2 — complete**

- Optional `Map` view with lazy-loaded MapLibre GL JS, clustered markers, and a click-to-open preview card with a tracked buy button.
- Free CARTO/OpenStreetMap raster basemap with attribution; no map API key required.
- Manual "Switch to list" control plus automatic list fallback if WebGL or the map library fails to load.

## Requirements

- Node.js 20+ (developed and built with Node 26).
- A Ticketmaster Discovery API key from [developer.ticketmaster.com](https://developer.ticketmaster.com/).
- An Impact publisher account for affiliate attribution.

## Local setup

```bash
cd liveworld
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. Without a key, the site renders a clear configuration error instead of fake events.

### Environment variables

| Variable | Scope | Required | Purpose |
| --- | --- | --- | --- |
| `TICKETMASTER_API_KEY` | Server only | Yes | Discovery API key. Never prefix with `NEXT_PUBLIC_` and never import it into a client component. |
| `NEXT_PUBLIC_SITE_URL` | Public | No | Canonical URL and Open Graph base. Defaults to `VERCEL_URL` on Vercel, otherwise `http://localhost:3000`. |

`.env.local` is gitignored. Do not commit real keys.

## Connecting affiliate tracking

Ticketmaster's affiliate program runs through Impact. The required sequence is:

1. Register with the Ticketmaster affiliate program and get an Impact publisher ID.
2. In the Ticketmaster Developer Portal, open **Edit Profile** and add that Impact publisher ID to your account.
3. Ticketmaster then adds Impact click tracking automatically to event URLs returned by the Discovery API and Feed.
4. Add the same API key to this app. Because the app always links to the `url` field returned by Ticketmaster, the tracked destination is used as-is — no rewriting, shortening, or scraping.

**Verification step:** after connecting the publisher ID, call `GET /api/events?date=tonight` or open an event page and inspect the buy-link destination for the Impact tracking parameters. This cannot be verified in the repository until a real key and linked publisher ID are supplied.

## Commands

```bash
npm run dev        # local development
npm run typecheck  # TypeScript strict check
npm run lint       # ESLint (Next.js core web vitals + TypeScript)
npm run build      # production build
npm start          # serve the production build
```

## How data flows

```
Browser → Next.js server component / route handler → Ticketmaster Discovery API
        ← typed, normalized events (no key in browser)
```

- `src/lib/ticketmaster.ts` is marked `server-only` and is the only place that reads the API key.
- `src/lib/normalize.ts` maps raw API fields into a small typed `LiveEvent` model. Missing images, prices, venues, and coordinates become `null` and are rendered as "not published" rather than invented.
- Every upstream `fetch` uses `next: { revalidate: 420, tags: ["ticketmaster"] }`. Route handlers also send `s-maxage=420, stale-while-revalidate=600` so CDN and data caches agree on roughly seven minutes.
- Vercel Custom Metrics (`ticketmaster.request`, `ticketmaster.duration_ms`) record upstream outcome and latency when deployed; locally they are safely ignored.
- `/api/events` and `/api/events/[id]` expose the same normalized data as JSON for debugging or future clients.

### "Tonight" semantics

Tonight means **tonight at the venue**, not tonight in the visitor's time zone. The upstream query uses a generous 48-hour UTC window, then filters by each event's `dates.start.localDate` compared to today in `dates.timezone`. This avoids missing a show that is "tonight" in Sydney while it is already tomorrow for the server.

## Deploying to Vercel

1. Push this folder to a Git repository and import it as a new Vercel project.
2. Framework preset: Next.js. Build command: `npm run build`. Output: detected automatically.
3. Add `TICKETMASTER_API_KEY` to Production, Preview, and Development environments under **Project Settings → Environment Variables**.
4. Optionally set `NEXT_PUBLIC_SITE_URL` to the final public domain (for example `https://liveworld.example`).
5. Deploy. Preview deployments use the same server-side key; it is never embedded in the client bundle.
6. After the first production deploy, confirm a tracked buy link as described above and run Lighthouse on a throttled mobile profile.

No database is required. Node.js runtime is used for all dynamic routes; no Edge runtime flags are set.

## Design notes

- Tailwind CSS v4 theme tokens in `src/app/globals.css`.
- System font stacks avoid network font requests for fast first paint.
- Images use `next/image` with remote patterns limited to Ticketmaster image hosts.
- Map code is imported dynamically inside `useEffect`, so MapLibre GL JS never blocks the initial page render.

## Ethics and data policy

- Only the official Ticketmaster Discovery API is used. No Eventbrite scraping, no HTML scraping, and no third-party event aggregators.
- No event, image, venue, or price is fabricated. If Ticketmaster omits a field, the UI says so.
- Ticket prices and availability change frequently; the ticket page is always the source of truth.

## Unverified / to confirm with real credentials

These items cannot be proven from the repository alone and should be checked after setup:

1. **API key validity and market coverage** — no key was provided, so no live response has been inspected. Ticketmaster coverage in your specific country may be limited or absent.
2. **Impact attribution** — the publisher ID has not been connected, so tracked URLs have not been observed.
3. **Lighthouse mobile score ≥ 90** — not measured without a deployed build; the map is lazy-loaded to protect the initial load.
4. **Map tile service fair-use limits at scale** — CARTO/OpenStreetMap tiles are attribution-bearing and free for typical use, but a high-traffic deployment should evaluate a dedicated tile provider.
5. **Upstream image host coverage** — `next/image` allows `**.ticketm.net`; if a response uses another host, that image will fall back to the generated placeholder. Widen `remotePatterns` only for hosts actually returned by your API key.
6. **Map interaction with live coordinates** — the map compiles and has a tested fallback path, but clustering and popups have not been exercised against a real keyed response.
