import type { NextConfig } from "next";

console.log('MANAGEMENT_DATABASE_URL defined:', !!process.env.MANAGEMENT_DATABASE_URL);
const nextConfig: NextConfig = {
  transpilePackages: ['@healthai/database', '@healthai/services', '@healthai/ui'],
  /* config options here */
  // reactCompiler: true,
};

export default nextConfig;
