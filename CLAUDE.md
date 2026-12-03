# Guardian

Agentic PR & Architecture Guardian, a Kiroween 2026 entry (Frankenstein track, deadline **2026-12-04 14:00 PST**). It connects a GitHub repo, learns its rules, finds violations, writes minimal fixes, verifies each in a no-network Docker sandbox, and opens one PR with every fix that passed.

**Kiro owns the specs.** All rules live in `.kiro/`. This file is only the index: read the file a task needs, not all of them.

## Where the rules are

| Read | When | Path |
| --- | --- | --- |
| Requirements (R1–R5, EARS) | Before any feature | `.kiro/specs/guardian-core/requirements.md` |
| System design | Pipeline, schema, actions, sandbox, errors, deploy | `.kiro/specs/guardian-core/design.md` |
| Tasks | Picking up work; tick the box when done | `.kiro/specs/guardian-core/tasks.md` |
| Architecture rules | Always (short) | `.kiro/steering/architecture.md` |
| Coding standards | Always (ladder, Python, TS, tests, git) | `.kiro/steering/coding-standards.md` |
| UI design system | Any file in `web/` | `.kiro/steering/ui-design.md` (§16 checklist, §17 never list) |
| UI reference screens | Building or checking a screen | `.kiro/specs/guardian-core/design-preview.html` |
| Hackathon rules | Submission, judging | `infromation.md` |

design.md map: §2 architecture + the web/worker contract · §3 pipeline + queue · §4 worker modules, web queries/actions, live events · §5 schema · §6 sandbox · §7 env · §8 errors · §9 correctness properties · §10 testing · §11 deploy · §12 decisions.

## Layout

```
web/      Next.js full stack (Vercel Hobby): src/{app, features, components/ui, db, lib, providers}
worker/   Python (Oracle Free ARM VM, via Tailscale Funnel): app/{main.py, pipeline, agents, code_intel, sandbox, github, core}, tests/
.kiro/    specs/, steering/, hooks/ (committed, never gitignored)
docker-compose.yml   local: postgres + worker · VM: worker only (DB is Neon)
```

web and worker share Postgres (Neon); the only call between them is the `POST /wake` doorbell. The schema lives in `web/src/db/schema.ts`.

**Budget: free tiers only.** No paid plans or credits. LLMs are a chain of free providers; embeddings run locally.

## Commands

```
docker compose --profile local up                   # postgres + worker
cd web    && pnpm run dev                           # UI against the local db
cd web    && pnpm run typecheck && pnpm run lint && pnpm test
cd web    && pnpm run db:generate && pnpm run db:migrate   # after a schema change
cd worker && uv run mypy app && uv run ruff check && uv run pytest
```

pnpm only (never npm/npx/yarn/bun). Done = typecheck + lint + the touched module's tests pass. No production build unless asked. Everything is tested locally before any deploy.

## Never break (details in the linked file)

1. web: `app → features → db|lib|components/ui`, features never import each other. worker: `main → pipeline → mechanics → core`, mechanics never touch the DB or each other. *(architecture.md §2)*
2. The worker never changes the schema; Drizzle in `web/` owns it. *(architecture.md §3)*
3. Status changes only through `set_status` (worker) or the three web actions; counts are derived from rows. *(design.md §3.1, §9)*
4. No fix reaches a PR without passing the sandbox; sandbox containers run with `network_mode="none"`. *(design.md §6)*
5. Config only via `lib/env.ts` / `core/settings.py`; the GitHub token is never logged, sent to the browser, or put on disk in clear. *(architecture.md §4)*
6. The ladder before new code: skip it, stdlib, platform, installed dep, one line, then minimum code. No abstraction with one implementation. *(coding-standards.md §1–2)*
7. Never swallow an error; expected failures are results. *(coding-standards.md §2)*
8. UI uses tokens only (no hex in components, no `dark:`; the tweakcn theme in `web/src/app/theme.css` is the one place colours are defined), cards use the theme border + shadow-xs, Phosphor icons, overlays through the one provider. *(ui-design.md §4, §8, §9, §10)*
9. Never add `.kiro/` to `.gitignore`. Every worker module has pytest tests. *(architecture.md §6)*

## Working here

- Start from a task in `tasks.md`. All work happens on the one branch `arham/dev` (never create other branches); merge to `main` by PR from `arham/dev`. Conventional Commits, commit as yourself.
- If code and a spec disagree, stop and say which is wrong; fix the spec in the same PR when the code is right.
- Mark deliberate shortcuts `# ponytail: <limit>, <upgrade path>`.
