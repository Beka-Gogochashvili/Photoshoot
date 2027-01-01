import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Photos of up to 2 MB are sent through Server Actions (src/lib/image-file.ts); the rest is room for the form around them.
  experimental: { serverActions: { bodySizeLimit: "2200kb" } },
  images: {
    // AVIF first, WebP for older browsers. Next encodes AVIF at 5/8 of this value (56): lower settings visibly soften fine detail.
    formats: ["image/avif", "image/webp"],
    qualities: [90],
    // 480 added to the defaults: the width of a listing card on a laptop.
    imageSizes: [32, 48, 64, 96, 128, 256, 384, 480],
    // Optimized copies are kept 31 days. Give a replaced photo a new file name.
    minimumCacheTTL: 2678400,
  },
  // Font files carry a version in their name; change it when a file changes.
  // Hero photos (scripts/hero-images.mjs) carry it in their folder.
  headers: async () => ["/fonts/:file*", "/images/hero/v5/:file*"].map((source) => ({ source, headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] })),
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
