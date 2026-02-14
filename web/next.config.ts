import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },
  webpack: (config, { isServer }) => {
    // Allow Next.js to compile TypeScript from parent directory
    if (isServer) {
      config.externals = config.externals || []
      config.externals.push({
        '@mastra/core': '@mastra/core',
        '@mastra/mcp': '@mastra/mcp',
      })
    }
    return config
  },
  transpilePackages: ['@mastra/core', '@mastra/mcp'],
}

export default nextConfig
