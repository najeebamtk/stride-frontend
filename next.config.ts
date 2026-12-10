import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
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
  images: {
    // Allow <Image> to load product photos from your local Magento media folder.
    remotePatterns: [
      { protocol: "http", hostname: "localhost", pathname: "/media/**" },
      { protocol: "http", hostname: "localhost", pathname: "/static/**" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
    // Next 16 refuses to optimise images from localhost / private IPs by default.
    // Needed only because Magento runs on this machine; turn off once Magento has a public host.
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
  },
};

export default nextConfig;
