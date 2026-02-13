import './env-loader' // Load root .env file
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // reactCompiler: true,
  transpilePackages: ["@healthai/database", "@healthai/services", "@healthai/ui"],
};


export default nextConfig;
