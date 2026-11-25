"use client";

import Link from "next/link";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-coral-400/40 text-coral-400">!</div>
      <h1 className="mt-6 font-display text-3xl">Something went wrong</h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-fog-400">
        The page could not be rendered. Try again; if it keeps happening, head back to the event list.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="min-h-11 rounded-lg bg-aqua-400 px-5 py-2 text-sm font-semibold text-night-950">
          Try again
        </button>
        <Link href="/?date=any" className="inline-flex min-h-11 items-center rounded-lg border border-line px-5 py-2 text-sm text-fog-200">
          Browse events
        </Link>
      </div>
    </div>
  );
}
