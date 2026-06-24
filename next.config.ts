import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  serverExternalPackages: ['playwright', 'playwright-core'],
  turbopack: {},
}

export default nextConfig
