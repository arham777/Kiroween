"""Container limits for every verify run (design.md §6, property 5)."""

from typing import Any

WORK_DIR = "/work"
WALL_CLOCK_SECONDS = 300

# ponytail: tags, not digests, for the demo; pin each to its multi-arch index digest before strangers use it
PYTHON_IMAGE = "python:3.12-slim"
NODE_IMAGE = "node:22-slim"

VERIFY_LIMITS: dict[str, Any] = {
    "network_mode": "none",
    "mem_limit": "2g",
    "nano_cpus": 2_000_000_000,
    "pids_limit": 512,
    "cap_drop": ["ALL"],
    "security_opt": ["no-new-privileges"],
    "user": "1000:1000",
    "working_dir": WORK_DIR,
}
