import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@healthai/ui", "@healthai/database", "@healthai/services"],
  typescript: {
    ignoreBuildErrors: true
  }
};

export default nextConfig;
