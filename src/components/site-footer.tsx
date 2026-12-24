import { SOURCES } from "@/lib/sources/info";
import type { SourceId } from "@/lib/types";

/** Set only once a Ticketmaster affiliate account is really connected. */
export const HAS_AFFILIATE = process.env.NEXT_PUBLIC_AFFILIATE_LINKS === "true";

export function SiteFooter() {
  const ids = (Object.keys(SOURCES) as SourceId[]).filter((id) => id !== "ticketmaster" || process.env.TICKETMASTER_API_KEY);
  return (
    <footer id="sources" className="on-night mt-16 bg-ink text-paper">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1fr_1.4fr]">
        <div className="max-w-prose">
          <h2 className="poster text-2xl">Where the listings come from</h2>
          <p className="mt-3 text-haze">
            Every show here is a real listing from a public event feed, downloaded again about once an hour. Times are
            the local time at the venue. Check the event page before you travel.
          </p>
          {HAS_AFFILIATE ? (
            <p className="mt-3 text-haze">
              Ticketmaster links are affiliate links. LIVEWORLD may earn a commission, at no extra cost to you.
            </p>
          ) : null}
        </div>
        <ul className="divide-y divide-night-2">
          {ids.map((id) => (
            <li key={id} className="py-3 first:pt-0">
              <a href={SOURCES[id].home} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">
                {SOURCES[id].name}
              </a>
              <span className="block text-haze">
                {SOURCES[id].covers}{SOURCES[id].licence ? `. Open data, ${SOURCES[id].licence}` : ""}
              </span>
            </li>
          ))}
          <li className="py-3 text-haze">Map shapes: Natural Earth. Street map: OpenStreetMap and CARTO.</li>
        </ul>
      </div>
    </footer>
  );
}
