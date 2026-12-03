import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // share-image fonts are read from disk at runtime (src/lib/og/render.tsx)
  outputFileTracingIncludes: {
    "/api/card/**": ["./src/assets/fonts/**/*"],
  },
  cacheComponents: true,
  partialPrefetching: true,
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
