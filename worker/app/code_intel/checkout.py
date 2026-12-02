"""Clone a branch, read its rule docs, and find the files a fix may touch (R1.1)."""

import re
import shutil
from dataclasses import dataclass
from pathlib import Path

from app.core.git import run_git
from app.core.limits import MAX_REPO_BYTES, MAX_REPO_FILES

RULE_DOC_NAMES = ("README.md", "CONTRIBUTING.md", ".cursorrules", "AGENTS.md", "CLAUDE.md")
SOURCE_SUFFIXES = {".py", ".ts", ".tsx", ".js", ".jsx"}


class RepoTooLarge(Exception):
    pass


@dataclass(frozen=True, slots=True)
class Checkout:
    root: Path
    workdir: Path
    repo: str
    branch: str
    sha: str


async def clone(repo: str, branch: str, token: str, workdir: Path) -> Checkout:
    root = workdir / "repo"
    if root.exists():
        shutil.rmtree(root)
    workdir.mkdir(parents=True, exist_ok=True)
    url = f"https://github.com/{repo}.git"
    await run_git(
        ["clone", "--depth", "1", "--branch", branch, url, str(root)],
        cwd=workdir,
        token=token,
        workdir=workdir,
    )
    files = [p for p in root.rglob("*") if p.is_file() and ".git" not in p.parts]
    if len(files) > MAX_REPO_FILES or sum(p.stat().st_size for p in files) > MAX_REPO_BYTES:
        raise RepoTooLarge(f"{repo} is larger than {MAX_REPO_FILES} files or {MAX_REPO_BYTES // 2**20} MB.")
    sha = (await run_git(["rev-parse", "HEAD"], cwd=root)).strip()
    # Commits made later are Guardian's own, inside this throwaway checkout.
    await run_git(["config", "user.name", "Guardian"], cwd=root)
    await run_git(["config", "user.email", "guardian@users.noreply.github.com"], cwd=root)
    return Checkout(root=root, workdir=workdir, repo=repo, branch=branch, sha=sha)


def count_source_files(checkout: Checkout) -> int:
    return sum(1 for p in checkout.root.rglob("*") if p.suffix in SOURCE_SUFFIXES and ".git" not in p.parts)


def rule_docs(checkout: Checkout) -> dict[str, str]:
    paths = [checkout.root / name for name in RULE_DOC_NAMES]
    paths += sorted((checkout.root / ".kiro" / "steering").glob("*.md"))
    return {
        str(p.relative_to(checkout.root)).replace("\\", "/"): p.read_text(encoding="utf-8", errors="replace")
        for p in paths
        if p.is_file()
    }


def related_files(checkout: Checkout, path: str, limit: int = 3) -> list[str]:
    """The violating file plus test files that mention its module (design.md §3.4 allowed_paths)."""
    module = Path(path).stem
    pattern = re.compile(rf"\b{re.escape(module)}\b")
    tests = []
    for candidate in sorted(checkout.root.rglob("test*")):
        if not candidate.is_file() or candidate.suffix not in SOURCE_SUFFIXES or ".git" in candidate.parts:
            continue
        if pattern.search(candidate.read_text(encoding="utf-8", errors="replace")):
            tests.append(str(candidate.relative_to(checkout.root)).replace("\\", "/"))
        if len(tests) == limit:
            break
    return [path, *tests]


def read_files(checkout: Checkout, paths: list[str]) -> dict[str, str]:
    return {
        p: (checkout.root / p).read_text(encoding="utf-8", errors="replace")
        for p in paths
        if (checkout.root / p).is_file()
    }


def discard(checkout: Checkout) -> None:
    shutil.rmtree(checkout.root, ignore_errors=True)
