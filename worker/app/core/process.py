"""Run a child process without blocking the event loop.

A thread, not asyncio's subprocess API: on Windows psycopg's async driver needs the selector event loop,
which cannot spawn subprocesses. Threads work the same on Windows and Linux.
"""

import asyncio
import subprocess
from pathlib import Path


async def run_process(
    args: list[str], cwd: Path | str, env: dict[str, str] | None = None, limit_seconds: int = 300
) -> subprocess.CompletedProcess[bytes]:
    return await asyncio.to_thread(
        subprocess.run, args, cwd=cwd, env=env, capture_output=True, timeout=limit_seconds, check=False
    )
