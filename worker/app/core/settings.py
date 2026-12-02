"""The only place the worker reads its environment (architecture.md §4)."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str
    github_token: SecretStr
    worker_wake_secret: SecretStr
    llm_chain: str = "groq:openai/gpt-oss-120b,openrouter:google/gemma-4-31b-it:free"
    openrouter_api_key: SecretStr | None = None
    groq_api_key: SecretStr | None = None
    aistudio_api_key: SecretStr | None = None
    llm_data_collection: Literal["allow", "deny"] = "allow"
    wake_port: int = 8080
    workdir: Path = Path("/tmp/guardian")  # noqa: S108  ponytail: per-run subfolders, wiped after each run


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]  # values come from the environment
