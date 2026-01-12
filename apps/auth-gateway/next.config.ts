import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ['@healthai/ui', '@healthai/database', '@healthai/services'],
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
      },
    ],
  },
};

export default nextConfig;
