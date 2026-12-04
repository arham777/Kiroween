'use client'
import {
  ArrowUpRightIcon,
  CircleNotchIcon,
  CubeIcon,
  FileCodeIcon,
  GitBranchIcon,
  GithubLogoIcon,
  GitPullRequestIcon,
  PlayCircleIcon,
  ShieldWarningIcon,
  XIcon,
} from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import { useActionState, useState } from 'react'
import { Icon } from '@/components/ui/icon'
import { routes, SAMPLE_PROJECT_COPY_URL } from '@/lib/routes'
import { type StartRunState, startRun } from './actions'
import { BranchField } from './branch-field'
import { NEW_RUN_FIELD } from './labels'

/** What the page knows about the GitHub connection, in the shape this form needs. */
export type RepoAccess =
  | {
      kind: 'connected'
      installationId: number
      accountLogin: string
      manageUrl: string
      repos: { fullName: string; defaultBranch: string }[]
    }
  | { kind: 'disconnected'; problem?: 'gone' }
  | { kind: 'token' }

const PLAN = [
  {
    glyph: GitBranchIcon,
    name: 'Ingestion',
    text: 'Clones the branch and learns your rules from README.md, CONTRIBUTING.md and .kiro/steering/.',
  },
  {
    glyph: ShieldWarningIcon,
    name: 'Detection',
    text: 'Runs Semgrep and Bandit with the OWASP Top 10 and secrets rules.',
  },
  {
    glyph: FileCodeIcon,
    name: 'Patches',
    text: 'Finds the root cause of each violation and writes the smallest fix, most severe first.',
  },
  {
    glyph: CubeIcon,
    name: 'Sandbox',
    text: 'Runs your own tests and linter on every patch, then re-scans it to confirm the weakness is gone. Two retries, then it stops.',
  },
  {
    glyph: GitPullRequestIcon,
    name: 'Pull request',
    text: 'Opens one pull request on a new guardian/ branch with every fix that passed. Nothing is merged for you.',
  },
]

const CONNECT_PROBLEMS: Record<string, string> = {
  expired: 'That GitHub link expired. Connect again.',
  unverified:
    'Guardian could not confirm this installation is yours. Start from Connect GitHub here, not from GitHub’s app page.',
  missing: 'GitHub did not say which account was connected. Connect again.',
  unknown: 'GitHub did not recognise that installation. Connect again.',
  failed: 'Guardian could not confirm the connection with GitHub. Try again in a minute.',
  gone: 'GitHub no longer lets Guardian use the saved connection; the app may have been uninstalled. Connect again.',
}

function FieldMessage({ id, error, help }: { id: string; error?: string; help: string }) {
  return (
    <p className={error ? 'help error' : 'help'} id={id}>
      {error && <Icon glyph={XIcon} />}
      {error ?? help}
    </p>
  )
}

function ConnectGitHub({ problem }: { problem?: string }) {
  return (
    <div className="run-form">
      {problem && CONNECT_PROBLEMS[problem] && (
        <p className="help error" role="alert">
          <Icon glyph={XIcon} />
          {CONNECT_PROBLEMS[problem]}
        </p>
      )}
      <p className="finding">
        Connect GitHub and choose which repositories Guardian may work on. You can change or remove
        its access on GitHub at any time.
      </p>
      <div className="form-actions">
        {/* A plain link: the route redirects to GitHub, which a client-side navigation cannot follow. */}
        <a className="btn btn-primary" href={routes.githubConnect}>
          <Icon glyph={GithubLogoIcon} />
          Connect GitHub
        </a>
      </div>
      <SampleProject />
    </div>
  )
}

/** For someone with no repository to try: a copy of the sample project on their own GitHub. */
function SampleProject() {
  return (
    <p className="help">
      No repository to try?{' '}
      <a
        className="text-link"
        href={SAMPLE_PROJECT_COPY_URL}
        target="_blank"
        rel="noopener noreferrer"
      >
        Copy the sample project to your GitHub
        <Icon glyph={ArrowUpRightIcon} />
      </a>{' '}
      (a small Python app with planted security bugs), then give Guardian access to it.
    </p>
  )
}

/** The five stages Guardian runs; static, so the loading layout shows it as it is. */
export function RunPlan() {
  return (
    <section className="well" aria-labelledby="plan-title">
      <div className="well-head">
        <h2 id="plan-title">What Guardian will do</h2>
      </div>
      <ol className="plan">
        {PLAN.map((step) => (
          <li key={step.name}>
            <Icon glyph={step.glyph} />
            <div>
              <strong>{step.name}</strong>
              <p>{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Where the finished-run email goes; pre-filled from GitHub, saved on the user when a run starts. */
function NotifyField({
  defaults,
  error,
}: {
  defaults: { email: string; on: boolean }
  error?: string
}) {
  const [on, setOn] = useState(defaults.on)
  return (
    <div className="field">
      <label className="check">
        <input
          type="checkbox"
          name="notify"
          checked={on}
          onChange={(event) => setOn(event.target.checked)}
        />
        {NEW_RUN_FIELD.notify}
      </label>
      {on && (
        <>
          <label className="visually-hidden" htmlFor="f-email">
            {NEW_RUN_FIELD.email}
          </label>
          <input
            className="input"
            id="f-email"
            name="notifyEmail"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            defaultValue={defaults.email}
            aria-invalid={Boolean(error)}
            aria-describedby="f-email-msg"
          />
          <FieldMessage
            id="f-email-msg"
            error={error}
            help="One email when the run ends, with the pull request and the report. Runs can take a while."
          />
        </>
      )}
    </div>
  )
}

/** Asked while the person is clicking Start run: browsers only allow the prompt after a click. */
function askForBrowserNotifications() {
  if ('Notification' in window && Notification.permission === 'default')
    void Notification.requestPermission()
}

export function NewRunForm({
  access,
  problem,
  notify,
}: {
  access: RepoAccess
  problem?: string
  notify: { email: string; on: boolean }
}) {
  const [state, action, pending] = useActionState<StartRunState, FormData>(startRun, {})
  const firstRepo = access.kind === 'connected' ? access.repos[0] : undefined
  const [branch, setBranch] = useState(state.values?.branch ?? firstRepo?.defaultBranch ?? 'main')
  const [repoName, setRepoName] = useState(state.values?.repo ?? firstRepo?.fullName ?? '')
  const errors = state.fieldErrors ?? {}

  const plan = <RunPlan />

  if (access.kind === 'disconnected') {
    return (
      <div className="setup">
        <ConnectGitHub problem={problem} />
        {plan}
      </div>
    )
  }

  return (
    <div className="setup">
      <form className="run-form" action={action} onSubmit={askForBrowserNotifications} noValidate>
        {state.message && (
          <p className="help error" role="alert">
            <Icon glyph={XIcon} />
            {state.message}
          </p>
        )}
        {access.kind === 'connected' && (
          <input type="hidden" name="installationId" value={access.installationId} />
        )}
        <div className="field">
          <label htmlFor="f-repo">{NEW_RUN_FIELD.repo}</label>
          {access.kind === 'connected' ? (
            <select
              className="input"
              id="f-repo"
              name="repo"
              defaultValue={state.values?.repo ?? firstRepo?.fullName}
              aria-invalid={Boolean(errors.repo)}
              aria-describedby="f-repo-msg"
              onChange={(event) => {
                const chosen = access.repos.find((r) => r.fullName === event.target.value)
                setRepoName(event.target.value)
                if (chosen) setBranch(chosen.defaultBranch)
              }}
            >
              {access.repos.map((repo) => (
                <option key={repo.fullName} value={repo.fullName}>
                  {repo.fullName}
                </option>
              ))}
            </select>
          ) : (
            <input
              className="input"
              id="f-repo"
              name="repo"
              type="text"
              autoComplete="off"
              spellCheck={false}
              placeholder="owner/repo or a github.com link"
              defaultValue={state.values?.repo}
              aria-invalid={Boolean(errors.repo)}
              aria-describedby="f-repo-msg"
            />
          )}
          {access.kind === 'connected' ? (
            <p className={errors.repo ? 'help error' : 'help'} id="f-repo-msg">
              {errors.repo ? (
                <>
                  <Icon glyph={XIcon} />
                  {errors.repo}
                </>
              ) : (
                <>
                  Connected as @{access.accountLogin}. Missing a repository?{' '}
                  <a className="text-link" href={access.manageUrl}>
                    Change access on GitHub
                    <Icon glyph={ArrowUpRightIcon} />
                  </a>
                </>
              )}
            </p>
          ) : (
            <FieldMessage
              id="f-repo-msg"
              error={errors.repo}
              help="Any repository the server's token can read."
            />
          )}
        </div>
        {access.kind === 'connected' ? (
          <BranchField
            installationId={access.installationId}
            repo={repoName}
            defaultBranch={
              access.repos.find((r) => r.fullName === repoName)?.defaultBranch ?? branch
            }
            value={branch}
            onChange={setBranch}
            error={errors.branch}
          />
        ) : (
          <div className="field">
            <label htmlFor="f-branch">{NEW_RUN_FIELD.branch}</label>
            <input
              className="input code-input"
              id="f-branch"
              name="branch"
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={branch}
              onChange={(event) => setBranch(event.target.value)}
              aria-invalid={Boolean(errors.branch)}
              aria-describedby="f-branch-msg"
            />
            <FieldMessage
              id="f-branch-msg"
              error={errors.branch}
              help="Guardian reads this branch and opens its pull request against it."
            />
          </div>
        )}
        <NotifyField defaults={notify} error={errors.notifyEmail} />
        <div className="form-actions">
          <Link className="btn btn-secondary" href={routes.runs}>
            Cancel
          </Link>
          <button className="btn btn-primary" type="submit" disabled={pending} aria-busy={pending}>
            <Icon glyph={pending ? CircleNotchIcon : PlayCircleIcon} />
            <span>{pending ? 'Starting run…' : 'Start run'}</span>
          </button>
        </div>
      </form>
      {plan}
    </div>
  )
}
