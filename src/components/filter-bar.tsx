import type { Filters } from "@/lib/types";

const categories = [
  { value: "", label: "All categories" },
  { value: "music", label: "Music" },
  { value: "sports", label: "Sports" },
  { value: "arts", label: "Arts & theatre" },
  { value: "family", label: "Family" },
];

const dates = [
  { value: "tonight", label: "Tonight" },
  { value: "weekend", label: "This weekend" },
  { value: "week", label: "Next 7 days" },
  { value: "any", label: "Any date" },
];

export function FilterBar({ filters }: { filters: Filters }) {
  return (
    <form action="/" method="get" className="rounded-2xl border border-line bg-night-900/80 p-4 sm:p-5">
      <div className="grid gap-3 md:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-fog-400">Search</span>
          <input
            className="field-control"
            type="search"
            name="q"
            defaultValue={filters.q}
            maxLength={120}
            placeholder="Artist, team, show…"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-fog-400">Category</span>
          <select className="field-control" name="category" defaultValue={filters.category}>
            {categories.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-fog-400">Date</span>
          <select className="field-control" name="date" defaultValue={filters.date}>
            {dates.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-fog-400">City</span>
          <input className="field-control" name="city" defaultValue={filters.city} maxLength={80} placeholder="Any city" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-fog-400">Country</span>
          <input
            className="field-control uppercase"
            name="country"
            defaultValue={filters.country}
            maxLength={2}
            placeholder="e.g. US"
            aria-describedby="country-hint"
          />
        </label>
        <div className="flex items-end">
          <button
            type="submit"
            className="min-h-11 w-full rounded-lg bg-fog-100 px-5 py-2 text-sm font-semibold text-night-950 transition-colors hover:bg-white md:w-auto"
          >
            Apply
          </button>
        </div>
      </div>
      <p id="country-hint" className="mt-2 text-[11px] text-fog-500">
        Country is a two-letter code. Leave blank for worldwide.
      </p>
      {filters.view === "map" ? <input type="hidden" name="view" value="map" /> : null}
    </form>
  );
}
