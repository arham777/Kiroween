'use server'
import 'server-only'
import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { getDb } from '@/db/client'
import { rules } from '@/db/schema'
import { routes } from '@/lib/routes'

export type ToggleRuleResult = { ok: true } | { ok: false; message: string }

const input = z.object({ id: z.number().int().positive(), enabled: z.boolean() })

/** Switches a learned rule on or off from the next run; the repository's file is not touched. */
export async function toggleRule(id: number, enabled: boolean): Promise<ToggleRuleResult> {
  const parsed = input.safeParse({ id, enabled })
  if (!parsed.success) return { ok: false, message: 'That rule could not be found.' }
  const updated = await (await getDb())
    .update(rules)
    .set({ enabled: parsed.data.enabled })
    .where(eq(rules.id, parsed.data.id))
    .returning({ id: rules.id })
  if (updated.length === 0) return { ok: false, message: 'That rule no longer exists.' }
  revalidatePath(routes.rules)
  return { ok: true }
}
