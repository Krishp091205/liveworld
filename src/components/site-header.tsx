import Link from "next/link";

const links = [
  { href: "/?date=tonight", label: "Tonight" },
  { href: "/?date=week", label: "Upcoming" },
  { href: "/?view=map", label: "World map" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-night-950/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-3 rounded-md" aria-label="LIVEWORLD home">
          <span className="relative grid h-8 w-8 place-items-center rounded-full border border-aqua-400/60">
            <span className="h-3.5 w-3.5 rounded-full bg-aqua-400/20 ring-1 ring-aqua-400" />
            <span className="absolute inset-0 animate-ping rounded-full border border-aqua-400/20 motion-reduce:animate-none" />
          </span>
          <span className="text-[15px] font-semibold tracking-[0.18em]">LIVEWORLD</span>
        </Link>

        <nav aria-label="Primary" className="ml-auto hidden items-center gap-1 sm:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm text-fog-400 transition-colors hover:bg-night-800 hover:text-fog-100"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <a
          href="#affiliate-disclosure"
          className="ml-auto rounded-lg border border-line px-3 py-2 text-xs text-fog-400 transition-colors hover:border-aqua-400/60 hover:text-fog-100 sm:ml-0"
        >
          How we make money
        </a>
      </div>

      <nav aria-label="Primary mobile" className="flex gap-1 overflow-x-auto border-t border-line/60 px-4 py-2 sm:hidden">
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="whitespace-nowrap rounded-lg px-3 py-1.5 text-sm text-fog-400">
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
