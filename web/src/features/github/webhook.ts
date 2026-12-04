import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { endSessionsOf, forgetInstallation } from './connection'

/** True when GitHub signed this exact body with the shared webhook secret (X-Hub-Signature-256). */
export function isSignedByGitHub(body: string, signature: string | null, secret: string): boolean {
  if (!secret || !signature) return false
  const expected = `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`
  return (
    signature.length === expected.length &&
    timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
  )
}

type Payload = { action?: string; sender?: { id?: number }; installation?: { id?: number } }

/** Applies the two GitHub events Guardian cares about; every other event is ignored. */
export async function handleWebhook(event: string | null, payload: Payload): Promise<void> {
  if (event === 'github_app_authorization' && payload.action === 'revoked' && payload.sender?.id) {
    await endSessionsOf(payload.sender.id)
    return
  }
  const gone = payload.action === 'deleted' || payload.action === 'suspend'
  if (event === 'installation' && gone && payload.installation?.id) {
    await forgetInstallation(payload.installation.id)
  }
}
