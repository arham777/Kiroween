import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { and, eq, gt } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { getDb } from '@/db/client'
import { sessions, users } from '@/db/schema'
import { routes } from './routes'

// The one shared reader of "who is signed in" (architecture.md §2): every feature's queries and actions
// scope themselves with it, so no feature imports another to find the user.

const SESSION_COOKIE = 'guardian-session'
const SESSION_DAYS = 30

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

export type SessionUser = {
  id: number
  login: string
  email: string | null
  notifyByEmail: boolean
}

/** The signed-in user, or null. Cached per request, so many queries cost one lookup. */
export const currentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null
  const [row] = await (await getDb())
    .select({
      id: users.id,
      login: users.login,
      email: users.email,
      notifyByEmail: users.notifyByEmail,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, new Date())))
  return row ?? null
})

/** The signed-in user; anyone else is sent to the sign-in page. */
export async function requireUser(): Promise<SessionUser> {
  const user = await currentUser()
  if (!user) redirect(routes.signIn)
  return user
}

/** Signs this browser in as the user. Only the token's hash is stored. */
export async function startSession(userId: number, secure: boolean): Promise<void> {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000)
  await (await getDb()).insert(sessions).values({ id: hashToken(token), userId, expiresAt })
  ;(await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    expires: expiresAt,
    path: '/',
  })
}

export async function endSession(): Promise<void> {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (token) await (await getDb()).delete(sessions).where(eq(sessions.id, hashToken(token)))
  jar.delete(SESSION_COOKIE)
}
