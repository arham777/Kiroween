import { ArrowUpRightIcon, GithubLogoIcon } from '@phosphor-icons/react/ssr'
import { Icon } from '@/components/ui/icon'
import { routes } from '@/lib/routes'
import { getAccount } from './connection'

/** The connected GitHub account at the top of the sidebar: the scope of every screen (ui-design §10.13). */
export async function AccountRow() {
  const account = await getAccount()
  if (account.kind === 'connected') {
    return (
      <a className="account" href={account.manageUrl} target="_blank" rel="noopener noreferrer">
        <span className="account-mark" aria-hidden="true">
          {account.login.slice(0, 1).toUpperCase()}
        </span>
        <span className="account-text">
          <span className="name">@{account.login}</span>
          <span className="sub">Manage GitHub access</span>
        </span>
        <Icon glyph={ArrowUpRightIcon} />
      </a>
    )
  }
  if (account.kind === 'disconnected') {
    return (
      // A plain link: the route redirects to GitHub, which a client-side navigation cannot follow.
      <a className="account" href={routes.githubConnect}>
        <span className="account-mark" aria-hidden="true">
          <Icon glyph={GithubLogoIcon} />
        </span>
        <span className="account-text">
          <span className="name">Not connected</span>
          <span className="sub">Connect GitHub</span>
        </span>
      </a>
    )
  }
  return (
    <div className="account">
      <span className="account-mark" aria-hidden="true">
        <Icon glyph={GithubLogoIcon} />
      </span>
      <span className="account-text">
        <span className="name">Server token</span>
        <span className="sub">Local development</span>
      </span>
    </div>
  )
}
