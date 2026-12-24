import type { MetadataRoute } from "next";
import { searchEvents } from "@/lib/events";
import { parseFilters } from "@/lib/queries";
import { siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const result = await searchEvents(parseFilters({ date: "any" }));
  const events = result.ok ? result.events : [];
  return [
    { url: base, changeFrequency: "hourly", priority: 1 },
    ...events.map((event) => ({ url: `${base}/events/${encodeURIComponent(event.id)}`, changeFrequency: "daily" as const })),
  ];
}
