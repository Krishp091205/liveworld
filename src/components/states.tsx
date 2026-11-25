import Link from "next/link";

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-night-900/60 px-6 py-16 text-center">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-line text-fog-400">◎</div>
      <h2 className="mt-4 text-lg font-semibold">Nothing to show yet</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-fog-400">{message}</p>
      <Link
        href="/?date=any"
        className="mt-6 inline-flex min-h-11 items-center rounded-lg border border-aqua-400/50 px-4 py-2 text-sm text-aqua-300 hover:bg-aqua-400/10"
      >
        Browse all upcoming events
      </Link>
    </div>
  );
}

export function ErrorState({ title, detail }: { title: string; detail: string }) {
  return (
    <div role="alert" className="rounded-2xl border border-coral-400/30 bg-coral-400/5 px-6 py-16 text-center">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-coral-400/40 text-coral-400">!</div>
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-fog-300">{detail}</p>
      <a
        href="https://developer.ticketmaster.com/products-and-docs/apis/getting-started/"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 inline-flex min-h-11 items-center rounded-lg border border-line px-4 py-2 text-sm text-fog-200 hover:border-aqua-400/50"
      >
        Ticketmaster API setup ↗
      </a>
    </div>
  );
}

export function CardSkeletons({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="overflow-hidden rounded-2xl border border-line bg-night-900">
          <div className="skeleton aspect-[16/9]" />
          <div className="space-y-3 p-5">
            <div className="skeleton h-4 w-3/4 rounded" />
            <div className="skeleton h-3 w-1/2 rounded" />
            <div className="skeleton h-3 w-2/3 rounded" />
            <div className="skeleton mt-4 h-10 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}
