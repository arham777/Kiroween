import { handleWebhook, isSignedByGitHub } from '@/features/github/webhook'
import { getEnv } from '@/lib/env'

/** GitHub's webhook: revoking the app signs the person out; uninstalling it removes the connection. */
export async function POST(request: Request) {
  const body = await request.text()
  const signature = request.headers.get('x-hub-signature-256')
  if (!isSignedByGitHub(body, signature, getEnv().GITHUB_APP_WEBHOOK_SECRET))
    return new Response('Bad signature', { status: 401 })
  await handleWebhook(request.headers.get('x-github-event'), JSON.parse(body))
  return new Response(null, { status: 204 })
}
