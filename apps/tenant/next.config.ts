import type { NextConfig } from "next"
import "./env-loader"
import { validateConfig } from "./lib/config/environment"

// Validate configuration on startup
const configValidation = validateConfig()
if (!configValidation.valid) {
  console.error("❌ Configuration validation failed:")
  configValidation.errors.forEach((error) => console.error(`  - ${error}`))
  // Only exit on validation failure in production
  if (process.env.NODE_ENV === "production") {
    process.exit(1)
  } else {
    console.warn("⚠️  Continuing in development mode despite validation errors")
  }
} else {
  console.info("✅ Configuration validation passed")
}

const nextConfig: NextConfig = {
  transpilePackages: ["@healthai/database", "@healthai/services", "@healthai/ui"],
  reactCompiler: true,

  // Production optimizations
  output: "standalone",

  // Security headers for production
  async headers() {
    if (process.env.NODE_ENV === "production") {
      return [
        {
          source: "/(.*)",
          headers: [
            {
              key: "X-Frame-Options",
              value: "DENY",
            },
            {
              key: "X-Content-Type-Options",
              value: "nosniff",
            },
            {
              key: "Referrer-Policy",
              value: "origin-when-cross-origin",
            },
            {
              key: "Permissions-Policy",
              value: "camera=(), microphone=(), geolocation=()",
            },
          ],
        },
      ]
    }
    return []
  },

  // Optimize for Windows file system
  ...(process.platform === "win32" && {
    poweredByHeader: false,
    compress: false,
  }),
}

export default nextConfig
