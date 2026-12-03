import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The report PDF reads Geist's .ttf files from disk at runtime, so the deployment must ship them.
  outputFileTracingIncludes: {
    '/api/runs/[id]/report': [
      './node_modules/geist/dist/fonts/geist-sans/*.ttf',
      './node_modules/geist/dist/fonts/geist-mono/*.ttf',
    ],
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
}

export default nextConfig
