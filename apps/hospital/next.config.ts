import type { NextConfig } from "next";
import "./env-loader"; // Load root .env file

/**
 * Security headers for all responses
 * Protects against XSS, clickjacking, MIME sniffing, etc.
 */
const securityHeaders = [
  {
    source: "/:path*",
    headers: [
      { key: "X-XSS-Protection", value: "1; mode=block" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=(), payment=()",
      },
    ],
  },
  // API routes - stricter headers
  {
    source: "/api/:path*",
    headers: [
      { key: "X-XSS-Protection", value: "1; mode=block" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Cache-Control", value: "no-store, no-cache, must-revalidate" },
    ],
  },
];

const nextConfig: NextConfig = {
  transpilePackages: [
    "@healthai/ui",
    "@healthai/database",
    "@healthai/services",
    "@healthai/config",
    "@healthai/integrations",
    "@healthai/proxy",
  ],

  // Enable instrumentation hook for database initialization
  experimental: {
    instrumentationHook: true,
  },

  async headers() {
    return securityHeaders;
  },
};

export default nextConfig;
