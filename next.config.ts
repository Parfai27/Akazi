import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: ["better-sqlite3", "unpdf"],
  // The salary calculator was removed. Old links go to the board; the redirect is temporary so the address stays
  // free for a later feature.
  async redirects() {
    return [
      { source: "/salary-calculator", destination: "/", permanent: false },
      // Privacy now lives on the terms page.
      { source: "/privacy", destination: "/terms#privacy", permanent: true },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
