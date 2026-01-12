import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@healthai/ui", "@healthai/database", "@healthai/services"],
  typescript: {
    ignoreBuildErrors: true
  },
  webpack: (config) => {
    config.devtool = false;
    return config;
  }
};

export default nextConfig;
