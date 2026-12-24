import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="bg-ink text-paper on-night">
      <div className="mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="poster inline-flex min-h-11 items-center gap-2.5 text-[1.375rem]" aria-label="LIVEWORLD home">
          <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
            <circle cx="16" cy="16" r="15" fill="#f7fafb" />
            <path d="M16 1a15 15 0 0 1 0 30c5-4 7-9 7-15s-2-11-7-15Z" fill="#1f3a68" />
            <circle cx="24" cy="12" r="3.5" fill="#ffb938" />
          </svg>
          LIVEWORLD
        </Link>
        <nav aria-label="Main" className="flex">
          <Link href="/?view=map" className="inline-flex min-h-11 items-center px-3 font-semibold underline-offset-4 hover:underline">Map</Link>
          <a href="#sources" className="inline-flex min-h-11 items-center pl-3 font-semibold underline-offset-4 hover:underline">Sources</a>
        </nav>
      </div>
    </header>
  );
}
