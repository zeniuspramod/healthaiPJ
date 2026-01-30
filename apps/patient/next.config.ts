import './env-loader'

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false, // Disabled due to Daily.co incompatibility with Strict Mode's double effect invocation
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  transpilePackages: ['@healthai/services', '@healthai/database', '@healthai/ui'],
}

export default nextConfig