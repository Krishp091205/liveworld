import Link from "next/link";

export function SiteFooter() {
  return (
    <footer id="affiliate-disclosure" className="mt-20 border-t border-line bg-night-900">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1fr_2fr] lg:px-8">
        <div>
          <p className="text-sm font-semibold tracking-[0.18em]">LIVEWORLD</p>
          <p className="mt-3 max-w-xs text-sm leading-6 text-fog-400">
            A window onto what is happening right now, wherever you are.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <section aria-labelledby="disclosure-title">
            <h2 id="disclosure-title" className="text-sm font-semibold text-fog-100">Affiliate disclosure</h2>
            <p className="mt-2 text-sm leading-6 text-fog-400">
              We are a participant in the Ticketmaster affiliate program. Some links on this site are
              tracked links: if you buy tickets through them, we may earn a commission at no extra cost
              to you. We do not sell tickets, take payments, or decide ticket prices.
            </p>
          </section>

          <section aria-labelledby="data-title">
            <h2 id="data-title" className="text-sm font-semibold text-fog-100">Where the data comes from</h2>
            <p className="mt-2 text-sm leading-6 text-fog-400">
              Event names, dates, venues, images and any published price ranges come directly from the
              official Ticketmaster Discovery API. We never invent an event or a price. If a field is
              missing at the source, it is missing here too.
            </p>
            <p className="mt-3 text-sm text-fog-400">
              <Link className="text-aqua-400 underline underline-offset-4 hover:text-aqua-300" href="/?date=any">
                Browse all upcoming events
              </Link>
            </p>
          </section>
        </div>
      </div>

      <div className="border-t border-line px-4 py-5 text-center text-xs text-fog-500 sm:px-6">
        © {new Date().getUTCFullYear()} LIVEWORLD · Event data © Ticketmaster · Built with the official Discovery API
      </div>
    </footer>
  );
}
