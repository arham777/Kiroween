# Implementation Plan

## Demo scope (re-planned 2026-12-02, deadline 2026-12-04 14:00 PST)

With two days left, the full plan below is cut to **one working demo path**. Tasks D1–D8 come first; the full plan stays as the roadmap after the hackathon.

**Cut for the demo (each is a ponytail shortcut, see design.md for the full version):**
- GitHub access is a GitHub App ("Connect GitHub": the user picks repos, PRs come from guardian[bot], 1-hour installation tokens). `GITHUB_TOKEN` stays as a local-only fallback; no token UI, no shared crypto.
- `SANDBOX_MODE=local` runs the same checks without Docker (not sealed, repos you trust only). The live 1 GB Oracle VM cannot run Docker builds, so live also uses `local` (see D7); reports say which mode verified them.
- Fixer follows the research: CWE-guided root-cause fixes, re-scan after tests pass, suppression comments rejected; models chained by measured quality.
- No embeddings / pgvector: the fixer gets the violating file plus files that import it.
- No architect agent: detection is Semgrep + Bandit. Rule learning is one LLM call whose rules are shown and passed to the fixer.
- Screens: New run, Run detail (pipeline, violations, diff, live log), Runs list. Settings are env constants (retries 2, auto-open on).
- Local first: Postgres on a free Neon dev database until Docker is installed; the sandbox needs Docker on whichever machine runs the worker.

- [x] D1. Repo setup: `.gitignore` (drop `.taste-skill/`), LICENSE, `web/` (Next.js 16) and `worker/` (uv) scaffolds, compose, `.env.example` files.
- [x] D2. Schema (Drizzle) for repos, runs, rules, violations, patch_attempts, run_events, llm_calls + first migration; `env.ts`; worker settings, db, enums.
- [x] D3. Worker skeleton: `/wake`, drain on wake and startup, claim query, `set_status` + events.
- [x] D4. Pipeline: clone → Semgrep/Bandit → rules (LLM) → fixer (LLM chain, search/replace edits) → sandbox verify with retries → push + PR.
- [x] D5. Web: `startRun` + doorbell, events SSE route, Runs list, New run, Run detail with live log, in the ui-design tokens.
- [x] D5b. Connect GitHub (GitHub App) + local sandbox mode.
- [x] D6. Local end-to-end on a throwaway repo; fix what breaks. (run #2 on `guardian-demo` opened PR #1, 2026-12-02)
- [x] D6b. Run report popup + PDF download, severity floor by CWE (PR #4).
- [x] D7. Deploy: Neon, Oracle VM + Tailscale Funnel, Vercel. (2026-12-03: https://kiroween-phi.vercel.app; worker on an Always Free E2.1.Micro with `SANDBOX_MODE=local`, because A1 had no capacity and 1 GB cannot run Docker builds. Live run #1 on `guardian-demo` opened PR #7 and the PDF report downloads.)
- [x] D7b. Live fixes: GitHub connect never shows a 500 and accepts a quoted app key; report fonts live in the repo so Vercel ships them.
- [x] D7c. Run time limit: `MAX_RUN_SECONDS` (40 min), checked before each fix; fixes that passed still go into the PR.
- [ ] D8. Submission
  - [x] D8.1 Repo public, MIT licence, `.kiro/` committed.
  - [x] D8.2 README: live URL, how to try it, pipeline, free deploy, sandbox modes, Kiro usage, tools disclosed.
  - [ ] D8.3 Demo video (< 3 min, public on YouTube): a live run end to end, plus specs, steering and hooks.
  - [ ] D8.4 Devpost text: problem, architecture, Frankenstein fit, Kiro usage, Claude Code disclosed.

### After the first live run (2026-12-03), in this order

- [x] D9. Cleaner findings
  - [x] D9.1 Merge findings that point at the same file, overlapping lines and the same CWE (Bandit B608 and Semgrep raw-query on one SQL line are one problem): keep the most severe, record every scanner that found it. The re-scan after a fix stays unmerged, so a merged finding can never hide one that is still there.
  - [x] D9.2 Titles cut at a word boundary with an ellipsis; the full scanner message stays in the explanation.
- [x] D10. Sign in with GitHub
  - [x] D10.1 GitHub sign-in (the GitHub App's own OAuth), session cookie; every page, action and API route needs a session. Built 2026-12-03: `/sign-in`, `/api/auth/github`, `/api/auth/callback`, sessions stored as SHA-256 hashes, GitHub token never stored; a new installation is saved only if GitHub's `/user/installations` lists it for the user. Revoking the app on GitHub signs the user out and uninstalling removes the connection (signed webhook, `/api/github/webhook`); signing in connects every installation GitHub lists for the user.
  - [x] D10.2 Data per user: installations, repos and runs belong to the user who made them; every query is scoped; another user's run id answers 404.
  - [x] D10.3 The user's verified email from GitHub is kept for notifications; they can change it or turn email off on New run ("Email me when it finishes").
- [x] D11. Finished-run notifications
  - [x] D11.1 Email (Gmail SMTP with an app password, free, no domain needed) when a run ends (completed, failed, time limit) with the outcome, the PR link and a link to the report; sent once per run.
  - [x] D11.2 In the browser: tab title shows the status, and a browser notification when the run ends while the tab is in the background (asked for only after Start run).
- [ ] D12. Live end-to-end again on the deployed build, then freeze code for the video (D8.3).

---

## Full plan (roadmap)

Built from [requirements.md](requirements.md) and [design.md](design.md). Each task names the requirement (`R1.1`…) or design section it satisfies. One branch and one PR per numbered task; tick the box when its PR merges.

**Status 2026-12-03:** ticked = shipped in the demo scope above (tests are lighter than each task asks; see `worker/tests/test_logic.py` and `web` Vitest). Still open: embeddings and pgvector (2.1 vector type, 5.2, 5.3, 8.1), token crypto (2.4, replaced by GitHub App tokens), the architect agent (6.2), Settings and the Violations / Pull requests screens (11.5), the command palette (11.2) and the 11.6 states.

**Order:** foundation → a walking skeleton that streams a fake run end to end → each pipeline stage made real → screens → local end-to-end check → free deploy → submission. Track A (worker) and Track B (web screens) can run in parallel once task 3 is done.

**Calendar (deadline 2026-12-04 14:00 PST):** tasks 1–4 by Nov 22 · 5–9 by Nov 27 · 10–11 by Nov 29 · 12 by Nov 30 · 13 by Dec 2 · 14 by Dec 3. Dec 4 is buffer only.

---

## Foundation

- [x] 1. Set up the repository and tooling
  - `git init`, `main` branch, public GitHub repo, MIT `LICENSE`, `.gitignore` (never `.kiro/`), `README.md` stub.
  - Scaffold `web/`: Next.js App Router + TypeScript strict + Tailwind v4 + Biome, with pnpm. Scripts: `dev`, `typecheck`, `lint`, `format`, `test`, `db:generate`, `db:migrate`.
  - Scaffold `worker/` with uv: Python 3.12, ruff, mypy strict, pytest + pytest-asyncio. Package `app/` with empty layer folders from design §2.2.
  - `docker-compose.yml`: `db` (pgvector/pgvector:pg17, `profiles: [local]`) and `worker` (mounts `docker.sock`, port 8080 locally).
  - `web/.env.example`, `worker/.env.example` listing every variable from design §7.
  - Kiro hooks (create them in Kiro's hook panel so the format is right): on save of `worker/**/*.py` run that module's tests; on save of `web/**/*.ts(x)` run typecheck.
  - _Design §2.2, §7, §10, §11; coding-standards §6_

- [ ] 2. Define the database contract
  - [ ] 2.1 `web/src/db/schema.ts`: every table, enum, index and constraint from design §5, including the `vector(768)` custom type, the partial unique index on active runs and `CHECK (retries BETWEEN 0 AND 3)`. Generate the first migration.
    - _R1.2, R2.2; design §5, §3.5_
  - [x] 2.2 `web/src/lib/env.ts` (zod) and `worker/app/core/settings.py` (pydantic-settings).
    - _Design §7_
  - [x] 2.3 `worker/app/core/db.py` (psycopg pool, `class_row`) and `core/enums.py`; test that each enum equals `enum_range()` from the migrated test DB (property 10).
    - _Design §2.4_
  - [ ] 2.4 Token crypto: `web/src/lib/crypto.ts` and `worker/app/core/crypto.py`, AES-256-GCM, same format; each side's test decrypts a fixture made by the other (property 10).
    - _Design §2.4_
  - [ ] 2.5 Worker test fixture: create `guardian_test`, apply `web/src/db/migrations/*.sql`, roll back per test.
    - _Design §10_

## Walking skeleton (a fake run, end to end)

- [x] 3. Make a queued run stream to the browser
  - [x] 3.1 `worker/app/main.py`: `POST /wake` (Bearer secret, 202, 401), drain loop with the claim query, drain on startup and hourly, orphaned `running` → `error`. Tests: the secret check, one claim under concurrency (property 11), and the sweep finds a run whose ring was lost (property 12).
    - _Design §3.5_
  - [x] 3.2 `pipeline/runs.py` (`set_status`, `set_stage`, `fail`) and `pipeline/events.py` (`emit`), both in one transaction (property 7). A stub `run_pipeline` that emits three log events and finishes `clean`.
    - _R5.2; design §3.1, §4.3_
  - [x] 3.3 `web`: `features/runs/actions.ts::startRun` (zod, insert `queued`, `lib/worker.ts::ringWorker`), `features/runs/queries.ts::getRun`.
    - _Design §4.2_
  - [x] 3.4 `web/src/app/api/runs/[id]/events/route.ts`: replay after `Last-Event-ID`, 1 s poll, `end` event, close at ~280 s. Vitest for the replay logic (property 8).
    - _R5.2; design §4.3_
  - [x] 3.5 A bare run page using `EventSource` that prints the log lines. **Checkpoint:** start a run locally and watch three lines arrive.

## Track A: the pipeline, stage by stage

- [x] 4. LLM chain and fakes
  - `core/llm.py`: one OpenAI-SDK client per provider in `LLM_CHAIN`, move on after a 429, an exhausted quota, a context-too-long error or invalid JSON; skip an exhausted provider for the rest of the UTC day; write a row to `llm_calls` for every call; raise `LLMExhausted`. `FakeLLM` for tests, including a provider that runs out.
  - Enforce `MAX_LLM_CALLS_PER_RUN` (property 13).
  - _Design §4.1_

- [ ] 5. Ingest
  - [x] 5.1 `code_intel.clone` with `GIT_ASKPASS`, depth 1; size limits (`RepoTooLarge`); test that the token is not in `.git/config` (property 9).
    - _R1.1_
  - [ ] 5.2 `code_intel.chunk` with Tree-sitter for Python, TS and JS, at symbol level.
    - _R1.1_
  - [ ] 5.3 `core/embedder.py` (fastembed, `jina-embeddings-v2-base-code`, model cached in a volume) and `pipeline/index.py::store`, which embeds only content hashes it hasn't seen.
    - _R1.2_
  - [x] 5.4 `code_intel.rule_docs`, `agents/rules.py::learn` (prompt + schema, with source line and quote), `pipeline/rules.py::merge` (keeps toggles and custom rules).
    - _R1.2_

- [ ] 6. Detect
  - [x] 6.1 `code_intel/scanners.py`: Semgrep and Bandit as argument lists, normalised to `Finding`.
    - _R2.1_
  - [ ] 6.2 `agents/architect.py::check`: files under each rule's folders, batched by `ARCHITECT_BATCH_TOKENS`.
    - _R2.1_
  - [x] 6.3 `pipeline/violations.py::record`: the R2.2 shape, drop findings that point at nothing, fingerprint, `skipped` severities, `allowed_paths`.
    - _R2.2_

- [x] 7. Sandbox
  - `sandbox.prepare` (network on, install dependencies, `docker commit`), `verify` (`network_mode="none"`, the limits from design §6, `put_archive`, 300 s kill), `discard`. Command detection for pytest, the package.json `test` script, ruff, eslint, and the fallback when there are no tests. Multi-arch digests. `FakeSandbox`. Docker-marked tests check the container settings (property 5).
  - _R4.1; design §6_

- [ ] 8. Fix loop
  - [ ] 8.1 `pipeline/index.py::related` (6 nearest chunks plus callers found by name).
    - _R3.1_
  - [x] 8.2 `agents/fixer.py::propose` returns search/replace edits; `code_intel.apply_edits / keep / revert`, with `EditRejected` outside `allowed_paths` (property 3).
    - _R3.1, R3.2_
  - [x] 8.3 `pipeline/run.py::fix_one`: the retry loop, `patches.record`, stderr fed back to the fixer (properties 2, 4).
    - _R4.2_

- [x] 9. Pull request
  - `github.push_branch`, `github.open_pr`, `FakeGitHub`; `pipeline/pull_requests.finish`: one commit per fix, `pr_title` / `pr_body`, the `clean / unfixed / ready / review` outcome (property 1).
  - Web: `lib/github.ts` (`checkAccess`, `openPullRequest`, `getPullRequest`), the `openPullRequest` and `refreshPullRequests` actions.
  - _R5.1; design §3.4_

- [ ] 10. Real pipeline + end-to-end test
  - Replace the stub with the real `run_pipeline` from design §3.3.
  - `worker/tests/fixtures/sample_repo` (a small FastAPI app with three planted violations). Pipeline test with the three fakes, asserting properties 1–4, 6–8 and 13.
  - _All R; design §9, §10_

## Track B: screens (start after task 3)

- [ ] 11. Screens from ui-design.md
  - [x] 11.1 Foundation: tokens in `globals.css`, Geist, `next-themes`, `OverlayProvider`, `lib/routes.ts`, the Phosphor icon wrapper, primitives in `components/ui/` (button, badge, input, switch, segmented control, tabs, sheet, dialog). Add labels for `ready`, `unfixed` and `closed` to ui-design §11.3 first.
    - _ui-design §3–§10, §15_
  - [ ] 11.2 App frame: the sticky sidebar and top bar, the command palette.
  - [x] 11.3 Run detail: title row, pipeline, violation rows with their journey, diff, sandbox result, live agent log (auto-follow + jump), PR draft and the Open pull request button.
    - _R5.2_
  - [x] 11.4 New run with first-run mode and the sample run; Runs list.
  - [ ] 11.5 Violations, Pull requests, Rules, Settings (token, retries, severities, auto-open, disconnect).
  - [x] 11.7 Richer frame (2026-12-03): sidebar nav Overview · Runs · Rules with the connected account and the phone menu; Overview `/`; Runs tabs and status pills; run detail outcome notice, "not reached" stages and the side-by-side review row; Rules with on/off switches.
  - [x] 11.8 v3 cards (2026-12-03): cards on a tinted canvas with shadow, designed sidebar (account card, grouped nav, counts, theme switch), Overview KPI cards with breakdowns, Fixes per run chart, By severity meters (ui-design §10.13, §11.2a).
  - [x] 11.9 tweakcn theme (2026-12-03): shadcn init, tweakcn "vercel" tokens with amber primary in theme.css, Guardian roles aliased onto them, `.dark` class beside data-theme, inset shell, bordered cards, tweakcn KPI cards, evilcharts stacked area chart for Fixes per run (ui-design §8, §10.13, §11.2a).
    - _ui-design §10.13, §11.2a, §11.2b, §11.3, §11.3c_
  - [ ] 11.6 Empty, loading and error states; "Waiting for the worker" after 30 s queued. Check every screen against ui-design §16.

## Ship

- [x] 12. Local end-to-end check (no deploy before this passes)
  - `docker compose --profile local up` + `pnpm run dev`; a run against a throwaway GitHub repo; the log streams, at least one fix verifies in a real container, and a PR appears on GitHub. Then repeat with the free provider chain running out partway, to see the `skipped` path.
  - _Design §10_

- [x] 13. Deploy on free tiers
  - Neon project with pgvector; `db:migrate` against it.
  - Oracle Always Free ARM VM: Docker, Tailscale, `tailscale funnel 8080`, firewall closed, `docker compose up -d worker`.
  - Vercel project with root `web/`, env from design §7. Smoke test: one run from the live URL.
  - _Design §11_

- [ ] 14. Submission
  - `README.md`: what it is, architecture diagram, local setup, env, how Kiro was used (specs, steering, hooks), third-party tools disclosed.
  - Demo video under 3 minutes: a live run from start to PR, plus the Kiro specs, steering and hooks.
  - Devpost text: problem, architecture, Frankenstein fit, Kiro usage. Check the `infromation.md` §10 checklist.
