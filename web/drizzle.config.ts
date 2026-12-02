import { defineConfig } from 'drizzle-kit'

// drizzle-kit runs outside Next.js, so it reads the env directly. `generate` needs no database; `migrate` does.
export default defineConfig({
  schema: './src/db/schema.ts',
  out: './src/db/migrations',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
})
