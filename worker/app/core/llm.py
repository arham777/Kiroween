"""A chain of free OpenAI-compatible providers (design.md §4.1).

A call goes to the first provider in LLM_CHAIN and moves on after a rate limit, an exhausted quota,
a too-long prompt or output that does not match the schema. No retry code of our own beyond that.
"""

import re
import time
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Protocol, TypeVar

import openai
from pydantic import BaseModel, ValidationError

from app.core.logging import log
from app.core.settings import Settings

PROVIDER_URLS = {
    "openrouter": "https://openrouter.ai/api/v1",
    "groq": "https://api.groq.com/openai/v1",
    "aistudio": "https://generativelanguage.googleapis.com/v1beta/openai/",
}

T = TypeVar("T", bound=BaseModel)


class LLMExhausted(Exception):
    """Every provider in the chain refused this call."""


@dataclass(frozen=True, slots=True)
class CallRecord:
    task: str
    provider: str
    model: str
    tokens_in: int
    tokens_out: int
    ms: int
    ok: bool


OnCall = Callable[[CallRecord], Awaitable[None]]


class LLM(Protocol):
    async def complete(self, task: str, system: str, user: str, schema: type[T], on_call: OnCall) -> T: ...


@dataclass(frozen=True, slots=True)
class ChainEntry:
    provider: str
    model: str


def parse_chain(chain: str) -> list[ChainEntry]:
    entries = []
    for item in filter(None, (part.strip() for part in chain.split(","))):
        provider, _, model = item.partition(":")
        if provider not in PROVIDER_URLS or not model:
            raise ValueError(
                f"LLM_CHAIN entry {item!r} must be <provider>:<model>, provider one of {list(PROVIDER_URLS)}"
            )
        entries.append(ChainEntry(provider, model))
    return entries


_FENCE = re.compile(r"^```(?:json)?\s*|\s*```$")
_DAILY_LIMIT = re.compile(r"per day|daily|free-models-per-day|quota", re.IGNORECASE)


def _strip_fences(text: str) -> str:
    return _FENCE.sub("", text.strip())


class ChainLLM:
    def __init__(
        self,
        entries: list[ChainEntry],
        clients: dict[str, openai.AsyncOpenAI],
        data_collection: str,
    ) -> None:
        self._entries = [e for e in entries if e.provider in clients]
        self._clients = clients
        self._data_collection = data_collection
        # ponytail: in-memory, per model (providers meter each model separately), resets on restart
        self._exhausted_on: dict[str, str] = {}

    def _is_exhausted(self, entry: ChainEntry) -> bool:
        return self._exhausted_on.get(f"{entry.provider}:{entry.model}") == datetime.now(UTC).date().isoformat()

    async def complete(self, task: str, system: str, user: str, schema: type[T], on_call: OnCall) -> T:
        instructions = (
            f"{system}\n\nReply with one JSON object only, matching this JSON Schema:\n{schema.model_json_schema()}"
        )
        for entry in self._entries:
            if self._is_exhausted(entry):
                continue
            started = time.monotonic()
            tokens_in = tokens_out = 0
            try:
                extra = (
                    {"provider": {"data_collection": self._data_collection}} if entry.provider == "openrouter" else None
                )
                response = await self._clients[entry.provider].chat.completions.create(
                    model=entry.model,
                    messages=[
                        {"role": "system", "content": instructions},
                        {"role": "user", "content": user},
                    ],
                    response_format={"type": "json_object"},
                    extra_body=extra,
                )
                if response.usage:
                    tokens_in, tokens_out = (
                        response.usage.prompt_tokens,
                        response.usage.completion_tokens,
                    )
                content = response.choices[0].message.content or ""
                result = schema.model_validate_json(_strip_fences(content))
            except openai.RateLimitError as exc:
                if _DAILY_LIMIT.search(str(exc)):
                    self._exhausted_on[f"{entry.provider}:{entry.model}"] = datetime.now(UTC).date().isoformat()
                await self._record(on_call, task, entry, started, tokens_in, tokens_out, ok=False)
                log.warning("llm.rate_limited", provider=entry.provider, model=entry.model)
                continue
            except (
                openai.APIStatusError,
                openai.APIConnectionError,
                ValidationError,
                IndexError,
            ) as exc:
                await self._record(on_call, task, entry, started, tokens_in, tokens_out, ok=False)
                log.warning(
                    "llm.call_failed",
                    provider=entry.provider,
                    model=entry.model,
                    error=type(exc).__name__,
                )
                continue
            await self._record(on_call, task, entry, started, tokens_in, tokens_out, ok=True)
            return result
        raise LLMExhausted(f"Every free model provider refused the {task} call.")

    @staticmethod
    async def _record(
        on_call: OnCall,
        task: str,
        entry: ChainEntry,
        started: float,
        tokens_in: int,
        tokens_out: int,
        *,
        ok: bool,
    ) -> None:
        ms = int((time.monotonic() - started) * 1000)
        await on_call(CallRecord(task, entry.provider, entry.model, tokens_in, tokens_out, ms, ok))


def build_llm(settings: Settings) -> ChainLLM:
    keys = {
        "openrouter": settings.openrouter_api_key,
        "groq": settings.groq_api_key,
        "aistudio": settings.aistudio_api_key,
    }
    clients = {
        provider: openai.AsyncOpenAI(
            base_url=PROVIDER_URLS[provider],
            api_key=key.get_secret_value(),
            max_retries=2,
            timeout=120,
        )
        for provider, key in keys.items()
        if key is not None and key.get_secret_value()
    }
    return ChainLLM(parse_chain(settings.llm_chain), clients, settings.llm_data_collection)
