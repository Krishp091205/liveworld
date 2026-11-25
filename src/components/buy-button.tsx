export function BuyButton({ url, name, compact = false }: { url: string; name: string; compact?: boolean }) {
  if (!url) {
    return (
      <div>
        <span className="inline-flex min-h-11 items-center rounded-lg border border-line px-4 py-2 text-sm text-fog-500">
          No ticket link supplied
        </span>
        <p className="mt-1.5 text-[11px] text-fog-500">The API did not provide a destination URL.</p>
      </div>
    );
  }

  return (
    <div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer sponsored"
        aria-label={`Buy tickets for ${name} on Ticketmaster (opens in a new tab)`}
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-aqua-400 font-semibold text-night-950 transition-colors hover:bg-aqua-300 ${
          compact ? "px-4 py-2 text-sm" : "px-5 py-2.5 text-sm"
        }`}
      >
        Buy tickets
        <span aria-hidden="true">↗</span>
      </a>
      <p className="mt-1.5 text-[11px] text-fog-500">Tracked affiliate link · we may earn a commission</p>
    </div>
  );
}
