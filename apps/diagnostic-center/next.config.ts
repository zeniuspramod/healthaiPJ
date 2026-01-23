import type { NextConfig } from "next";
import "./env-loader"; // Load root .env file
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  reloadOnOnline: true,
  disable:
    process.env.NODE_ENV === "development" && process.env.PWA_DEV !== "true",
  workboxOptions: {
    disableDevLogs: true,
    runtimeCaching: [
      // 1. Auth & Mutations -> Network Only (NEVER CACHE)
      {
        urlPattern: /^.*\/api\/auth\/.*$/,
        handler: "NetworkOnly",
      },
      {
        urlPattern: ({ request }) => request.method !== "GET",
        handler: "NetworkOnly",
      },
      // 2. Critical APIs (User specific) -> Network First (Freshness priority)
      {
        urlPattern: /^.*\/api\/auth\/user.*$/,
        handler: "NetworkFirst",
        options: {
          cacheName: "user-profile-cache",
          expiration: { maxEntries: 1, maxAgeSeconds: 24 * 60 * 60 }, // 24 hours
          networkTimeoutSeconds: 5, // Fallback to cache after 5s
        },
      },
      {
        urlPattern: /^.*\/api\/config.*$/,
        handler: "StaleWhileRevalidate", // Speed priority for config
        options: {
          cacheName: "tenant-config-cache",
          expiration: { maxEntries: 1, maxAgeSeconds: 7 * 24 * 60 * 60 }, // 7 days
        },
      },
      // 3. Static Assets (Images, Fonts) -> Cache First
      {
        urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|ico)$/i,
        handler: "CacheFirst",
        options: {
          cacheName: "static-image-assets",
          expiration: { maxEntries: 64, maxAgeSeconds: 30 * 24 * 60 * 60 }, // 30 days
        },
      },
      {
        urlPattern: /\.(?:js|css)$/i,
        handler: "StaleWhileRevalidate",
        options: {
          cacheName: "static-js-assets",
          expiration: { maxEntries: 64, maxAgeSeconds: 7 * 24 * 60 * 60 }, // 7 days
        },
      },
      // 4. Reference Data (Lab, Imaging, Equipment) -> StaleWhileRevalidate (Offline Ready)
      {
        urlPattern: /^.*\/api\/(?:lab-tests|imaging|equipment).*$/,
        handler: "StaleWhileRevalidate",
        options: {
          cacheName: "reference-data-cache",
          expiration: { maxEntries: 200, maxAgeSeconds: 7 * 24 * 60 * 60 }, // 7 days
        },
      },
      // 5. Default API -> Network First
      {
        urlPattern: /^.*\/api\/.*$/,
        handler: "NetworkFirst",
        options: {
          cacheName: "api-cache",
          expiration: { maxEntries: 100, maxAgeSeconds: 5 * 60 }, // 5 minutes
          networkTimeoutSeconds: 10,
        },
      },
    ],
  },
});

const nextConfig: NextConfig = {
  transpilePackages: [
    "@healthai/ui",
    "@healthai/database",
    "@healthai/services",
    "@healthai/config",
    "@healthai/integrations",
    "@healthai/proxy",
  ],
  // TypeScript errors are now fixed - removed ignoreBuildErrors workaround
  // Phase 1 complete: All Next.js 15+ async params issues resolved

  // Webpack config required for PWA plugin (@ducanh2912/next-pwa)
  // PWA plugins need webpack to inject service worker and workbox configurations
  webpack: (config) => {
    config.devtool = false;
    return config;
  },
};

export default withPWA(nextConfig);
