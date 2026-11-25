import type { EventStatus } from "@/lib/types";

const styles: Record<EventStatus, string> = {
  live: "border-coral-400/40 bg-coral-400/15 text-coral-400",
  tonight: "border-amber-300/40 bg-amber-300/15 text-amber-300",
  upcoming: "border-aqua-400/40 bg-aqua-400/15 text-aqua-400",
};

const labels: Record<EventStatus, string> = {
  live: "Live now",
  tonight: "Tonight",
  upcoming: "Upcoming",
};

export function StatusBadge({ status }: { status: EventStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${styles[status]}`}
    >
      {status === "live" ? (
        <span className="h-1.5 w-1.5 rounded-full bg-coral-400 motion-safe:animate-pulse" aria-hidden="true" />
      ) : null}
      {labels[status]}
    </span>
  );
}
