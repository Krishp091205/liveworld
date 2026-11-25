import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keeps Turbopack scoped to this project even when it lives inside a home directory.
  turbopack: { root: import.meta.dirname },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.ticketm.net",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
