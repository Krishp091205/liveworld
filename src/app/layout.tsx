import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { siteUrl } from "@/lib/seo";

const description = "Gigs, comedy, theatre, film and talks across India, from live listings that update every day.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "LIVEWORLD: what's on across India", template: "%s | LIVEWORLD" },
  description,
  openGraph: { type: "website", siteName: "LIVEWORLD", title: "What's on across India", description },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0f1f3a" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN">
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-lamp focus:px-4 focus:py-3 focus:font-semibold"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="grow">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
