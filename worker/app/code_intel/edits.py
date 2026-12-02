"""Apply search/replace edits inside allowed paths, keep them as a commit, or revert them (R3.2)."""

from collections.abc import Sequence
from dataclasses import dataclass
from typing import Protocol

from app.code_intel.checkout import Checkout
from app.core.git import run_git


class EditLike(Protocol):
    path: str
    find: str
    replace: str


class EditRejected(Exception):
    pass


# A fix must remove the weakness, not hide it from the scanner.
SUPPRESSION_MARKERS = ("nosec", "nosemgrep", "noqa: S", "eslint-disable", "@ts-ignore", "type: ignore")


def _adds_suppression(find: str, replace: str) -> str | None:
    return next((m for m in SUPPRESSION_MARKERS if m in replace and m not in find), None)


@dataclass(frozen=True, slots=True)
class Patch:
    files: dict[str, str]
    originals: dict[str, str]
    diff: str


async def apply_edits(checkout: Checkout, edits: Sequence[EditLike], allowed: list[str]) -> Patch:
    if not edits:
        raise EditRejected("The fix contained no edits.")
    contents: dict[str, str] = {}
    originals: dict[str, str] = {}
    for edit in edits:
        if edit.path not in allowed:
            raise EditRejected(f"The fix tried to edit {edit.path}, which is outside {allowed}.")
        marker = _adds_suppression(edit.find, edit.replace)
        if marker:
            raise EditRejected(f"The fix tried to silence the scanner with '{marker}' instead of fixing the code.")
        target = checkout.root / edit.path
        if edit.path not in contents:
            originals[edit.path] = target.read_text(encoding="utf-8")
            contents[edit.path] = originals[edit.path]
        matches = contents[edit.path].count(edit.find)
        if matches != 1:
            raise EditRejected(f"The text to replace in {edit.path} matched {matches} times instead of once.")
        contents[edit.path] = contents[edit.path].replace(edit.find, edit.replace, 1)
    for path, text in contents.items():
        (checkout.root / path).write_text(text, encoding="utf-8")
    diff = await run_git(["diff", "--", *contents], cwd=checkout.root)
    return Patch(files=contents, originals=originals, diff=diff)


async def keep(checkout: Checkout, patch: Patch, message: str) -> None:
    await run_git(["add", "--", *patch.files], cwd=checkout.root)
    await run_git(["commit", "-m", message], cwd=checkout.root)


def revert(checkout: Checkout, patch: Patch) -> None:
    for path, text in patch.originals.items():
        (checkout.root / path).write_text(text, encoding="utf-8")
