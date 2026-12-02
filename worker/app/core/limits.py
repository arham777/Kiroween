"""Fixed limits. Constants, not settings: none of them change per deploy (coding-standards §2)."""

MAX_REPO_FILES = 3_000
MAX_REPO_BYTES = 50 * 1024 * 1024
MAX_VIOLATIONS_PER_RUN = 12
MAX_LLM_CALLS_PER_RUN = 40
# Checked before each fix, so one fix already under way (itself capped by its step timeouts) may finish.
MAX_RUN_SECONDS = 40 * 60
FIX_RETRIES = 2  # ponytail: constant for the demo; design.md §4.2 moves it to Settings
AUTO_OPEN_PR = True  # ponytail: constant for the demo; design.md §4.2 moves it to Settings
SWEEP_INTERVAL_SECONDS = 3_600
RULE_DOCS_MAX_CHARS = 40_000
FIX_CONTEXT_MAX_CHARS = 60_000
OUTPUT_TAIL_BYTES = 4_096
