import 'server-only'
import { z } from 'zod'

// The only place web reads its environment (architecture.md §4). Parsed on first use, not at import,
// so a build without runtime secrets still compiles.
const schema = z.object({
  DATABASE_URL: z.url(),
  WORKER_WAKE_URL: z.url(),
  WORKER_WAKE_SECRET: z.string().min(16),
  // "Connect GitHub": the GitHub App's id, URL name and private key (PEM; "\n" escapes allowed).
  GITHUB_APP_ID: z.string().default(''),
  GITHUB_APP_SLUG: z.string().default(''),
  GITHUB_APP_PRIVATE_KEY: z
    .string()
    .default('')
    .transform((key) => key.replaceAll('\\n', '\n')),
  // Fallback for a developer's own repos before the app exists. Empty is fine.
  GITHUB_TOKEN: z.string().default(''),
})

let parsed: z.infer<typeof schema> | undefined

export function getEnv() {
  parsed ??= schema.parse(process.env)
  return parsed
}

export function isGitHubAppConfigured(): boolean {
  const env = getEnv()
  return Boolean(env.GITHUB_APP_ID && env.GITHUB_APP_SLUG && env.GITHUB_APP_PRIVATE_KEY)
}
