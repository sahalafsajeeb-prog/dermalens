import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets phones on the same Wi-Fi load the dev server by this PC's LAN address.
  // Update it if the PC gets a different IP (see "Network:" when `npm run dev` starts).
  allowedDevOrigins: ["192.168.1.157"],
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
