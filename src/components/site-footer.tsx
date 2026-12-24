import { activeSources } from "@/lib/events";
import { SOURCES } from "@/lib/sources/info";

export function SiteFooter() {
  return (
    <footer id="sources" className="on-night mt-16 bg-ink text-paper">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1fr_1.4fr]">
        <div className="max-w-prose">
          <h2 className="poster text-2xl">Where the listings come from</h2>
          <p className="mt-3 text-haze">
            Every show here is a real listing from a venue or ticketing service in India, downloaded again
            every hour, or every day where noted. Times are Indian time. Check the event page before you travel.
          </p>
        </div>
        <ul className="divide-y divide-night-2">
          {activeSources().map((id) => (
            <li key={id} className="py-3 first:pt-0">
              <a href={SOURCES[id].home} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">
                {SOURCES[id].name}
              </a>
              <span className="block text-haze">
                {SOURCES[id].covers}
              </span>
            </li>
          ))}
          <li className="py-3 text-haze">India outline: Natural Earth, Indian view. City streets: OpenStreetMap and CARTO.</li>
        </ul>
      </div>
    </footer>
  );
}
