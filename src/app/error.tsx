"use client";

import Link from "next/link";
import { Notice } from "@/components/states";

export default function PageError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Notice title="This page broke" detail="Something failed on our side. Trying again usually fixes it.">
        <button type="button" onClick={reset} className="button">Try again</button>
        <Link href="/" className="button button-quiet">Tonight&apos;s shows</Link>
      </Notice>
    </div>
  );
}
