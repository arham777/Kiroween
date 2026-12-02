'use client'
import {
  CircleNotchIcon,
  CubeIcon,
  FileCodeIcon,
  GitBranchIcon,
  GitPullRequestIcon,
  PlayCircleIcon,
  ShieldWarningIcon,
  XIcon,
} from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import { useActionState } from 'react'
import { Icon } from '@/components/ui/icon'
import { routes } from '@/lib/routes'
import { type StartRunState, startRun } from './actions'

const PLAN = [
  {
    glyph: GitBranchIcon,
    name: 'Ingestion',
    text: 'Clones the branch and learns your rules from README.md, CONTRIBUTING.md and .kiro/steering/.',
  },
  { glyph: ShieldWarningIcon, name: 'Detection', text: 'Runs Semgrep and Bandit across the code.' },
  {
    glyph: FileCodeIcon,
    name: 'Patches',
    text: 'Writes the smallest change that fixes each violation, most severe first.',
  },
  {
    glyph: CubeIcon,
    name: 'Sandbox',
    text: 'Tests every patch in a container with no network, running your own tests and linter. Two retries, then it stops.',
  },
  {
    glyph: GitPullRequestIcon,
    name: 'Pull request',
    text: 'Opens one pull request on a new guardian/ branch with every fix that passed. Nothing is merged for you.',
  },
]

function FieldMessage({ id, error, help }: { id: string; error?: string; help: string }) {
  return (
    <p className={error ? 'help error' : 'help'} id={id}>
      {error && <Icon glyph={XIcon} />}
      {error ?? help}
    </p>
  )
}

export function NewRunForm() {
  const [state, action, pending] = useActionState<StartRunState, FormData>(startRun, {})
  const errors = state.fieldErrors ?? {}
  return (
    <div className="setup">
      <form className="run-form" action={action} noValidate>
        {state.message && (
          <p className="help error" role="alert">
            <Icon glyph={XIcon} />
            {state.message}
          </p>
        )}
        <div className="field">
          <label htmlFor="f-repo">Repository</label>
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
          <FieldMessage
            id="f-repo-msg"
            error={errors.repo}
            help="Any repository the saved token can read."
          />
        </div>
        <div className="field">
          <label htmlFor="f-branch">Branch</label>
          <input
            className="input code-input"
            id="f-branch"
            name="branch"
            type="text"
            autoComplete="off"
            spellCheck={false}
            defaultValue={state.values?.branch ?? 'main'}
            aria-invalid={Boolean(errors.branch)}
            aria-describedby="f-branch-msg"
          />
          <FieldMessage
            id="f-branch-msg"
            error={errors.branch}
            help="Guardian reads this branch and opens its pull request against it."
          />
        </div>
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
    </div>
  )
}
