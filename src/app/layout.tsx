import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { siteUrl } from "@/lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "LIVEWORLD — Events happening now, anywhere",
    template: "%s · LIVEWORLD",
  },
  description:
    "Discover events happening tonight and upcoming around the world, grouped by city and local time. Listings come from the official Ticketmaster Discovery API.",
  openGraph: {
    type: "website",
    siteName: "LIVEWORLD",
    title: "LIVEWORLD — Events happening now, anywhere",
    description: "What is on tonight, in the city you care about, in the city's own time.",
    url: siteUrl(),
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-aqua-400 focus:px-4 focus:py-2 focus:text-night-950"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
