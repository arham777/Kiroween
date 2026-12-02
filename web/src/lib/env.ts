import 'server-only'
import { z } from 'zod'

// The only place web reads its environment (architecture.md §4). Parsed on first use, not at import,
// so a build without runtime secrets still compiles.
const schema = z.object({
  DATABASE_URL: z.url(),
  GITHUB_TOKEN: z.string().min(1),
  WORKER_WAKE_URL: z.url(),
  WORKER_WAKE_SECRET: z.string().min(16),
})

let parsed: z.infer<typeof schema> | undefined

export function getEnv() {
  parsed ??= schema.parse(process.env)
  return parsed
}
