import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // reactCompiler: true,
  transpilePackages: ["@healthai/database"],
};

export default nextConfig;
