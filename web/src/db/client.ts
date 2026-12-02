import 'server-only'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { getEnv } from '@/lib/env'
import * as schema from './schema'

let instance: ReturnType<typeof create> | undefined

function create() {
  // prepare: false because Neon's pooled endpoint runs in transaction mode.
  return drizzle(postgres(getEnv().DATABASE_URL, { max: 1, prepare: false }), { schema })
}

export function getDb() {
  instance ??= create()
  return instance
}
