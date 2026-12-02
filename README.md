# Guardian

Guardian connects to a GitHub repository, learns the repository's own rules, finds code that breaks them, writes the smallest fix, runs the repository's tests and a re-scan on each fix in a Docker container with no network, and opens one pull request with every fix that passed.

Built for Kiroween 2026 (Frankenstein track): deterministic static analysis (Semgrep, Bandit) + LLM agents + Docker sandbox verification + GitHub automation.

## How it works

```
web/      Next.js (Vercel): screens, server actions, live log stream (SSE)
worker/   Python: clone → learn rules → scan → fix → verify in sandbox → push + PR
Postgres  the only link between them (Neon); web rings the worker with POST /wake
```

Full design: [.kiro/specs/guardian-core/design.md](.kiro/specs/guardian-core/design.md). Requirements, tasks and steering live in [.kiro/](.kiro/).

## Run it locally

Needs Node 22+, pnpm, Python 3.12, uv and Docker.

```bash
cp worker/.env.example worker/.env      # fill GITHUB_TOKEN, WORKER_WAKE_SECRET and at least one LLM key
cp web/.env.example web/.env.local      # same token and secret, DATABASE_URL to localhost:5432
docker compose --profile local up -d    # Postgres + worker
cd web && pnpm install && DATABASE_URL=postgresql://guardian:guardian@localhost:5432/guardian pnpm run db:migrate
pnpm run dev                            # http://localhost:3000
```

Every model provider is a free tier (OpenRouter `:free`, Groq, Google AI Studio), tried in order.

## Connect GitHub

Guardian works through a GitHub App. On **New run**, choose **Connect GitHub**, pick the repositories it may fix, and the pull requests come from the app's bot account. Tokens are one-hour installation tokens, kept only in memory and never written to the database. Without the app (`GITHUB_APP_*` empty), a local `GITHUB_TOKEN` is used for your own repositories.

## Sandbox modes

- `SANDBOX_MODE=docker` (default, used live): each fix is tested in a container with `network_mode="none"` and CPU, memory and time limits.
- `SANDBOX_MODE=local`: the same checks in a local venv, without Docker. Not sealed: use it only on your own test repositories.

## Report

Each run has a **Report** button on its page. It shows the findings, the fixes that passed, what was skipped and why, and downloads the same report as a PDF.

## Checks

```bash
cd web && pnpm run typecheck && pnpm run lint && pnpm test
cd worker && uv run mypy app && uv run ruff check && uv run pytest
```

## How Kiro was used

Specs (`.kiro/specs/guardian-core/`: requirements, design, tasks) and steering (`.kiro/steering/`: architecture, coding standards, UI design system) were written first and drive every file. Claude Code implemented tasks against them. See the Devpost write-up for details.

## License

MIT
