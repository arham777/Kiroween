"""SANDBOX_MODE=local: the same checks without Docker, for a developer's own test repository only.

NOT sealed: the repository's install scripts and tests run on this machine with full network access.
It exists so the pipeline can be exercised end to end before Docker is installed (design.md §6).
"""

import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from app.sandbox.commands import Plan
from app.sandbox.limits import WALL_CLOCK_SECONDS

_COPY_IGNORE = shutil.ignore_patterns(".git", "node_modules", ".venv", "__pycache__")
_VENV = ".guardian-venv"


def _venv_python(work: Path) -> Path:
    scripts = "Scripts" if sys.platform == "win32" else "bin"
    return work / _VENV / scripts / ("python.exe" if sys.platform == "win32" else "python")


def _uv() -> str:
    uv = shutil.which("uv")
    if uv is None:
        raise RuntimeError("SANDBOX_MODE=local needs uv on PATH (the worker's own toolchain).")
    return uv


def _localise(command: list[str], work: Path) -> list[str]:
    """Point python, pip and ruff at the private venv; resolve other tools (npm.cmd on Windows) on PATH."""
    python = str(_venv_python(work))
    head, *rest = command
    if head == "python":
        return [python, *rest]
    if head == "pip":
        # uv's shared download cache turns a ~50 s pip install into seconds; Docker mode keeps a clean pip.
        return [_uv(), "pip", *[arg for arg in rest if arg != "--no-cache-dir"], "--python", python]
    if head in {"ruff", "pytest"}:
        return [python, "-m", head, *rest]
    return [shutil.which(head) or head, *rest]


def _run(command: list[str], work: Path) -> tuple[int, str]:
    try:
        result = subprocess.run(  # noqa: S603  commands come from commands.py, never from the repository
            _localise(command, work), cwd=work, capture_output=True, timeout=WALL_CLOCK_SECONDS, check=False
        )
    except subprocess.TimeoutExpired:
        return 1, f"{' '.join(command)} ran longer than {WALL_CLOCK_SECONDS} s and was stopped."
    return result.returncode, (result.stdout + result.stderr).decode(errors="replace")


def prepare(root: Path, plan: Plan) -> Path:
    work = Path(tempfile.mkdtemp(prefix="guardian-local-"))
    shutil.copytree(root, work, ignore=_COPY_IGNORE, dirs_exist_ok=True)
    subprocess.run([_uv(), "venv", "--python", sys.executable, str(work / _VENV)], check=True, capture_output=True)  # noqa: S603
    for command in plan.install:
        code, output = _run(command, work)
        if code != 0:
            raise RuntimeError(f"Installing dependencies failed ({' '.join(command)}): {output[-2000:]}")
    return work


def run_checks(work: Path, plan: Plan, files: dict[str, str]) -> tuple[bool, str]:
    for name, text in files.items():
        (work / name).write_text(text, encoding="utf-8")
    output = ""
    for command in plan.checks:
        code, text = _run(command, work)
        output += f"$ {' '.join(command)}\n{text}\n"
        if code != 0:
            return False, output
    return True, output


def discard(work: Path) -> None:
    shutil.rmtree(work, ignore_errors=True)
