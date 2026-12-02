"""Propose a minimal fix as exact search/replace edits (R3, design.md §3.4)."""

from dataclasses import dataclass
from pathlib import Path

from pydantic import BaseModel

from app.core.limits import FIX_CONTEXT_MAX_CHARS
from app.core.llm import LLM, OnCall

_PROMPT = (Path(__file__).parent / "prompts" / "fixer.md").read_text(encoding="utf-8")


class Edit(BaseModel):
    path: str
    find: str
    replace: str


class FixProposal(BaseModel):
    root_cause: str
    edits: list[Edit]


@dataclass(frozen=True, slots=True)
class ViolationBrief:
    title: str
    file_path: str
    line_start: int
    line_end: int
    explanation: str


async def propose(
    llm: LLM,
    violation: ViolationBrief,
    files: dict[str, str],
    rules: list[str],
    last_error: str | None,
    on_call: OnCall,
) -> FixProposal:
    parts = [
        f"Violation: {violation.title}",
        f"Where: {violation.file_path} lines {violation.line_start}-{violation.line_end}",
        f"Why it was flagged: {violation.explanation}",
        "Repository rules:\n" + ("\n".join(f"- {rule}" for rule in rules) or "- (none documented)"),
    ]
    if last_error:
        parts.append(f"The previous attempt failed its tests with:\n{last_error}")
    parts.append("Files you may edit:\n" + "\n\n".join(f"=== {path} ===\n{text}" for path, text in files.items()))
    return await llm.complete("fixer", _PROMPT, "\n\n".join(parts)[:FIX_CONTEXT_MAX_CHARS], FixProposal, on_call)
