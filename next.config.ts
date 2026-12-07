import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Mastra loads native Node.js modules the bundler cannot bundle
  // (https://mastra.ai/docs/frameworks/web-frameworks/next-js).
  serverExternalPackages: ["@mastra/*"],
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
