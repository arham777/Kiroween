# Guardian

Guardian connects to a GitHub repository, learns the repository's own rules, finds code that breaks them, writes the smallest fix, runs the repository's tests and a re-scan on each fix, and opens one pull request with every fix that passed. Nothing is merged for you.

Built for Kiroween 2026 (Frankenstein track): deterministic static analysis (Semgrep, Bandit) + LLM agents + sandboxed verification + GitHub automation, stitched into one pipeline.

**Live:** https://kiroween-phi.vercel.app

## Try it

1. Open https://kiroween-phi.vercel.app and choose **Sign in with GitHub**.
2. Copy the sample project to your own account: [arham777/guardian-demo](https://github.com/arham777/guardian-demo) is a template (**Use this template**), a small Python project with planted security bugs (shell injection, SQL injection, a hardcoded password). The **New run** screen links to it too.
3. On **New run**, choose **Connect GitHub**, let the app access your copy, pick it, keep `main` and choose **Start run**.
4. Watch the run page: ingestion, detection, patches, sandbox and pull request fill in live, with the agent log underneath. A run on the sample takes about 3–6 minutes.
5. When it finishes, open the pull request on GitHub, or choose **View report** and **Download PDF** for the full security report.

You can use any Python repository you own the same way. Runs and repositories are private to the signed-in GitHub user.

## How it works

```
web/      Next.js 16 on Vercel: screens, server actions, live log stream (SSE), PDF report
worker/   Python on an Oracle Cloud VM: clone → learn rules → scan → fix → verify → push + PR
Postgres  Neon; the only link between them. web rings the worker with POST /wake (Tailscale Funnel)
```

1. **Ingest.** Shallow clone of the branch. One model call reads README.md, CONTRIBUTING.md and `.kiro/steering/` and turns them into rules, each with its source.
2. **Detect.** Semgrep (OWASP Top 10 and secrets rules) and Bandit, normalised into one list with CWE, file, line and severity.
3. **Patch.** For each violation, most severe first, the fixer model gets the file, the files that import it and the repository's rules, and returns search/replace edits limited to that file and its tests.
4. **Verify.** The repository's own tests and linter run on the patched code, then the same scanner re-checks the file and must stop reporting the problem. Fixes that hide a finding (for example with `# nosec`) are rejected. Up to two retries, with the failure fed back to the fixer.
5. **Pull request.** One branch `guardian/…`, one commit per verified fix, one pull request.

Full design: [.kiro/specs/guardian-core/design.md](.kiro/specs/guardian-core/design.md).

## Deployment (all free tiers)

| Part | Where |
| --- | --- |
| Web | Vercel Hobby, root `web/` |
| Database | Neon Postgres (pooled URL for web, direct URL for the worker) |
| Worker | Oracle Cloud Always Free VM (Ubuntu 24.04), systemd service, reached through Tailscale Funnel with no open ports |
| Models | A chain of free providers (OpenRouter `:free`, Groq, Google AI Studio), tried in order |

## Run it locally

Needs Node 22+, pnpm, Python 3.12, uv and Docker.

```bash
cp worker/.env.example worker/.env      # fill GITHUB_TOKEN, WORKER_WAKE_SECRET and at least one LLM key
cp web/.env.example web/.env.local      # same token and secret, DATABASE_URL to localhost:5432
docker compose --profile local up -d    # Postgres + worker
cd web && pnpm install && DATABASE_URL=postgresql://guardian:guardian@localhost:5432/guardian pnpm run db:migrate
pnpm run dev                            # http://localhost:3000
```

## Connect GitHub

Guardian works through a GitHub App. On **New run**, choose **Connect GitHub**, pick the repositories it may fix, and the pull requests come from the app's bot account. Tokens are one-hour installation tokens, kept only in memory and never written to the database. Without the app (`GITHUB_APP_*` empty), a local `GITHUB_TOKEN` is used for your own repositories.

## Sandbox modes

- `SANDBOX_MODE=docker`: each fix is tested in a container with `network_mode="none"` and CPU, memory and time limits. Needs a machine with Docker and enough memory.
- `SANDBOX_MODE=local`: the same checks in a local virtual environment, without Docker. Not sealed, so only for repositories you trust. **The live worker uses this mode**, because the free 1 GB Oracle VM cannot run Docker builds; every report says which mode verified it.

## Report

Each run has a **View report** button. It shows the findings, the fixes that passed, what was skipped and why, the repository rules that were checked, and downloads the same report as a PDF.

## Checks

```bash
cd web && pnpm run typecheck && pnpm run lint && pnpm test
cd worker && uv run mypy app && uv run ruff check && uv run pytest
```

## How Kiro was used

- **Specs** ([.kiro/specs/guardian-core/](.kiro/specs/guardian-core/)): requirements in EARS form (R1–R5), the system design with correctness properties, and the task list, written first. Every feature started from a task there.
- **Steering** ([.kiro/steering/](.kiro/steering/)): architecture rules (layers, what may import what), coding standards, and the UI design system. Every file in `web/` and `worker/` follows them.
- **Hooks** ([.kiro/hooks/](.kiro/hooks/)): typecheck on every save of a web file and the worker's tests on every save of a worker file, so code from any tool is checked against the spec straight away.

Third-party tools: Claude Code implemented tasks against the Kiro specs and steering.

## License

MIT
