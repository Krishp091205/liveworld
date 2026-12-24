import Link from "next/link";
import { countryName } from "@/lib/format";
import { CATEGORIES, DATES, hrefFor } from "@/lib/queries";
import { ticketmasterKey } from "@/lib/sources/ticketmaster";
import type { Filters } from "@/lib/types";

function Choice({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-md px-3.5 font-semibold transition-colors ${
        active ? "bg-ink text-paper" : "text-ink [@media(hover:hover)]:hover:bg-paper"
      }`}
    >
      {children}
    </Link>
  );
}

export function FilterBar({ filters, countries }: { filters: Filters; countries: string[] }) {
  const options = countries
    .map((code) => ({ code, name: countryName(code) ?? code }))
    .sort((a, b) => a.name.localeCompare(b.name));

  // Only Ticketmaster lists sport in any number.
  const categories = CATEGORIES.filter((item) => item.value !== "sports" || ticketmasterKey() || filters.category === "sports");

  return (
    <section aria-label="Filter shows">
      <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
        <nav aria-label="Date" className="flex gap-1">
          {DATES.map((item) => (
            <Choice key={item.value} href={hrefFor(filters, { date: item.value })} active={filters.date === item.value}>
              {item.label}
            </Choice>
          ))}
        </nav>
      </div>
      <div className="-mx-4 mt-1 overflow-x-auto px-4 [scrollbar-width:none]">
        <nav aria-label="Category" className="flex gap-1">
          {categories.map((item) => (
            <Choice key={item.value} href={hrefFor(filters, { category: item.value })} active={filters.category === item.value}>
              {item.label}
            </Choice>
          ))}
        </nav>
      </div>

      {/* The key resets the fields when filters change from elsewhere, such as a map dot. */}
      <form
        key={`${filters.q}|${filters.city}|${filters.country}`}
        action="/"
        method="get"
        role="search"
        className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]"
      >
        <label className="col-span-2 md:col-span-1">
          <span className="mb-1 block text-sm font-semibold">Artist, venue or city</span>
          <input className="field" type="search" name="q" defaultValue={filters.q} maxLength={120} enterKeyHint="search" />
        </label>
        <label>
          <span className="mb-1 block text-sm font-semibold">Country</span>
          <select className="field" name="country" defaultValue={filters.country}>
            <option value="">Anywhere</option>
            {options.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
          </select>
        </label>
        {filters.date !== "tonight" ? <input type="hidden" name="date" value={filters.date} /> : null}
        {filters.category ? <input type="hidden" name="category" value={filters.category} /> : null}
        {filters.view === "map" ? <input type="hidden" name="view" value="map" /> : null}
        <button type="submit" className="button">Find shows</button>
      </form>
      {filters.q || filters.city || filters.country ? (
        <p className="mt-3 flex flex-wrap items-center gap-x-4">
          <span>
            Showing {[filters.q && `“${filters.q}”`, filters.city, countryName(filters.country || null)].filter(Boolean).join(", ")}
          </span>
          <Link href={hrefFor(filters, { q: "", city: "", country: "" })} scroll={false} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
            Clear search
          </Link>
        </p>
      ) : null}
    </section>
  );
}
