import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
      <p className="font-display text-6xl text-aqua-400">404</p>
      <h1 className="mt-4 font-display text-3xl">That event isn&apos;t here</h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-fog-400">
        The link may be out of date, or Ticketmaster no longer lists this event. Nothing has been substituted in
        its place.
      </p>
      <Link href="/?date=any" className="mt-8 inline-flex min-h-11 items-center rounded-lg bg-aqua-400 px-5 py-2 text-sm font-semibold text-night-950">
        Browse all events
      </Link>
    </div>
  );
}
