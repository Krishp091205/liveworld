import type { CategoryKey } from "@/lib/types";

const shared = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  viewBox: "0 0 24 24",
  "aria-hidden": true,
};

const PATHS: Record<CategoryKey | "other", React.ReactNode> = {
  music: <><circle cx="7" cy="17.5" r="2.5" /><circle cx="17" cy="15.5" r="2.5" /><path d="M9.5 17.5V6l10-2v11.5M9.5 9.5l10-2" /></>,
  stage: <path d="M4 5c5 2 11 2 16 0v7c0 5-4 8-8 8s-8-3-8-8V5Zm4 5.5h2.5m3 0H16M8.5 15c2 1.8 5 1.8 7 0" />,
  comedy: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3.5M8.5 21h7" /></>,
  talks: <path d="M4 5h16v11h-8l-5 4v-4H4V5Zm4 4h8m-8 3h5" />,
  family: <><path d="M12 14c-3.3 0-5.5-2.7-5.5-5.8S9 3 12 3s5.5 2.1 5.5 5.2S15.3 14 12 14Zm0 0-1.2 2h2.4L12 14Z" /><path d="M12 16c0 2-2 2-2 5" /></>,
  sports: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5v17M6 6c3 3 3 9 0 12M18 6c-3 3-3 9 0 12" /></>,
  other: <path d="M4 7h16v3.5a1.5 1.5 0 0 0 0 3V17H4v-3.5a1.5 1.5 0 0 0 0-3V7Zm10 0v10" />,
};

export function CategoryIcon({ category, className }: { category: CategoryKey | null; className?: string }) {
  return <svg {...shared} className={className}>{PATHS[category ?? "other"]}</svg>;
}

export function ArrowOut({ className = "h-4 w-4" }: { className?: string }) {
  return <svg {...shared} strokeWidth={2.25} className={className}><path d="M7 17 17 7M9 7h8v8" /></svg>;
}

export function ArrowBack({ className = "h-4 w-4" }: { className?: string }) {
  return <svg {...shared} strokeWidth={2.25} className={className}><path d="M19 12H5m6-6-6 6 6 6" /></svg>;
}
