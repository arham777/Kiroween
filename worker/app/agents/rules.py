"""Learn a repository's own rules from its documentation (R1.2)."""

from pathlib import Path

from pydantic import BaseModel

from app.core.limits import RULE_DOCS_MAX_CHARS
from app.core.llm import LLM, OnCall

_PROMPT = (Path(__file__).parent / "prompts" / "rules.md").read_text(encoding="utf-8")


class LearnedRule(BaseModel):
    text: str
    source_path: str
    quote: str


class LearnedRules(BaseModel):
    rules: list[LearnedRule]


async def learn(llm: LLM, docs: dict[str, str], on_call: OnCall) -> list[LearnedRule]:
    if not docs:
        return []
    body = "\n\n".join(f"=== {path} ===\n{text}" for path, text in docs.items())[:RULE_DOCS_MAX_CHARS]
    result = await llm.complete("rules", _PROMPT, body, LearnedRules, on_call)
    # Drop anything the model attributed to a file it was never shown.
    return [rule for rule in result.rules if rule.source_path in docs]
