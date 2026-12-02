import type { NextConfig } from 'next'
import { routes } from './src/lib/routes'

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The app has no home screen of its own; the runs list is the front door.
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
