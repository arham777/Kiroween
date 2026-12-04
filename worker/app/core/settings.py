"""The only place the worker reads its environment (architecture.md §4)."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str
    # Fallback for a developer's own repos; runs started through "Connect GitHub" use the app instead.
    github_token: SecretStr = SecretStr("")
    github_app_id: str = ""
    # The app's PEM private key; "\n" escapes are accepted so it fits on one .env line.
    github_app_private_key: SecretStr = SecretStr("")
    worker_wake_secret: SecretStr
    # Free models that passed a real fix task (2026-12-02), most reliable first; each has its own daily quota.
    # gpt-oss leads: Qwen's smaller per-minute token limit refused every full-size fixer prompt in run #2.
    llm_chain: str = ",".join(
        [
            "groq:openai/gpt-oss-120b",
            "groq:qwen/qwen3.8-27b",
            "aistudio:gemini-3.7-flash",
            "aistudio:gemini-3.5-flash-lite",
            "openrouter:nvidia/nemotron-3-ultra-550b-a55b:free",
            "aistudio:gemma-4-31b-it",
        ]
    )
    openrouter_api_key: SecretStr | None = None
    groq_api_key: SecretStr | None = None
    aistudio_api_key: SecretStr | None = None
    # deny: OpenRouter only routes to providers that do not keep prompts for training (private code).
    llm_data_collection: Literal["allow", "deny"] = "deny"
    # docker: sealed containers (design.md §6). local: same checks without Docker, own test repos only.
    sandbox_mode: Literal["docker", "local"] = "docker"
    wake_port: int = 8080
    # Finished-run emails through Gmail SMTP with an app password (free, no domain needed). Empty = no email.
    smtp_user: str = ""
    smtp_password: SecretStr = SecretStr("")
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 465
    # The web app's public address, for links in the email, e.g. https://kiroween-phi.vercel.app
    app_url: str = ""
    workdir: Path = Path("/tmp/guardian")  # noqa: S108  ponytail: per-run subfolders, wiped after each run


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]  # values come from the environment
