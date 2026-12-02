"""Run git with the token passed through GIT_ASKPASS, never in a URL or on disk (design.md §3.4)."""

import asyncio
import os
from pathlib import Path

_ASKPASS = """#!/bin/sh
case "$1" in
  Username*) echo x-access-token ;;
  *) echo "$GUARDIAN_GIT_TOKEN" ;;
esac
"""


class GitError(Exception):
    pass


def _askpass_script(workdir: Path) -> Path:
    script = workdir / "askpass.sh"
    if not script.exists():
        workdir.mkdir(parents=True, exist_ok=True)
        script.write_text(_ASKPASS)
        script.chmod(0o700)
    return script


async def run_git(args: list[str], cwd: Path, token: str | None = None, workdir: Path | None = None) -> str:
    env = {**os.environ, "GIT_TERMINAL_PROMPT": "0"}
    if token is not None and workdir is not None:
        env["GIT_ASKPASS"] = str(_askpass_script(workdir))
        env["GUARDIAN_GIT_TOKEN"] = token
    proc = await asyncio.create_subprocess_exec(
        "git",
        *args,
        cwd=cwd,
        env=env,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=300)
    if proc.returncode != 0:
        message = stderr.decode(errors="replace").strip()
        if token:
            message = message.replace(token, "[redacted]")
        raise GitError(f"git {args[0]} failed: {message}")
    return stdout.decode(errors="replace")
