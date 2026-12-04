import { ArrowUpRightIcon, GithubLogoIcon, SignOutIcon } from '@phosphor-icons/react/ssr'
import { Icon } from '@/components/ui/icon'
import { routes } from '@/lib/routes'
import { signOut } from './actions'
import { getAccount } from './connection'

/** The signed-in GitHub user at the top of the sidebar: the scope of every screen (ui-design §10.13). */
export async function AccountRow() {
  const account = await getAccount()
  if (account.kind === 'signed-out') return null
  const mark = (
    <span className="account-mark" aria-hidden="true">
      {account.login.slice(0, 1).toUpperCase()}
    </span>
  )
  return (
    <div className="account-block">
      {account.manageUrl ? (
        <a className="account" href={account.manageUrl} target="_blank" rel="noopener noreferrer">
          {mark}
          <span className="account-text">
            <span className="name">@{account.login}</span>
            <span className="sub">Manage GitHub access</span>
          </span>
          <Icon glyph={ArrowUpRightIcon} />
        </a>
      ) : (
        // A plain link: the route redirects to GitHub, which a client-side navigation cannot follow.
        <a className="account" href={routes.githubConnect}>
          {mark}
          <span className="account-text">
            <span className="name">@{account.login}</span>
            <span className="sub">Connect GitHub</span>
          </span>
          <Icon glyph={GithubLogoIcon} />
        </a>
      )}
      <form action={signOut}>
        <button className="sign-out" type="submit">
          <Icon glyph={SignOutIcon} />
          Sign out
        </button>
      </form>
    </div>
  )
}
