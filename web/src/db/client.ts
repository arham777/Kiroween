import 'server-only'
import { drizzle } from 'drizzle-orm/postgres-js'
import { connection } from 'next/server'
import postgres from 'postgres'
import { getEnv } from '@/lib/env'
import * as schema from './schema'

let instance: ReturnType<typeof create> | undefined

function create() {
  // prepare: false because Neon's pooled endpoint runs in transaction mode.
  return drizzle(postgres(getEnv().DATABASE_URL, { max: 1, prepare: false }), { schema })
}

// Awaiting connection() marks every database read as request-time, so the build never prerenders one
// (and never needs DATABASE_URL); without it the env parse throws during the prerender.
export async function getDb() {
  await connection()
  instance ??= create()
  return instance
}
