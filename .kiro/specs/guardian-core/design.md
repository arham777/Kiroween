# Guardian System Design

**Version:** 2.1 · **Updated:** 2026-11-20 · **Status:** Ready for tasks
**Implements:** [requirements.md](requirements.md) (R1–R5)
**Visual rules:** [ui-design.md](../../steering/ui-design.md) · **Code rules:** [coding-standards.md](../../steering/coding-standards.md) · **Short rules:** [architecture.md](../../steering/architecture.md)

The technical design: what runs where, what each module promises, what is stored, and how failure behaves. Rules are written **MUST / SHOULD / NEVER**. Every shortcut taken on purpose is marked **Ceiling**, with the point at which to upgrade it.

**Budget rule: everything runs on free tiers.** No paid plan, no paid credits. When a free limit is hit, the answer is another free provider or a design change, never a card.

---

## 1. Overview

Guardian takes a GitHub repository and a branch, learns that repository's own rules, finds the code that breaks them, writes the smallest fix, proves each fix in a sealed Docker container, and opens one pull request containing every fix that passed.

**Two programs, one database, one doorbell.**

- **`web/`**: Next.js, full stack, on Vercel Hobby. Every screen, every user action, the database schema, the live log stream.
- **`worker/`**: Python, on an Oracle Cloud Always Free VM. Only the repo work: clone, parse, scan, ask the models, patch, run the sandbox, push, open the PR.
- **Postgres (Neon free) is the contract.** `web` inserts a run as `queued`; the worker claims it, writes progress back as rows, and `web` reads those rows.
- **The doorbell.** After inserting a run, `web` sends an empty `POST /wake` to the worker. It carries no data; it only means "look at the queue now". The worker never polls all day, so Neon can scale to zero when nobody is using Guardian.

**Design stance (ponytail):** the pipeline is a straight line with one retry loop, built as plain async Python, not an agent framework. Postgres is also the job queue, so there is no Redis, no API between the programs beyond the doorbell, and no message format to keep in sync.

| Requirement | Where it lives |
| --- | --- |
| R1 Ingestion and rule learning | `worker/app/code_intel/` (clone, chunk), `agents/rules.py`, `pipeline/index.py` (local embeddings) |
| R2 Detection | `code_intel/scanners.py` (Semgrep, Bandit), `agents/architect.py` (layer rules) |
| R3 Patch generation | `agents/fixer.py` with context from `pipeline/index.py` |
| R4 Sandbox verification | `worker/app/sandbox/` |
| R5 PR and live dashboard | `worker/app/github/`, `web/src/app/api/runs/[id]/events/route.ts`, `web/src/features/` |

---

## 2. Architecture

### 2.1 Runtime

```mermaid
flowchart LR
  B[Browser] -->|HTTPS| W["web: Next.js on Vercel<br/>pages, server actions, SSE route"]
  W <-->|SQL, TLS, pooled| P[("Neon Postgres + pgvector<br/>free, scales to zero")]
  W -->|check access, open PR| G[GitHub]
  W -->|POST /wake + secret| F[Tailscale Funnel<br/>HTTPS, no open ports]
  subgraph VM [Oracle Cloud Free VM, ARM]
    F --> K[worker: Python]
    K -->|docker.sock| D["Sandbox containers<br/>network: none"]
    E[fastembed<br/>local embeddings] --- K
  end
  K <-->|claim runs, write rows| P
  K -->|chat completions| O["Free LLM chain<br/>OpenRouter → Groq → AI Studio"]
  K -->|clone, push, open PR| G
```

| Process | Does | Never does |
| --- | --- | --- |
| `web` | Renders screens; reads Postgres in server components; writes through server actions; streams a run's events; rings the doorbell; checks repo access and opens a PR on request | Calls an LLM, Docker, or `git` |
| `worker` | Answers `POST /wake`, claims queued runs one at a time, runs the pipeline | Serves the browser or any data over HTTP |
| Neon | The only state store, the job queue, and the live log | |

- The browser talks only to `web`. Database credentials never reach the browser: every query runs in a server component, a server action or the events route, in files that import `server-only`.
- The VM has **no open inbound ports**. Tailscale Funnel gives the worker a fixed public HTTPS address (`https://guardian-worker.<tailnet>.ts.net`) for `/wake` only; SSH goes over the tailnet.
- **Ceiling:** one worker, one run at a time. Free LLM limits and one VM set the pace. A second worker needs heartbeats on claimed runs (§3.5).

### 2.2 Folder layout

```
web/                          Next.js App Router (Vercel)
  src/app/                    routes only: page.tsx, layout.tsx, loading/error; app/api/runs/[id]/events/route.ts
  src/features/<name>/        runs, violations, pulls, rules, settings, palette
    queries.ts                server-only reads (Drizzle)
    actions.ts                'use server' mutations (zod-validated)
    *.tsx                     the feature's components
  src/components/ui/          primitives: no data, no business rules
  src/db/                     schema.ts (the schema of record), client.ts, migrations/
  src/lib/                    env.ts, routes.ts, github.ts, worker.ts (doorbell), crypto.ts, format.ts
  src/providers/              theme + overlay providers, mounted once in the root layout

worker/                       Python (Oracle VM)
  app/main.py                 /wake endpoint + drain loop: claim queued runs until none are left
  app/pipeline/               domain: run_pipeline, set_status, events, violations, rules, index, patches, pull_requests
  app/agents/                 mechanics: one LLM task each (rules, architect, fixer) + prompts/
  app/code_intel/             mechanics: clone, Tree-sitter chunking, Semgrep/Bandit, apply edits
  app/sandbox/                mechanics: prepare image, verify a patch, discard
  app/github/                 mechanics: push a branch, open a PR
  app/core/                   settings, db (psycopg pool), llm chain, embedder, crypto, enums, logging
  tests/

docker-compose.yml            local: postgres (pgvector) + worker · VM: worker only (DATABASE_URL points at Neon)
```

### 2.3 Layer rules

**web:** `app → features → db | lib | components/ui`

- `app/` routes are thin: they call a feature's query and render the feature's component.
- Features NEVER import from another feature. Shared code moves to `lib/` or `components/ui/`.
- Only `features/*/queries.ts`, `features/*/actions.ts` and the events route import `db/`.
- Every route path is declared once in `lib/routes.ts`.

**worker:** `main → pipeline → agents | code_intel | sandbox | github → core`

- `pipeline/` orchestrates (code-structure "actions"): it owns every DB write, every status transition, and every policy decision (retry count, which severities to fix, when to open the PR).
- Mechanics modules NEVER touch the DB and NEVER import each other. Inputs arrive as arguments; results leave as frozen dataclasses or Pydantic models.
- Anything two modules both need lives in `core/`.

### 2.4 The shared contract

Two languages use the same tables, so the contract has exactly one owner:

- **The schema of record is `web/src/db/schema.ts` (Drizzle).** Migrations are generated by `drizzle-kit` into `web/src/db/migrations/*.sql`. The worker NEVER creates or alters tables.
- The worker uses plain SQL with bound parameters through `psycopg` 3 (async). It does not re-declare the schema in an ORM.
- Status values are Postgres enums. The worker mirrors them in `core/enums.py`, and a worker test compares each to `enum_range()` from the database, so drift fails the tests.
- The GitHub token is written by `web` and read by both. Both use **AES-256-GCM** with the same 32-byte `TOKEN_ENCRYPTION_KEY`; stored value = base64(`nonce(12) ‖ ciphertext ‖ tag(16)`). `web/src/lib/crypto.ts` (Node `crypto`) and `worker/app/core/crypto.py` (`cryptography` AESGCM) each have a test that decrypts a fixture the other produced.
- **The doorbell** is `POST /wake` with header `Authorization: Bearer <WORKER_WAKE_SECRET>`, empty body, answered `202` immediately. Wrong or missing secret → `401`. It is safe to ring any number of times.

---

## 3. The pipeline

### 3.1 Run state machine

```mermaid
stateDiagram-v2
  [*] --> queued: web inserts + rings
  queued --> running: worker claims
  running --> clean: 0 violations
  running --> unfixed: ≥1 violation, 0 fixes passed
  running --> ready: ≥1 fix passed, branch pushed, auto-open off
  running --> review: ≥1 fix passed, PR opened
  ready --> review: user opens PR (web)
  review --> merged: PR merged on GitHub
  review --> closed: PR closed unmerged
  running --> error: a stage failed
```

`run.stage` records where a running run is: `ingest → detect → fix → pr`. Terminal: `clean`, `unfixed`, `merged`, `closed`, `error`.

- In the worker, statuses change only through `pipeline/runs.py::set_status`, which writes the matching event row in the same transaction.
- In `web`, only three transitions happen, each in one action: insert `queued` (`startRun`), `ready → review` (`openPullRequest`), `review → merged | closed` (`refreshPullRequests`, on the Pull requests page).

> UI note: `ready`, `unfixed` and `closed` are new to the reference screens; [ui-design.md](../../steering/ui-design.md) §11.3 needs a label for each before the Runs list is built.

### 3.2 Violation state machine

`queued → patching → testing → verified | failed`, plus `skipped` for severities switched off in Settings (listed, never patched). `testing → patching` is the retry edge.

### 3.3 The flow

`pipeline/run.py::run_pipeline(run)` is the whole orchestration and reads like the product description:

```python
async def run_pipeline(run: Run) -> None:
    settings = await settings_repo.load()
    token = crypto.decrypt(settings.github_token_enc)
    checkout = image = None
    try:
        checkout = await code_intel.clone(run.repo, run.branch, token)  # shallow, token via GIT_ASKPASS
        chunks = code_intel.chunk(checkout)                             # Tree-sitter, by symbol
        await index.store(run, chunks)                                  # embeds only unseen content hashes, locally
        learned = await agents.rules.learn(code_intel.rule_docs(checkout))
        rules = await rules.merge(run.repo_id, learned)                 # keeps user toggles + custom rules

        await runs.set_stage(run, "detect")
        findings = code_intel.scan(checkout, rules) + await agents.architect.check(checkout, rules)
        found = await violations.record(run, findings, settings.severities)

        await runs.set_stage(run, "fix")
        image = await sandbox.prepare(checkout)                         # deps installed with network, once
        for v in by_severity(found.fixable):
            await fix_one(run, v, checkout, image, settings.retries)

        await runs.set_stage(run, "pr")
        await pull_requests.finish(run, checkout, token, settings.auto_open_pr)  # clean/unfixed/ready/review
    except Exception as exc:
        await runs.fail(run, exc)                                       # status=error, one human sentence
        raise
    finally:
        if image: await sandbox.discard(image)
        if checkout: code_intel.discard(checkout)
```

`fix_one` is the retry loop from R4.2:

```python
async def fix_one(run, v, checkout, image, retries):
    last_error = None
    for attempt in range(retries + 1):
        await violations.set_status(v, "patching")
        context = await index.related(run, v)                     # pgvector neighbours + callers
        proposal = await agents.fixer.propose(v, context, last_error)
        patch = code_intel.apply_edits(checkout, proposal.edits, allowed=v.allowed_paths)
        await violations.set_status(v, "testing")
        result = await sandbox.verify(image, patch.files)
        await patches.record(v, attempt, patch, result)
        if result.ok:
            code_intel.keep(checkout, patch)                      # later fixes build on this one
            return await violations.set_status(v, "verified")
        code_intel.revert(checkout, patch)
        last_error = result.output_tail
    await violations.set_status(v, "failed")
```

**Why fixes run in sequence:** each sandbox run tests the base branch plus every fix already verified plus the new one, so the final PR is known to pass as a whole. **Ceiling:** a run takes the sum of its fixes; parallelise only with per-fix worktrees and a final combined verify.

### 3.4 Stage details

**Ingest (R1).**
- `git clone --depth 1 --branch <branch>`; the token goes through `GIT_ASKPASS`, NEVER in the URL (a URL token lands in `.git/config`, which would reach the sandbox).
- Repo limits, checked first: 3,000 source files, 50 MB. Constants in `core/limits.py`, not settings.
- Tree-sitter (`tree-sitter-language-pack`) splits files into chunks at top-level functions and classes; files with no symbols become one chunk. v1 parses Python, TypeScript and JavaScript; other files get Semgrep only.
- **Embeddings are computed on the VM** with `fastembed` and `jinaai/jina-embeddings-v2-base-code` (768 dimensions, trained on code, ONNX on CPU, runs on ARM). No API, no rate limit, no code leaves the VM for indexing. The model downloads once into a Docker volume.
- Chunks are keyed by `sha256(content)`. `index.store` embeds only hashes not already stored, so the second run of a repo embeds only what changed.
- Rule docs read: `README.md`, `CONTRIBUTING.md`, `.cursorrules`, `.kiro/steering/*.md`, `AGENTS.md`, `CLAUDE.md`. Each learned rule keeps its source file, line and exact quote (shown on the Rules screen).

**Detect (R2).**
- Semgrep (`p/default` plus rules generated for `checker: semgrep`) and Bandit on Python, run in the worker against the checkout, never in the sandbox.
- `agents.architect.check` handles `checker: layer` rules. It receives only the files under the folders a rule names, batched up to `ARCHITECT_BATCH_TOKENS` (30k; constant) per call, so detection is a handful of calls, not one per file.
- Every finding has the R2.2 shape: `file_path, line_start, line_end, severity, rule_id, explanation`. A finding pointing at a missing file or line is dropped and logged.
- `fingerprint = sha256(rule_id, file_path, normalised snippet)`. "First seen in run #N" is a query on the fingerprint, not a stored column.

**Fix (R3).**
- `index.related` returns the violation's own chunk, its 6 nearest chunks by cosine distance, and chunks that mention the violating symbol (callers). **Ceiling:** callers are a name match, not a reference graph; upgrade to Tree-sitter reference queries if fixes miss callers.
- The fixer returns **search/replace edits** `[{path, find, replace}]`, `find` matching exactly once. LLM-written diffs get line numbers wrong; exact matches fail loudly instead. The unified diff (R3.1) is then made by `git diff`.
- `allowed_paths` = the violation's file plus test files that import it. An edit outside that set is rejected before the sandbox (R3.2) and counts as a failed attempt.

**PR (R5.1).** `pull_requests.finish` commits each verified fix as its own commit (one per violation, so a reviewer can drop one), pushes `guardian/run-<id>`, and writes `pr_title` and `pr_body` to the run: each fix's violation, root cause and sandbox result. With auto-open on, it opens the PR now (`review`); off, it stops at `ready`, and the **Open pull request** button in `web` posts the stored title and body. The body is composed once, in the worker. Merge and close are read back from GitHub when the Pull requests page loads (`fetch` with `next: { revalidate: 60 }`). **Skipped:** webhooks; add them if polling feels slow.

### 3.5 Claiming work (queue + doorbell)

```sql
UPDATE runs SET status = 'running', stage = 'ingest', started_at = now()
WHERE id = (SELECT id FROM runs WHERE status = 'queued'
            ORDER BY id FOR UPDATE SKIP LOCKED LIMIT 1)
RETURNING *;
```

- `POST /wake` answers `202` at once and sets an in-memory event. The drain loop wakes, runs the claim above until it returns no row (running each claimed run to the end), then sleeps again. Rings during a drain are absorbed: the loop checks the queue once more before sleeping.
- The worker also drains **once on startup** and **once an hour** (`SWEEP_INTERVAL`), so a doorbell lost while the worker was down is picked up without anyone noticing. Hourly costs Neon about 15 compute-hours a month.
- On startup the worker first marks any `running` run as `error` ("Interrupted by a restart"); with one worker, a `running` row at startup can only be an orphan.
- `web` rings in `startRun`, and again when someone opens a run that has been `queued` for over 30 s. A failed ring is logged, never shown as an error: the run is safely queued either way.
- A partial unique index allows one active run per repo: `UNIQUE (repo_id) WHERE status IN ('queued','running')`. `startRun` turns the violation into a form message.
- **Ceiling:** one worker. For more, add `claimed_at` + a heartbeat and reclaim stale rows.

---

## 4. Interfaces

### 4.1 Worker modules

Each mechanics module is **deep**: one to three functions, everything else private. The three ★ seams have two adapters (real + test fake) and are the only abstract interfaces in the worker.

| Module | Interface | Errors it raises |
| --- | --- | --- |
| ★ `core/llm.py` | `complete(task, messages, schema) -> Model` | `LLMExhausted` when every provider in the chain refused |
| `core/embedder.py` | `embed(texts) -> list[vector]` (local fastembed) | |
| `agents/rules.py` | `learn(docs) -> list[LearnedRule]` | `LLMExhausted` |
| `agents/architect.py` | `check(checkout, rules) -> list[Finding]` | `LLMExhausted` |
| `agents/fixer.py` | `propose(violation, context, last_error) -> FixProposal` | `LLMExhausted` |
| `code_intel/` | `clone`, `chunk`, `rule_docs`, `scan`, `apply_edits`, `keep`, `revert`, `discard` | `CloneFailed`, `RepoTooLarge`, `EditRejected` |
| ★ `sandbox/` | `prepare(checkout) -> Image` · `verify(image, files) -> VerifyResult` · `discard(image)` | `SandboxUnavailable`; a failing test is a result, not an error |
| ★ `github/` | `push_branch(checkout, branch, token)` · `open_pr(repo, branch, title, body, token) -> Pr` | `GitHubAuthFailed`, `GitHubError` |

- Each agent has one prompt file (`agents/prompts/<name>.md`) and one Pydantic output schema, sent as `response_format: json_schema`. Invalid JSON counts as a failed call.
- **The free LLM chain.** `core/llm.py` is the `openai` SDK, one client per provider, all OpenAI-compatible. `LLM_CHAIN` lists `provider:model` entries in order. A call goes to the first entry; on 429, quota exhausted, context too long, or invalid JSON it moves to the next. The SDK's own `max_retries=2` covers transient 5xx. Base URLs are constants in `core/llm.py`:

  | Provider | Base URL | Free limits (check your console; they change) |
  | --- | --- | --- |
  | `openrouter` | `https://openrouter.ai/api/v1` | `:free` models, 20/min, 50/day without credits |
  | `groq` | `https://api.groq.com/openai/v1` | ~30/min, ~1,000/day, ~8k tokens/min on gpt-oss / Qwen |
  | `aistudio` | `https://generativelanguage.googleapis.com/v1beta/openai/` | Gemma ~30/min, ~14,400/day; Flash-Lite ~500/day |

- A provider that answered "daily limit" is skipped for the rest of the UTC day (in-memory), so a run does not retry a dead provider on every call.
- Every LLM call writes one `llm_calls` row (run, task, provider, model, tokens, ms, ok): the budget record and the demo's evidence.
- `MAX_LLM_CALLS_PER_RUN = 40` (constant). Reaching it stops fixing; remaining violations become `skipped` with the reason, and the run finishes normally with what passed.

### 4.2 Web data access

There is no REST API. Server components read through each feature's `queries.ts`; the browser changes things only through server actions. Every action validates its input with **zod**, returns `{ ok: true, … } | { ok: false, fieldErrors | message }`, and calls `revalidatePath` for the screens it changes.

| Feature | Queries (`queries.ts`) | Actions (`actions.ts`) |
| --- | --- | --- |
| `runs` | `listRuns(status?)`, `getRun(id)` (run, stats, violations with latest attempt), `getOverview()` (each repository's latest run with its counts, for `/`) | `startRun({repo, branch})`: zod → `github.checkAccess` → insert `queued` → ring · `openPullRequest(runId)`: only from `ready` |
| `violations` | `listOpenViolations()` grouped by rule | |
| `pulls` | `listPulls()` waiting first | `refreshPullRequests()` (reads PR state from GitHub, cached 60 s) |
| `rules` | `listRules()` grouped by repository (one workspace until per-user sign-in) | `toggleRule(id, enabled)`, `addRule(repoId, text)` |
| `settings` | `getSettings()` (token as last 3 chars only) | `updateSettings({autoOpenPr?, retries?, severities?})`, `saveToken(token)` (checks it with GitHub first), `removeToken()`, `disconnectRepo(repoId)` (deletes the token and the repo's runs; PRs on GitHub stay) |

- `web/src/lib/github.ts` holds the only three GitHub calls `web` makes: `checkAccess`, `openPullRequest`, `getPullRequest`. `web/src/lib/worker.ts` holds `ringWorker()`. Plain `fetch`, no SDKs.
- Counts on screens (found, verified, failed, badges) are SQL aggregates over rows, never stored totals.
- `retries` is 0–3, enforced by zod and by a `CHECK` constraint.

### 4.3 Live events (R5.2)

- The worker writes every event as a `run_events` row. Kinds: `log` (one sentence for the agent log), `violation` (id + new status), `run` (status, stage, stats).
- `GET /api/runs/[id]/events` (the only route handler) replays rows after the `Last-Event-ID` header, polls once a second for new rows, and sends `event: end` when the run is terminal. The SSE `id` is the row id, so the browser's native `EventSource` reconnects exactly where it left off.
- Vercel Hobby ends a function at 300 s. The handler closes the stream itself at ~280 s and `EventSource` reconnects with `Last-Event-ID`; a long run is several streams, invisible to the user. Waiting on the DB uses almost no active CPU, so this stays inside Hobby's free allowance.
- Neon compute runs only while a run is working or someone is watching; it scales to zero five minutes after.
- **Ceiling:** one DB poll per second per open stream. Fine for the demo; past ~50 concurrent viewers, add `LISTEN/NOTIFY` behind a small relay.

---

## 5. Data model

Postgres 17 with `pgvector` on Neon. Defined in `web/src/db/schema.ts`; timestamps `timestamptz` UTC.

```mermaid
erDiagram
  repos ||--o{ runs : has
  repos ||--o{ rules : has
  repos ||--o{ code_chunks : indexes
  runs ||--o{ violations : finds
  runs ||--o{ run_events : streams
  runs ||--o{ llm_calls : spends
  rules ||--o{ violations : broken_by
  violations ||--o{ patch_attempts : tries
```

| Table | Columns (beyond `id`, `created_at`) | Notes |
| --- | --- | --- |
| `repos` | `full_name` unique, `default_branch` | `owner/name` |
| `runs` | `repo_id`, `branch`, `sha`, `status`, `stage`, `error`, `stats jsonb` (files, ingest_s, detect_s, tests), `fix_branch`, `pr_title`, `pr_body`, `pr_number`, `pr_url`, `pr_state`, `started_at`, `finished_at` | enums `run_status`, `run_stage`; partial unique index from §3.5 |
| `rules` | `repo_id`, `text`, `source_path`, `source_line`, `quote`, `checker` (`semgrep`/`bandit`/`layer`), `origin` (`learned`/`custom`), `enabled` | unique `(repo_id, text)` |
| `violations` | `run_id`, `rule_id`, `fingerprint`, `severity`, `category`, `title`, `file_path`, `line_start`, `line_end`, `explanation`, `allowed_paths text[]`, `status`, `skip_reason` | index on `fingerprint` |
| `patch_attempts` | `violation_id`, `attempt`, `diff`, `files_changed text[]`, `ok`, `tests_passed`, `tests_failed`, `seconds`, `output_tail` | `output_tail` = last 4 KB |
| `run_events` | `run_id`, `kind`, `stage`, `message`, `data jsonb` | `bigserial` id = SSE id; index `(run_id, id)` |
| `code_chunks` | `repo_id`, `content_hash`, `path`, `symbol`, `kind`, `line_start`, `line_end`, `content`, `embedding vector(768)` | unique `(repo_id, content_hash, path)`; HNSW cosine |
| `llm_calls` | `run_id`, `task`, `provider`, `model`, `tokens_in`, `tokens_out`, `ms`, `ok` | |
| `settings` | `auto_open_pr`, `retries`, `severities jsonb`, `github_token_enc`, `token_last3`, `token_updated_at`, `token_last_used_at` | one row, `CHECK (id = 1)` |

- Storage: a 3,000-chunk repo is roughly 15 MB with embeddings, well inside Neon's free 0.5–1 GB. Old `run_events` and `code_chunks` of disconnected repos are deleted with the repo.
- Changing the embedding model means a migration (new dimension) and a re-index.
- Drizzle declares the `vector` column with `customType` once in `schema.ts`.

---

## 6. Sandbox (R4)

Two phases, because installing dependencies needs the network and running patched code must not have it.

| Phase | Network | What runs | Output |
| --- | --- | --- | --- |
| `prepare(checkout)`, once per run | on | base image by digest, copy repo in, install deps from the lockfile | `docker commit` → image `guardian-run-<id>` |
| `verify(image, files)`, per attempt | **`none`** | fresh container from that image, copy patched files in, lint then tests | `VerifyResult(ok, passed, failed, seconds, output_tail)` |

- Files move with `put_archive` / `get_archive`, never bind mounts: the worker runs in a container, so host paths would not line up, and nothing on the host is exposed.
- Every container runs with `mem_limit="2g"`, `nano_cpus=2e9`, `pids_limit=512`, `cap_drop=["ALL"]`, `security_opt=["no-new-privileges"]`, user `1000:1000`, a 300 s wall clock (killed after), and `auto_remove`. Constants in `sandbox/limits.py`.
- Base images pinned by their **multi-platform index digest** (the Oracle VM is ARM): `python:3.12-slim@sha256:…`, `node:22-slim@sha256:…`.
- Commands are detected from the repo: `pytest` if `pyproject.toml`/`pytest.ini`/`tests/` exists; the `test` script of `package.json` via the lockfile's package manager; `ruff check` / `eslint` when their config exists. With no test command, verification is lint plus `python -m compileall` / `tsc --noEmit`, and the PR body says no tests ran.
- Commands are argument lists, NEVER `shell=True`.
- **Ceiling:** `prepare` runs the repo's install scripts with network on. Fine for repos the user owns; for untrusted repos, use a builder restricted to package registries.
- **Ceiling:** the worker mounts `/var/run/docker.sock` (root on the VM). Move to rootless Docker before strangers can submit repos.

---

## 7. Configuration

Each program reads its own env through one module: `web/src/lib/env.ts` (zod-parsed at startup) and `worker/app/core/settings.py` (`pydantic-settings`). Nothing else reads `process.env` / `os.environ`. Each folder has its own `.env.example`.

| Variable | web | worker | Value / note |
| --- | :-: | :-: | --- |
| `DATABASE_URL` | ✓ | ✓ | Neon: the **pooled** URL for `web`, the **direct** URL for the worker. Locally: the compose Postgres |
| `TOKEN_ENCRYPTION_KEY` | ✓ | ✓ | 32 random bytes, base64. Same value in both |
| `WORKER_WAKE_URL` | ✓ | | `https://guardian-worker.<tailnet>.ts.net/wake`; locally `http://localhost:8080/wake` |
| `WORKER_WAKE_SECRET` | ✓ | ✓ | 32 random bytes, same value in both |
| `LLM_CHAIN` | | ✓ | e.g. `openrouter:google/gemma-4-31b-it:free,groq:openai/gpt-oss-120b,aistudio:gemma-4-31b-it` |
| `OPENROUTER_API_KEY`, `GROQ_API_KEY`, `AISTUDIO_API_KEY` | | ✓ | free keys; a provider with no key is left out of the chain |

**What free buys per day** (Nov 2026, approximate, check each console): OpenRouter 50 + Groq ~1,000 + AI Studio Gemma ~14,400 requests. One run is about 1 (rules) + 2–5 (architect) + up to 3 per violation, capped at 40. That is many runs a day; the real limit is tokens per minute, which the chain absorbs by moving on.

> Privacy: free tiers may log or train on prompts (OpenRouter `:free` routes, AI Studio free tier). Demo on public repositories. Embeddings never leave the VM.

---

## 8. Error handling

| Where | What happens | What the user sees |
| --- | --- | --- |
| Action input | zod fails → `{ ok: false, fieldErrors }` | Inline field errors (ui-design §10 inputs) |
| `startRun` repo check | GitHub 404/401 → field error on `repo` | "Guardian can't reach this repository with the saved token." |
| Second run on the same repo | unique index violation → form message | "A run for this repository is already in progress." |
| Doorbell fails | Logged in `web`; run stays `queued`; the hourly sweep or a later ring picks it up | After 30 s: "Waiting for the worker." |
| A pipeline stage raises | `runs.fail`: status `error`, `error` holds one sentence, traceback in worker logs, event written | The run shows the sentence and the stage it stopped at |
| One fix fails its tests | Not an error: attempt recorded, violation `failed`, run continues | The violation shows the failing output |
| Every free provider refused (`LLMExhausted`) | During fix → remaining violations `skipped` ("Free model limit reached for today"), run finishes with what passed; before fix → run `error` | "The free model limit is used up for today. Try again after it resets." |
| Docker unreachable | `SandboxUnavailable` → run `error` before any patching | Same pattern |
| Worker restarts mid-run | Orphaned `running` run → `error` on startup | "Interrupted by a restart." + Run again |
| Unexpected error in `web` | `error.tsx` boundary; logged server-side with a digest | Error state with the reference |

- NEVER swallow an exception. Catch only to translate to a domain error, record it, or return a result; then re-raise or return.
- Worker logs are JSON lines (`structlog`) with `run_id` bound; a processor drops any key matching `*token*`, `*key*`, `*secret*`.

---

## 9. Correctness properties

Each becomes at least one test (§10) and is what review checks against.

1. **No unverified code ships.** Every commit on a `guardian/` branch belongs to a violation whose last attempt has `ok = true`.
2. **Retry bound.** For every violation, attempts ≤ `settings.retries + 1` (R4.2).
3. **Edits stay in bounds.** Every attempt's `files_changed ⊆ violation.allowed_paths` (R3.2).
4. **The PR passes as a whole.** Each verified attempt was tested on top of every earlier verified fix in the run.
5. **Sealed sandbox.** Every `verify` container has `network_mode="none"` and the §6 limits.
6. **Counts are derived.** No screen shows a count that disagrees with its rows.
7. **Status has one writer per program.** Worker statuses change only via `set_status`, each change writing exactly one event; `web` changes status only in the three actions in §3.1.
8. **Replayable log.** Reconnecting with `Last-Event-ID = n` yields exactly the events with id > n, in order.
9. **Token never leaks.** It never appears in logs, events, page props, the checkout's `.git/config`, or the sandbox.
10. **One contract.** Worker enums equal the database enums; each program decrypts the other's token fixture.
11. **One claim.** Two concurrent claims never return the same run.
12. **No lost run.** A queued run is claimed within one sweep interval even if every doorbell ring was lost.
13. **Call budget.** No run records more than `MAX_LLM_CALLS_PER_RUN` rows in `llm_calls`.

---

## 10. Testing strategy

**Local first.** Nothing is deployed until the end-to-end check below passes on a laptop with `docker compose up` + `pnpm run dev`.

- **Worker:** `pytest` + `pytest-asyncio`. Every module in `pipeline/`, `agents/`, `code_intel/`, `sandbox/`, `github/` has a test under `worker/tests/` mirroring its path (steering rule).
- **Fakes only at the ★ seams:** `FakeLLM` (also simulates a provider hitting its limit), `FakeSandbox`, `FakeGitHub`. No mocking of internal functions.
- **Database:** real Postgres from compose with a `guardian_test` database. The test fixture applies `web/src/db/migrations/*.sql` in order, so the worker is tested against the real schema. No SQLite.
- **Pipeline test:** `run_pipeline` on `worker/tests/fixtures/sample_repo` (a tiny FastAPI app with planted violations: raw SQL in a route, a hardcoded token, `shell=True`) with the three fakes, asserting properties 1–4, 6–8 and 13. The same repo powers the **sample run** screen.
- **Docker tests:** real-container tests in `sandbox/`, marked `@pytest.mark.docker`, skipped without a daemon. They assert property 5 on the created container.
- **Web:** `pnpm run typecheck` and `pnpm run lint` are the gate. `vitest` for `lib/` (crypto, routes, format, worker ring) and for each action's zod schema. No component snapshots.
- **End-to-end (manual, before every deploy):** start a run from the local UI against a throwaway GitHub repo; the log streams, at least one fix verifies, and a PR appears on GitHub.
- **Kiro hooks:** on save of `worker/**/*.py`, run that module's tests; on save of `web/**/*.ts(x)`, run typecheck.

---

## 11. Deployment (all free)

| Piece | Where | Free allowance that matters |
| --- | --- | --- |
| `web` | Vercel Hobby, root directory `web/` | 300 s functions, 1M invocations, 4 active-CPU hours / month |
| Postgres | Neon Free, with pgvector | 100 compute-hours / project / month, scales to zero after 5 min, 0.5–1 GB |
| `worker` + sandbox | Oracle Cloud Always Free, Ampere ARM VM, Ubuntu + Docker | up to 4 cores / 24 GB, always on |
| Doorbell address | Tailscale Personal + Funnel | free for non-commercial use, HTTPS on 443 |
| LLMs | OpenRouter `:free`, Groq free, Google AI Studio free | §4.1 |
| Embeddings | fastembed on the VM | unlimited |

- **Order:** run `pnpm --dir web run db:migrate` against Neon, deploy the worker (`docker compose up -d` on the VM, `tailscale funnel 8080`), then deploy `web` with `WORKER_WAKE_URL` set.
- The VM firewall allows **no inbound ports**; SSH over Tailscale only.
- The same `docker-compose.yml` serves both: locally it also starts Postgres; on the VM the `db` service is off (`profiles: [local]`) and `DATABASE_URL` points at Neon.
- **Ceilings:** Neon's monthly compute-hours (watch the console during demo week); Tailscale Personal is non-commercial; Oracle may reclaim idle Always Free VMs, so keep the hourly sweep running.

---

## 12. Decisions

| Decision | Chosen | Rejected, and why | Revisit when |
| --- | --- | --- | --- |
| Budget | Free tiers only | Any paid plan or credit | Real users arrive |
| Split | Next.js full stack + Python worker, joined by Postgres | FastAPI API between them: a second service and a contract to keep in sync | The worker must answer the browser directly |
| Folders | `web/`, `worker/` | `client/`/`server/`: Next.js also has server code; `app/`: clashes with Next's `app/` | |
| Queue | Postgres `FOR UPDATE SKIP LOCKED` + doorbell + hourly sweep | Redis + Taskiq: another service; 2 s polling: keeps Neon awake past its free hours | Several workers |
| Database | Neon Free | Postgres on the VM: an open port Vercel can't allowlist; Supabase free: inactivity pauses | Storage or compute-hours run out |
| Worker address | Tailscale Funnel | Open port on the VM; Cloudflare Tunnel: needs a paid domain | |
| Agent framework | Plain async Python + `openai` SDK | LangGraph/LangChain: a 4-step line with one loop doesn't need a graph runtime | Real branching or human-in-the-loop pauses |
| LLMs | Chain of free OpenAI-compatible providers | One provider: 50/day on OpenRouter without credits | |
| Embeddings | Local fastembed, code model, 768 dims | API embeddings: would spend most of the free request budget | Retrieval quality is poor |
| Schema owner | Drizzle in `web/` | Two ORMs: two definitions of every table | |
| Worker DB access | `psycopg` + SQL | SQLAlchemy models: a second copy of the schema | |
| Web mutations | Server actions + zod | REST routes: more code for the same calls | Another client (CLI) appears |
| Live log | SSE route + Postgres rows, reconnecting every ~280 s | WebSockets: not on Vercel functions, and one-way is enough | > 50 viewers |
| Fix format | Search/replace edits → `git diff` | LLM-written unified diffs: wrong line numbers | |
| Fix order | Sequential, cumulative | Parallel: PR not tested as a whole | Runs take too long |
| PR status | Read from GitHub on page load | Webhooks: signature handling for little gain | Polling feels slow |
| Auth | None: one workspace, one GitHub token | Accounts / OAuth: not in R1–R5 | Anyone outside the team uses it |
