'use server'
import 'server-only'
import { redirect } from 'next/navigation'
import { routes } from '@/lib/routes'
import { endSession } from '@/lib/session'

export async function signOut(): Promise<void> {
  await endSession()
  redirect(routes.signIn)
}
