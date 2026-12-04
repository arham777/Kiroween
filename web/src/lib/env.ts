import 'server-only'
import { connection } from 'next/server'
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
    // Dashboards such as Vercel keep pasted quotes as part of the value, which breaks the PEM.
    .transform((key) => key.trim().replace(/^"|"$/g, '').replaceAll('\\n', '\n')),
  // "Sign in with GitHub": the same app's OAuth client (GitHub → app settings → Client ID / secrets).
  GITHUB_APP_CLIENT_ID: z.string().default(''),
  GITHUB_APP_CLIENT_SECRET: z.string().default(''),
  // Signs GitHub's webhook calls (app settings → Webhook secret); without it every webhook is refused.
  GITHUB_APP_WEBHOOK_SECRET: z.string().default(''),
  // Fallback for a developer's own repos before the app exists. Empty is fine.
  GITHUB_TOKEN: z.string().default(''),
})

let parsed: z.infer<typeof schema> | undefined

export function getEnv() {
  parsed ??= schema.parse(process.env)
  return parsed
}

// Request-time for the same reason as getDb: the answer must not be baked into a prerendered page.
export async function isGitHubAppConfigured(): Promise<boolean> {
  await connection()
  const env = getEnv()
  return Boolean(
    env.GITHUB_APP_ID &&
      env.GITHUB_APP_SLUG &&
      env.GITHUB_APP_PRIVATE_KEY &&
      env.GITHUB_APP_CLIENT_ID &&
      env.GITHUB_APP_CLIENT_SECRET,
  )
}
