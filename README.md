# Guardian

Guardian connects to a GitHub repository, learns the repository's own rules, finds code that breaks them, writes the smallest fix, proves each fix in a sealed Docker container with no network, and opens one pull request with every fix that passed.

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

## Checks

```bash
cd web && pnpm run typecheck && pnpm run lint && pnpm test
cd worker && uv run mypy app && uv run ruff check && uv run pytest
```

## How Kiro was used

Specs (`.kiro/specs/guardian-core/`: requirements, design, tasks) and steering (`.kiro/steering/`: architecture, coding standards, UI design system) were written first and drive every file. Claude Code implemented tasks against them. See the Devpost write-up for details.

## License

MIT
