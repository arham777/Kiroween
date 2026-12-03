---
inclusion: always
---
# Coding Standards

How code is written in this repo. Applies to every file, by every author: human, Kiro, Claude Code, Codex. A **MUST/NEVER** is not debated in review; a **SHOULD** needs a one-line reason in the PR to break.

Where things go: [architecture.md](architecture.md). How screens look: [ui-design.md](ui-design.md). What the system does: [design.md](../specs/guardian-core/design.md).

---

## 1. The ladder (before writing anything)

The best code is the code never written. Stop at the first rung that holds:

1. **Does it need to exist?** If the need is speculative, skip it and say so in one line.
2. **Does the standard library do it?** Use it.
3. **Does the platform do it?** A DB constraint over app code, CSS over JS, `<input type="date">` over a picker, native `EventSource` over a socket lib, OpenRouter's `models` fallback over our own.
4. **Does an installed dependency do it?** Use it. NEVER add a dependency for what a few lines can do.
5. **Can it be one line?** One line.
6. **Only then** write the minimum code that works.

---

## 2. Rules for all code

**Shape**
- MUST: one responsibility per file. A file over ~200 lines SHOULD be split along a real seam, not into arbitrary pieces.
- NEVER add an abstraction nobody asked for: no interface with one implementation, no factory for one product, no config for a value that never changes, no scaffolding "for later".
- A seam (abstract interface + swappable adapter) exists only where two adapters really exist. In this repo that is the LLM client, the sandbox and GitHub (real + test fake). Nowhere else.
- Modules SHOULD be deep: a small interface (one to three functions) hiding real work. If deleting a module just moves its code into its callers unchanged, it was a pass-through; delete it.
- Extract shared code at the **second** caller, not the first. Repetition of logic or values across two places MUST be consolidated (DRY): every route, API path, constant, colour and limit is declared once.

**Flow**
- MUST: async/await, never callbacks. Early returns over nested conditions.
- MUST: functions take what they need as arguments and return a result. Mechanics modules NEVER reach into the DB or global state (see architecture.md).
- Boring over clever. If it needs a comment to decode, rewrite it.

**Errors**
- NEVER swallow an exception. `except: pass`, empty `catch {}` and `.catch(() => {})` are banned.
- Catch only to (a) translate into a named domain error, (b) record it, or (c) return a structured result. Then re-raise or return.
- Expected outcomes are results, not exceptions: a failing test in the sandbox is `VerifyResult(ok=False)`, not a raise.
- User-facing error text is one plain sentence saying what happened and what to do (ui-design §13). Stack traces go to logs only.

**Names**
- Names say intent: `verified_fixes`, `open_pull_request`, `isRunTerminal`. NEVER `data`, `info`, `item`, `handle`, `util`, `helper`, `manager`, `tmp`, `res2`.
- Booleans read as questions: `is_`, `has_`, `can_`, `should_`.
- Files are named for what they hold: `pipeline.py`, `run-status-badge.tsx`, not `utils.py` or `common.ts`.

**Comments**
- Comments explain *why*, never *what*.
- A deliberate simplification is marked so it reads as intent, with its limit and upgrade path:
  `# ponytail: 1 s DB poll per stream, Redis pub/sub past ~50 viewers`

**Never simplify away:** input validation at trust boundaries, error handling that prevents data loss, security measures, accessibility basics, anything a requirement names.

---

## 3. Python (`worker/`)

- Python 3.12, dependencies with `uv` (`uv add`, `uv run`). Lockfile committed.
- **Format and lint:** `ruff format` + `ruff check` (rules `E,F,I,B,UP,SIM,S,ASYNC,RUF`). **Types:** `mypy --strict` on `app/`.
- Every function signature is fully typed. No `Any` except at a JSON boundary, and then narrowed immediately.
- Data crossing a module boundary is a Pydantic model (API, LLM output) or a frozen `@dataclass(slots=True)` (internal results). NEVER a bare `dict` passed between modules.
- Configuration: only through `core/settings.py`. NEVER `os.environ` / `os.getenv` anywhere else.
- DB: `psycopg` 3 async with plain SQL, only inside `pipeline/`. Bound parameters always; NEVER build SQL with f-strings. NEVER create or alter tables: the schema belongs to `web/src/db/schema.ts`.
- Rows come back as frozen dataclasses (`row_factory=class_row`). Status values come from `core/enums.py`, never string literals.
- Subprocesses: argument lists only, NEVER `shell=True`. Always a timeout.
- HTTP: `httpx.AsyncClient` with an explicit timeout. LLM: only through `core/llm.py`.
- Logging: `structlog`, JSON, `run_id` bound. NEVER `print`. NEVER log a token, key or the full LLM prompt at info level.
- Prompts live in `agents/prompts/*.md`, never inline strings in code.
- `main.py` only claims runs and calls `run_pipeline`. All policy lives in `pipeline/`.

## 4. TypeScript and Next.js (`web/`)

- TypeScript `strict: true`, plus `noUncheckedIndexedAccess`. NEVER `any`; `unknown` + a narrowing check at boundaries.
- Package manager is **pnpm only**. NEVER npm, npx, yarn or bun. `pnpm exec` for one-off tools.
- **Format and lint:** Biome (`pnpm run lint`, `pnpm run format`). **Types:** `pnpm run typecheck` (`tsc --noEmit`).
- Server components by default. `'use client'` only on the leaf that needs state, effects or browser APIs.
- DB types come from the Drizzle schema (`typeof runs.$inferSelect`). NEVER hand-write a type that mirrors a table.
- Reads live in `features/<name>/queries.ts`, writes in `features/<name>/actions.ts` (`'use server'`). Both import `server-only`. Every action parses its input with zod and returns `{ ok: true, … } | { ok: false, fieldErrors | message }`; it never throws for expected failures.
- Schema changes: edit `src/db/schema.ts`, run `pnpm run db:generate`, commit the SQL migration with the change.
- Env only through `src/lib/env.ts`.
- Every route path comes from `lib/routes.ts`. No string URLs in components.
- Features (`features/*`) NEVER import from each other. Shared code goes to `lib/` or `components/ui/`.
- `components/ui/` primitives take props and render. They NEVER fetch, read routes, or hold business rules.
- All overlays (dialog, sheet, palette, popover) open through the single `OverlayProvider` at the root. NEVER local `isOpen` state for a modal. Every modal traps focus, closes on Escape and on scrim click, and has an accessible title.
- Styling: Tailwind classes mapped to the design tokens only. NEVER a raw hex, a `dark:` override, an arbitrary `[#…]` colour, or a border used to separate containers (ui-design §8).
- Icons: `@phosphor-icons/react`, regular at rest, fill on hover/active (ui-design §9). Icon-only buttons MUST have `aria-label`.
- Keys in lists are stable ids, never array indexes.

## 5. Tests

- Worker: every module in `pipeline/`, `agents/`, `code_intel/`, `sandbox/`, `github/` has a matching `worker/tests/<same path>/test_<module>.py`. Hackathon rule, not optional.
- Worker DB tests apply `web/src/db/migrations/*.sql` to a real `guardian_test` database.
- Test through the module's interface. Fakes only at the three seams (`FakeLLM`, `FakeSandbox`, `FakeGitHub`). NEVER mock a private function.
- Real Postgres for DB tests. NEVER SQLite as a stand-in.
- Each test name states the behaviour: `test_fix_stops_after_configured_retries`, not `test_fix_2`.
- Web: `vitest` for logic in `lib/` and for each action's zod schema. Components do not get snapshot tests.
- Trivial one-liners need no test. Every branch, loop, parser, money or security path gets at least one.

## 6. Commands

| Task | Worker (`/worker`) | Web (`/web`) |
| --- | --- | --- |
| Install | `uv sync` | `pnpm install` |
| Run | `docker compose up` (root: db + worker) | `pnpm run dev` |
| Typecheck | `uv run mypy app` | `pnpm run typecheck` |
| Lint / format | `uv run ruff check --fix && uv run ruff format` | `pnpm run lint` · `pnpm run format` |
| Test | `uv run pytest` (`-m "not docker"` without Docker) | `pnpm test` |
| Schema change | (never) | `pnpm run db:generate` · `pnpm run db:migrate` |

**Done means:** typecheck, lint and the touched module's tests pass. NEVER run a production build just to find errors; build only when asked.

## 7. Git and pull requests

- One working branch, `arham/dev`, for all work; never create other branches. Merge to `main` by PR from `arham/dev`, never by pushing to `main`.
- Commits: Conventional Commits (`feat: add sandbox verify`), imperative, one logical change each.
- Commit as yourself: your own GitHub account and email. NEVER a shared account or a `git -c user.name=` override.
- NEVER commit `.env`, keys or tokens. `.env.example` lists every variable with a safe placeholder.
- NEVER add `.kiro/` to `.gitignore` (hackathon disqualification).
- A PR states which task in `tasks.md` it closes, and lists any SHOULD it breaks with the reason.

## 8. Review checklist

A reviewer (human or `/code-review`) checks, in order:

1. Does each new file, function and dependency pass the ladder (§1)?
2. Imports follow the layer rule (architecture.md); no feature-to-feature imports.
3. No swallowed errors; expected failures are results.
4. No hardcoded secret, URL, colour or repeated constant.
5. Types are strict; no `any` / untyped `def`.
6. Tests exist for the module and go through its interface.
7. Matches design.md (the requirement and correctness property it touches) and, for UI, ui-design.md §16.
