# Kiroween 2026 (AWS Kiro Hackathon) — Project & Submission Blueprint

- **Official Hackathon Portal:** [https://kiroween.devpost.com/](https://kiroween.devpost.com/)
- **Official Rules & Eligibility:** [https://kiroween.devpost.com/rules](https://kiroween.devpost.com/rules)
- **Kiro Official Website & Docs:** [https://kiro.dev/](https://kiro.dev/)
- **Kiro Student Plan Info:** [https://kiro.dev/students/](https://kiro.dev/students/)

---

## Table of Contents
1. [Overview & Key Deadlines](#1-overview--key-deadlines)
2. [Team & Regional Eligibility (Pakistan)](#2-team--regional-eligibility-pakistan)
3. [Prize Pool Breakdown](#3-prize-pool-breakdown)
4. [Hackathon Categories & Our Selected Track](#4-hackathon-categories--our-selected-track)
5. [Project Concept: Agentic PR & Architecture Guardian](#5-project-concept-agentic-pr--architecture-guardian)
6. [Use Cases & System Workflow](#6-use-cases--system-workflow)
7. [Tech Stack & Tools to Use](#7-tech-stack--tools-to-use)
8. [Hybrid AI Development Strategy (Kiro + Claude Code / Codex)](#8-hybrid-ai-development-strategy-kiro--claude-code--codex)
9. [Kiro Credits & Free Tier Strategy](#9-kiro-credits--free-tier-strategy)
10. [Mandatory Source Code & Submission Requirements](#10-mandatory-source-code--submission-requirements)
11. [Judging Criteria (100% Breakdown)](#11-judging-criteria-100-breakdown)

---

## 1. Overview & Key Deadlines

**Kiroween 2026** is an online global AI software development hackathon sponsored by Amazon Web Services (AWS) for **Kiro** (AI IDE, CLI, Web, and Kiro Crew).

| Milestone | Date & Time (PST) | Date & Time (PKT) |
| :--- | :--- | :--- |
| **Build & Submission Window Opens** | 30 October 2026 | 30 October 2026 |
| **Free Kiro Credits Request Cutoff** | 1 December 2026 | 1 December 2026 |
| **Final Submission Deadline** | **4 December 2026, 2:00 PM PST** | **5 December 2026, 3:00 AM PKT** |
| **Judging Period** | 16 Dec 2026 – 29 Jan 2027 | 16 Dec 2026 – 29 Jan 2027 |

> **Important Rule:** Only brand-new projects built between **30 October and 4 December 2026** are eligible. Pre-existing projects or Kiroween 2025 entries are disqualified.

---

## 2. Team & Regional Eligibility (Pakistan)

- **Participation Type:** Personal team entry (1 to 3 adult members). Individuals and registered organizations are also allowed.
- **Age Requirement:** All members must have reached the legal age of majority in their country of residence.
- **Pakistan Eligibility:** Eligible (open globally outside standard US-sanctioned/embargoed territories, subject to Devpost/AWS payout verification in the official rules).
- **IP Ownership:** Entrants retain ownership of their intellectual property, granting standard judging and promotional display rights to the sponsor.

---

## 3. Prize Pool Breakdown

Total prize pool is **US$100,000 in cash**. An eligible project can win **one (1) Overall Prize OR one (1) Category Prize**, plus **any number of Bonus Prizes**.

| Prize Tier | Prize Name | Amount (USD) | Winners |
| :--- | :--- | :--- | :--- |
| **Overall** | 1st Place | **$30,000** | 1 |
| **Overall** | 2nd Place | **$20,000** | 1 |
| **Overall** | 3rd Place | **$10,000** | 1 |
| **Category** | Best Resurrection | **$5,000** | 1 |
| **Category** | **Best Frankenstein (Target)** | **$5,000** | 1 |
| **Category** | Best Skeleton Crew | **$5,000** | 1 |
| **Category** | Best Costume Contest | **$5,000** | 1 |
| **Bonus** | Best Startup Project | **$10,000** | 1 |
| **Bonus** | Best Ghost of Kiroween Past | **$2,000** | 1 |
| **Bonus** | Best Student Project (per category) | **$1,500** each | 4 |
| **Bonus** | **Best Kiro Crew App (Target)** | **$1,000** | 1 |
| **Bonus** | **Best Demo (Target)** | **$1,000** | 1 |
| **Bonus** | Bonus Blog Prize | Swag / Perks | 100 |

---

## 4. Hackathon Categories & Our Selected Track

1. **Resurrection:** Reimagine obsolete or dead technology with modern AI innovations.
2. **Frankenstein *(SELECTED)*:** Stitch together a chimera of distinct, seemingly incompatible technologies into one unexpectedly powerful application.
3. **Skeleton Crew:** Build a lean, flexible starter code template and prove its versatility with two distinct working applications in separate repo folders.
4. **Costume Contest:** Build any app featuring a haunting, polished, spooky UI that enhances functionality.

**Why Frankenstein?**  
Our system stitches together four distinct engineering paradigms: **Deterministic Static Code Analysis (AST / Semgrep)** + **Codebase Vector RAG** + **Multi-Agent LLM Reasoning** + **Isolated Docker Sandbox Verification & GitHub PR Automation**.

---

## 5. Project Concept: Agentic PR & Architecture Guardian

A multi-agent developer platform where a user provides access to a GitHub repository (public or authorized private repo). The system automatically ingests the codebase, learns its architectural rules and security standards, detects violations or vulnerabilities, writes verified code fixes, tests them in an isolated sandbox, and opens a clean **Pull Request (PR)** with human-readable explanations.

---

## 6. Use Cases & System Workflow

### Primary Use Cases
1. **Architectural Drift Prevention:** Enforces project-specific rules (e.g., *"Database queries must only exist inside `services/`, never directly in `controllers/`"* or *"All API endpoints must validate input schemas"*).
2. **Automated Security Remediation:** Detects OWASP Top 10 flaws (SQL injection, hardcoded secrets, XSS, insecure dependencies) and generates minimal, safe patches.
3. **Continuous PR Review & Auto-Fix:** Automatically audits incoming Pull Requests or scans an entire repo on demand and submits ready-to-merge fix PRs.

### How the System Gets Its Knowledge & Executes (4-Stage Pipeline)
1. **Context & Rule Extraction (Knowledge Ingestion):**
   - Reads repository documentation (`README.md`, `.kiro/steering/`, `.cursorrules`, `CONTRIBUTING.md`, `package.json` / `requirements.txt`) to understand intended architecture patterns.
   - Indexes the codebase using **Tree-sitter (AST)** and **Vector Embeddings (`pgvector`)** so agents understand cross-file dependencies.
2. **Detection (Architect & Security Scanner Agent):**
   - Runs deterministic scanners (**Semgrep / Bandit**) alongside LLM architectural reasoning to output a structured list of violations with exact file paths, line numbers, and severity.
3. **Patch Generation (Fixer Agent):**
   - Retrieves dependent files via RAG and writes targeted, minimal code diffs that resolve the issue without altering unrelated logic.
4. **Verification & PR Creation (Sandbox Agent + GitHub MCP):**
   - Spins up an isolated **Docker container**, applies the patch, and runs existing unit tests and linters.
   - Once tests pass, uses the **GitHub API / MCP Server** to create a new branch, commit the fix, and open a detailed Pull Request.

---

## 7. Tech Stack & Tools to Use

| Layer | Technologies | Purpose |
| :--- | :--- | :--- |
| **Core AI Dev Environment** | **Kiro IDE / CLI / Kiro Crew** | Spec-driven development, Agent Hooks, Steering docs, MCP integration |
| **Frontend** | **Next.js (App Router), TypeScript, Tailwind CSS** | Dashboard for repo connection, live agent reasoning logs, and diff previews |
| **Backend & Orchestration** | **Python FastAPI, LangChain / ReAct Agents** | Webhook handling, multi-agent state machine, and API endpoints |
| **Code Intelligence & RAG** | **Tree-sitter, Semgrep, PostgreSQL (`pgvector`)** | AST parsing, static security rules, and semantic codebase search |
| **Execution Sandbox** | **Docker** | Isolated environment to run linters and unit tests on generated patches |
| **Integrations & LLMs** | **GitHub API / GitHub MCP, Claude / Gemini APIs** | Automated branch creation, PR submission, and code reasoning |

---

## 8. Hybrid AI Development Strategy (Kiro + Claude Code / Codex)

External AI coding assistants (such as **Claude Code**, **Codex**, or **Antigravity**) are permitted to speed up implementation, provided **Kiro** remains a genuine, core part of your development workflow and all Kiro artifacts are committed to the repo.

### Recommended 4-Step Team Workflow
1. **Architect in Kiro:** Initialize the repository in **Kiro IDE**. Generate `requirements.md`, `design.md`, and `tasks.md` inside `.kiro/specs/`, write coding rules in `.kiro/steering/`, and configure automated `.kiro/hooks/`.
2. **Parallel Coding with Claude Code / Codex:** Open the same local workspace in terminal with Claude Code or Codex. Instruct them to read `.kiro/specs/tasks.md` and `.kiro/steering/` so all generated code adheres strictly to Kiro's specifications.
3. **Automated Verification via Kiro Hooks:** Use Kiro Agent Hooks (e.g., running `pytest` or linters on file save) to validate modules built by external tools.
4. **Document in Submission:** Clearly explain how Kiro's specs, steering docs, hooks, and custom agents were used—and disclose third-party tools in the Devpost submission form.

---

## 9. Kiro Credits & Free Tier Strategy

- **Free Tier:** Every Kiro account includes **50 free credits/month** (no credit card required), giving access to Claude Sonnet 4.5 (`1.3x`) as well as low-cost models like **Qwen3 Coder Next (`0.05x`)** and **DeepSeek v3.2 (`0.25x`)**.
- **Hackathon Promotional Credits:** Request the **free 4,000 Kiro credits** via the Kiroween Devpost page before **1 December 2026**.
- **Student Plan Note:** Kiro for Students (1,000 credits/month) applies only to a fixed list of ~170 participating universities and currently does not include Pakistani universities—rely on the **4,000 hackathon credits** + team free tiers instead.
- **Credit Conservation Tip:** Configuring `.kiro/steering/` files costs **0 credits**. Use Kiro for specs, hooks, and orchestration while offloading heavy boilerplate generation to Claude Code / Codex.

---

## 10. Mandatory Source Code & Submission Requirements

Before submitting on Devpost on **5 December (3:00 AM PKT)**, verify every item on this checklist:

- [ ] **Public GitHub Repository:** Must be hosted on **GitHub** (GitLab and Bitbucket are not accepted).
- [ ] **Open-Source License:** Include a standard open-source `LICENSE` file (e.g., MIT or Apache 2.0) in the root directory so it is visible in GitHub's *About* section.
- [ ] **`/.kiro` Directory Committed:** The `/.kiro` folder (containing `specs/`, `hooks/`, and `steering/`) **must exist at the root of the repository**. **Never add `.kiro` to `.gitignore`** (doing so is grounds for disqualification).
- [ ] **Complete Source & Setup Instructions:** Include all source code, assets, `.env.example`, and a clear `README.md` with step-by-step instructions to run and test the app.
- [ ] **Working Application URL:** A live, accessible link where judges can test the application.
- [ ] **Demo Video (< 3 Minutes):** Upload a public video to **YouTube** strictly under **3 minutes**. Show the working product end-to-end AND highlight how Kiro features (specs, hooks, steering, Kiro Crew) were used. Avoid copyrighted music or third-party trademarks.
- [ ] **Written Project Description:** Explain the problem, architecture, Kiro usage strategy, and category fit on the Devpost submission form.

---

## 11. Judging Criteria (100% Breakdown)

Judges evaluate every submission equally across five categories (20% each):

1. **Potential Impact (20%):** Does it solve a real problem for a real audience, and would developers actually use it?
2. **Technological Implementation (20%):** How thoroughly and skillfully does the project use Kiro (specs, hooks, steering, custom agents, Kiro Crew)?
3. **Design (20%):** Does it deliver a complete, intuitive, and polished product experience rather than a rough script?
4. **Innovation / Idea (20%):** How novel is the concept and how creatively are distinct technologies combined?
5. **Presentation (20%):** Does the <3-minute video clearly demonstrate the end-to-end workflow and communicate why the solution matters?