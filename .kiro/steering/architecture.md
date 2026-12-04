---
inclusion: always
---
# Architecture Rules

The short, always-loaded version of [design.md](../specs/guardian-core/design.md). Read design.md before changing the pipeline, the schema, or a server action.

## 1. Stack

- **`web/` (Vercel):** Next.js App Router, full stack. TypeScript strict, Tailwind v4, Geist, Phosphor icons, next-themes. Drizzle ORM + drizzle-kit (schema of record), zod for action input. pnpm only.
- **`worker/` (Oracle Always Free ARM VM):** Python 3.12, uv, psycopg 3 (async, plain SQL), pydantic-settings, `openai` SDK for a chain of free providers (OpenRouter → Groq → AI Studio), fastembed (local embeddings), Tree-sitter, Semgrep, Bandit, Docker SDK, `git` CLI + httpx. Reachable only through Tailscale Funnel at `POST /wake`.
- **Database:** Neon Free, Postgres 17 + pgvector. The only state store, the job queue and the live log.
- **Budget:** free tiers only. No paid plans or credits.
- No FastAPI, no Redis, no LangChain/LangGraph. Model ids live only in env.

## 2. Layers (strictly enforced)

**web:** `app → features → db | lib | components/ui`

- `app/`: thin routes. The only route handler is the SSE stream `app/api/runs/[id]/events`.
- `features/<name>/`: `queries.ts` (server-only reads), `actions.ts` (`'use server'`, zod-validated writes), its components. Features NEVER import each other.
- Only `queries.ts`, `actions.ts` and the events route import `db/`. Files that touch the DB import `server-only`.
- Sign-in is the one shared exception: `lib/session.ts` reads the session (`currentUser`, `requireUser`), and every feature's queries and actions call it to scope their reads and writes to the signed-in user. `features/github/sign-in.ts` and `connection.ts` save users and installations only from the OAuth callback route.
- `components/ui/`: primitives; no data, no business rules.

**worker:** `main → pipeline → agents | code_intel | sandbox | github → core`

- `pipeline/`: the domain. Owns every DB write, every status change (`set_status` is the only writer), retries and policy.
- `agents/`, `code_intel/`, `sandbox/`, `github/`: mechanics. Arguments in, frozen dataclass / Pydantic result out. NEVER touch the DB, NEVER import each other.
- `core/`: settings, db pool, llm client, crypto, enums, logging. Anything shared lives here.

## 3. The contract between web and worker

- They share Postgres. The only call between them is the doorbell: `web` sends an empty, secret-authenticated `POST /wake` after queuing a run. It carries no data and is safe to repeat.
- `web/src/db/schema.ts` owns the schema; migrations come from drizzle-kit. The worker NEVER creates or alters tables.
- `web` inserts runs as `queued`; the worker claims them with `FOR UPDATE SKIP LOCKED` on a ring, on startup, and hourly. It never polls continuously (Neon must be able to sleep).
- Worker enums in `core/enums.py` mirror the DB enums and are tested against them.
- Token crypto is AES-256-GCM with the shared `TOKEN_ENCRYPTION_KEY`, the same format on both sides (design.md §2.4).

## 4. Security and secrets

- Config only through `web/src/lib/env.ts` and `worker/app/core/settings.py`. NEVER read `process.env` / `os.environ` elsewhere, NEVER hardcode keys, tokens or URLs.
- The GitHub token is stored encrypted, passed to git through `GIT_ASKPASS`, and never logged, sent to the browser, written into `.git/config`, or copied into the sandbox.
- Repository content is untrusted: it reaches an LLM only as data; LLM output reaches code only as search/replace edits checked against `allowed_paths`, then verified in a no-network sandbox.

## 5. Patches

- Fixes change only the lines needed, in the violation's file and its tests. No unrelated reformatting.
- No fix reaches a pull request without passing its sandbox run.

## 6. Hackathon and repo compliance

- NEVER add `.kiro/` to `.gitignore`. Specs, steering and hooks stay committed.
- Every worker module in `pipeline/`, `agents/`, `code_intel/`, `sandbox/`, `github/` has pytest tests under `worker/tests/`.
- Test locally (`docker compose up` + `pnpm run dev`) before any deploy.
