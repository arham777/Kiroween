import type { WebpackOverrideFn } from '@remotion/bundler';

// No shared package alias: Guardian's labels live in the Next.js app, which Remotion can't bundle.
export const webpackOverride: WebpackOverrideFn = (config) => config;
