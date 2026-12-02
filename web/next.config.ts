import type { NextConfig } from 'next'
import { routes } from './src/lib/routes'

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The app has no home screen of its own; the runs list is the front door.
  // The report PDF reads Geist's .ttf files from disk at runtime, so the deployment must ship them.
  outputFileTracingIncludes: {
    '/api/runs/[id]/report': [
      './node_modules/geist/dist/fonts/geist-sans/*.ttf',
      './node_modules/geist/dist/fonts/geist-mono/*.ttf',
    ],
  },
  redirects: async () => [{ source: '/', destination: routes.runs, permanent: false }],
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
