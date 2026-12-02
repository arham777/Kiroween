"""Decide how to install and check a repository from the files it has (design.md §6)."""

import json
from dataclasses import dataclass
from pathlib import Path

from app.sandbox.limits import NODE_IMAGE, PYTHON_IMAGE


@dataclass(frozen=True, slots=True)
class Plan:
    base_image: str
    install: list[list[str]]
    checks: list[list[str]]


def _python_plan(root: Path) -> Plan:
    install = [["pip", "install", "--no-cache-dir", "pytest", "ruff"]]
    if (root / "requirements.txt").is_file():
        install.append(["pip", "install", "--no-cache-dir", "-r", "requirements.txt"])
    elif (root / "pyproject.toml").is_file():
        install.append(["pip", "install", "--no-cache-dir", "."])
    has_tests = (root / "tests").is_dir() or any(root.glob("test_*.py")) or (root / "pytest.ini").is_file()
    tests = (
        ["python", "-m", "pytest", "-q", "-p", "no:cacheprovider"]
        if has_tests
        else ["python", "-m", "compileall", "-q", "."]
    )
    return Plan(
        PYTHON_IMAGE,
        install,
        [["ruff", "check", "--select", "E9,F63,F7,F82", "--no-cache", "."], tests],
    )


def _node_plan(root: Path) -> Plan:
    package = json.loads((root / "package.json").read_text(encoding="utf-8"))
    if (root / "pnpm-lock.yaml").is_file():
        install = [["corepack", "enable"], ["pnpm", "install", "--frozen-lockfile"]]
        runner = "pnpm"
    elif (root / "yarn.lock").is_file():
        install = [["corepack", "enable"], ["yarn", "install", "--frozen-lockfile"]]
        runner = "yarn"
    else:
        install = [["npm", "ci" if (root / "package-lock.json").is_file() else "install"]]
        runner = "npm"
    scripts = package.get("scripts", {})
    checks = [[runner, "run", name] for name in ("lint", "test") if name in scripts]
    return Plan(NODE_IMAGE, install, checks or [["node", "--check", package.get("main", "index.js")]])


def plan_for(root: Path) -> Plan:
    if (root / "package.json").is_file() and not (root / "pyproject.toml").is_file():
        return _node_plan(root)
    return _python_plan(root)
