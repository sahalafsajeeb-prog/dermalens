import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets phones on the same Wi-Fi load the dev server by this PC's LAN address.
  // Update it if the PC gets a different IP (see "Network:" when `npm run dev` starts).
  allowedDevOrigins: ["192.168.1.157"],
  // Large files the scan needs. Kept for a day, so repeat visits don't ask for them again.
  // Rename them if a new version must reach everyone at once.
  headers: async () =>
    ["/mediapipe/:path*", "/models/:path*", "/hair-cuts/:path*"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
    })),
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
