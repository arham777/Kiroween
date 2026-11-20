
# Requirements Document — Agentic PR & Architecture Guardian

## Introduction

The Agentic PR & Architecture Guardian is a multi-agent platform that connects to a GitHub repository, learns its architectural rules and security standards, detects violations, generates minimal fixes, verifies patches inside an isolated Docker sandbox, and opens a ready-to-review Pull Request.

## Requirements

### Requirement 1: Repository Ingestion & Rule Learning

**User Story:** As a developer, I want to connect a GitHub repository URL so that the system indexes its codebase structure and extracts its architectural rules.

#### Acceptance Criteria

1. WHEN a user submits a valid GitHub repository URL and access token THE SYSTEM SHALL clone the repository into a workspace and parse source files using Tree-sitter AST.
2. WHEN documentation or rule files (`README.md`, `.kiro/steering/`, `.cursorrules`, `CONTRIBUTING.md`) exist in the repository THE SYSTEM SHALL extract architectural rules and store codebase embeddings in PostgreSQL (`pgvector`).

### Requirement 2: Architectural & Security Violation Detection

**User Story:** As a maintainer, I want the system to scan the repository for both security vulnerabilities and architectural drift so that hidden issues are caught automatically.

#### Acceptance Criteria

1. WHEN a repository scan is triggered THE SYSTEM SHALL execute static security rules via Semgrep/Bandit and architectural checks via the Architect Agent.
2. WHEN a violation is detected THE SYSTEM SHALL output a structured finding containing `file_path`, `line_start`, `line_end`, `severity`, `rule_violated`, and `explanation`.

### Requirement 3: RAG-Assisted Patch Generation

**User Story:** As a developer, I want an AI Fixer Agent to generate minimal code patches with full cross-file context so that fixes do not break dependent modules.

#### Acceptance Criteria

1. WHEN a confirmed violation is passed to the Fixer Agent THE SYSTEM SHALL retrieve related symbol definitions and callers from `pgvector` before generating a unified diff patch.
2. WHEN generating a patch THE SYSTEM SHALL restrict changes strictly to the affected files and preserve existing formatting and unrelated logic.

### Requirement 4: Isolated Docker Sandbox Verification

**User Story:** As a maintainer, I want every AI-generated patch tested inside an isolated Docker container before any Pull Request is opened.

#### Acceptance Criteria

1. WHEN a patch is generated THE SYSTEM SHALL spin up an ephemeral Docker container with network isolation, apply the patch, and run the repository's linter and test suite.
2. IF tests or linters fail in the sandbox THE SYSTEM SHALL feed the stderr output back to the Fixer Agent for up to 2 retry iterations before marking the fix as failed.

### Requirement 5: Automated GitHub PR Creation & Live Dashboard

**User Story:** As a developer, I want verified fixes submitted as clean Pull Requests and visible in a live web dashboard.

#### Acceptance Criteria

1. WHEN sandbox verification passes THE SYSTEM SHALL create a new branch, commit the verified patch, and open a GitHub Pull Request detailing the violation, root cause, and test verification summary.
2. WHILE the pipeline runs THE SYSTEM SHALL stream live agent step logs and diff previews to the Next.js dashboard.
