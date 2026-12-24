import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keeps Turbopack scoped to this project even when it lives inside a home directory.
  turbopack: { root: import.meta.dirname },
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "www.ticketfairy.com" },
      { protocol: "https", hostname: "bangaloreinternationalcentre.org" },
      { protocol: "https", hostname: "museumofgoa.com" },
      { protocol: "https", hostname: "**.allevents.in" },
    ],
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },
};

export default nextConfig;
