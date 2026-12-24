import Link from "next/link";
import { Notice } from "@/components/states";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Notice title="That show is not here" detail="It may be over, or its source has taken it down. The link could also be wrong.">
        <Link href="/" className="button">See what&apos;s on tonight</Link>
      </Notice>
    </div>
  );
}
