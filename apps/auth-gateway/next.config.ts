import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ['@healthai/ui', '@healthai/database', '@healthai/services'],
  images: {
    domains: ['localhost'],
  },
};

export default nextConfig;
