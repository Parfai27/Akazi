import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: ["better-sqlite3", "unpdf"],
  // The guides and the salary calculator were removed. Old links go to the board; the redirects are temporary
  // so these addresses stay free for later features.
  async redirects() {
    return [
      { source: "/guides", destination: "/", permanent: false },
      { source: "/guides/:slug*", destination: "/", permanent: false },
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
