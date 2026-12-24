import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Next keeps 50 MB of recent pages in memory by default, too much for the 512 MB free Render instance.
  cacheMaxMemorySize: 8 * 1024 * 1024,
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
