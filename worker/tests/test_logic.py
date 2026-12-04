"""Checks for the worker logic that needs no database, Docker or network."""

import subprocess
import time
from pathlib import Path
from types import SimpleNamespace
from typing import Any

import httpx
import openai
import pytest
from pydantic import BaseModel, SecretStr

from app.code_intel.checkout import Checkout, related_files
from app.code_intel.edits import EditRejected, apply_edits, revert
from app.code_intel.scanners import Finding, _rated, _short_title, merge_duplicates
from app.core.enums import Severity
from app.core.llm import CallRecord, ChainEntry, ChainLLM, LLMExhausted, parse_chain
from app.core.settings import Settings
from app.main import is_authorised
from app.pipeline.pull_requests import VerifiedFix, compose_body, fix_branch_name
from app.pipeline.run import RunTimeSpent, ensure_time_left, github_token_for
from app.pipeline.runs import Run
from app.sandbox import local
from app.sandbox.commands import plan_for


class Answer(BaseModel):
    value: int


class FakeCompletions:
    def __init__(self, outcome: str | Exception) -> None:
        self.outcome = outcome
        self.calls = 0

    async def create(self, **_: Any) -> Any:
        self.calls += 1
        if isinstance(self.outcome, Exception):
            raise self.outcome
        message = SimpleNamespace(content=self.outcome)
        return SimpleNamespace(choices=[SimpleNamespace(message=message)], usage=None)


def fake_client(outcome: str | Exception) -> Any:
    return SimpleNamespace(chat=SimpleNamespace(completions=FakeCompletions(outcome)))


def rate_limit(message: str) -> openai.RateLimitError:
    response = httpx.Response(429, request=httpx.Request("POST", "https://x"))
    return openai.RateLimitError(message, response=response, body=None)


async def test_chain_moves_to_next_provider_and_skips_an_exhausted_one_for_the_day() -> None:
    records: list[CallRecord] = []

    async def on_call(record: CallRecord) -> None:
        records.append(record)

    first = fake_client(rate_limit("Rate limit exceeded: free-models-per-day"))
    second = fake_client('```json\n{"value": 7}\n```')
    llm = ChainLLM(
        [ChainEntry("openrouter", "a"), ChainEntry("groq", "b")], {"openrouter": first, "groq": second}, "allow"
    )

    assert (await llm.complete("t", "sys", "user", Answer, on_call)).value == 7
    assert (await llm.complete("t", "sys", "user", Answer, on_call)).value == 7
    assert first.chat.completions.calls == 1  # skipped on the second call: its daily limit was hit
    assert [r.ok for r in records] == [False, True, True]


async def test_chain_raises_when_every_provider_refuses() -> None:
    async def on_call(_: CallRecord) -> None:
        return None

    llm = ChainLLM([ChainEntry("groq", "b")], {"groq": fake_client("not json")}, "allow")
    with pytest.raises(LLMExhausted):
        await llm.complete("t", "sys", "user", Answer, on_call)


def test_parse_chain_rejects_unknown_provider() -> None:
    assert parse_chain("groq:m1, aistudio:m2") == [ChainEntry("groq", "m1"), ChainEntry("aistudio", "m2")]
    with pytest.raises(ValueError, match="provider"):
        parse_chain("nope:model")


def make_checkout(tmp_path: Path, files: dict[str, str]) -> Checkout:
    for name, text in files.items():
        (tmp_path / name).parent.mkdir(parents=True, exist_ok=True)
        (tmp_path / name).write_text(text)
    subprocess.run(["git", "init", "-q"], cwd=tmp_path, check=True)  # noqa: S607
    subprocess.run(["git", "add", "."], cwd=tmp_path, check=True)  # noqa: S607
    return Checkout(root=tmp_path, workdir=tmp_path, repo="o/r", branch="main", sha="x")


async def test_edits_outside_allowed_paths_or_ambiguous_are_rejected(tmp_path: Path) -> None:
    checkout = make_checkout(tmp_path, {"a.py": "x = 1\nx = 1\n", "b.py": "y = 2\n"})
    edit = SimpleNamespace
    with pytest.raises(EditRejected, match="outside"):
        await apply_edits(checkout, [edit(path="b.py", find="y", replace="z")], allowed=["a.py"])
    with pytest.raises(EditRejected, match="2 times"):
        await apply_edits(checkout, [edit(path="a.py", find="x = 1", replace="x = 2")], allowed=["a.py"])


async def test_edit_applies_produces_a_diff_and_reverts(tmp_path: Path) -> None:
    checkout = make_checkout(tmp_path, {"a.py": "x = 1\n"})
    patch = await apply_edits(checkout, [SimpleNamespace(path="a.py", find="x = 1", replace="x = 2")], allowed=["a.py"])
    assert "+x = 2" in patch.diff
    revert(checkout, patch)
    assert (tmp_path / "a.py").read_text() == "x = 1\n"


def test_related_files_include_tests_that_mention_the_module(tmp_path: Path) -> None:
    checkout = make_checkout(
        tmp_path, {"app/users.py": "", "tests/test_users.py": "from app import users\n", "tests/test_other.py": ""}
    )
    assert related_files(checkout, "app/users.py") == ["app/users.py", "tests/test_users.py"]


def test_plan_picks_pytest_when_tests_exist_and_compileall_when_not(tmp_path: Path) -> None:
    (tmp_path / "requirements.txt").write_text("fastapi\n")
    assert plan_for(tmp_path).checks[-1][:3] == ["python", "-m", "compileall"]
    (tmp_path / "tests").mkdir()
    assert plan_for(tmp_path).checks[-1][:3] == ["python", "-m", "pytest"]


def test_doorbell_accepts_only_the_exact_secret() -> None:
    assert is_authorised("Bearer s3cret", "s3cret")
    assert not is_authorised("Bearer wrong", "s3cret")
    assert not is_authorised(None, "s3cret")


def test_pr_body_lists_each_fix_and_the_left_out_count() -> None:
    fix = VerifiedFix(1, "Raw SQL in route", "api/users.py", "Moved the query.", 12, 30)
    body = compose_body(48, [fix], failed_count=2, skipped_count=0, sealed=True)
    assert "### Raw SQL in route" in body and "12 tests passed" in body and "2 other fixes failed" in body
    assert "no network" in body and "not attempted" not in body


def test_pr_body_tells_skipped_from_failed_and_local_from_sealed() -> None:
    fix = VerifiedFix(7, "Shell call", "app/backup.py", "Used an argument list.", 4, 2)
    body = compose_body(8, [fix], failed_count=0, skipped_count=2, sealed=False)
    assert "2 other violations were not attempted" in body
    assert "failed the sandbox" not in body
    assert "local test mode (not a sealed container)" in body and "no network" not in body


async def test_edit_that_silences_the_scanner_is_rejected(tmp_path: Path) -> None:
    checkout = make_checkout(tmp_path, {"a.py": "run(cmd, shell=True)\n"})
    silenced = SimpleNamespace(path="a.py", find="run(cmd, shell=True)", replace="run(cmd, shell=True)  # nosec")
    with pytest.raises(EditRejected, match="silence"):
        await apply_edits(checkout, [silenced], allowed=["a.py"])


def test_injection_weaknesses_are_never_below_high() -> None:
    assert _rated(Severity.LOW, "CWE-89") is Severity.HIGH
    assert _rated(Severity.MEDIUM, "CWE-798") is Severity.HIGH
    assert _rated(Severity.CRITICAL, "CWE-78") is Severity.CRITICAL
    assert _rated(Severity.LOW, "CWE-327") is Severity.LOW
    assert _rated(Severity.LOW, None) is Severity.LOW


def test_run_time_limit_stops_only_after_the_deadline() -> None:
    ensure_time_left(time.monotonic() + 60)
    with pytest.raises(RunTimeSpent, match="40-minute time limit"):
        ensure_time_left(time.monotonic() - 1)


def test_local_sandbox_installs_with_uv_and_its_cache(tmp_path: Path) -> None:
    command = local._localise(["pip", "install", "--no-cache-dir", "-r", "requirements.txt"], tmp_path)
    assert Path(command[0]).stem == "uv"
    assert command[1:4] == ["pip", "install", "-r"]
    assert "--no-cache-dir" not in command
    assert command[-2] == "--python" and ".guardian-venv" in command[-1]


def _finding(checker: str, rule: str, line: int, severity: Severity, cwe: str | None) -> Finding:
    return Finding(checker, rule, severity, "t", "app/accounts.py", line, line, f"{rule} message.", "", cwe)


def test_two_tools_on_one_sql_injection_become_one_violation() -> None:
    bandit = _finding("bandit", "B608", 15, Severity.HIGH, "CWE-89")
    semgrep = _finding("semgrep", "sqlalchemy-execute-raw-query", 16, Severity.HIGH, "CWE-89")
    [merged] = merge_duplicates([semgrep, bandit])
    assert (merged.checker, merged.line_start, merged.line_end) == ("bandit", 15, 16)
    assert "Also reported by semgrep sqlalchemy-execute-raw-query at line 16." in merged.explanation


def test_different_weaknesses_or_distant_lines_stay_separate() -> None:
    sql = _finding("bandit", "B608", 15, Severity.HIGH, "CWE-89")
    shell = _finding("bandit", "B602", 16, Severity.CRITICAL, "CWE-78")
    far = _finding("semgrep", "raw-query", 40, Severity.HIGH, "CWE-89")
    assert len(merge_duplicates([sql, shell, far])) == 3


def test_long_titles_are_cut_at_a_word_with_an_ellipsis() -> None:
    message = (
        "Avoiding SQL string concatenation: untrusted input concatenated with raw SQL query can result in SQL Injection"
    )
    assert (
        _short_title(message)
        == "Avoiding SQL string concatenation: untrusted input concatenated with raw SQL query can…"
    )
    assert _short_title("Short message. More detail.") == "Short message"


def _run_without_installation() -> Run:
    return Run(id=1, repo_id=1, repo="owner/repo", branch="main", installation_id=None)


async def test_server_token_is_refused_when_the_app_is_set_up(monkeypatch: pytest.MonkeyPatch) -> None:
    settings = SimpleNamespace(github_app_id="123", github_token=SecretStr("ghp_server"))
    monkeypatch.setattr("app.pipeline.run.get_settings", lambda: settings)
    with pytest.raises(PermissionError, match="no GitHub App installation"):
        await github_token_for(_run_without_installation())


async def test_server_token_is_the_local_fallback_without_the_app(monkeypatch: pytest.MonkeyPatch) -> None:
    settings = SimpleNamespace(github_app_id="", github_token=SecretStr("ghp_server"))
    monkeypatch.setattr("app.pipeline.run.get_settings", lambda: settings)
    assert await github_token_for(_run_without_installation()) == "ghp_server"


def test_private_code_is_not_offered_for_training_by_default(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("LLM_DATA_COLLECTION", raising=False)
    settings = Settings(_env_file=None, database_url="postgresql://x", worker_wake_secret=SecretStr("s" * 16))  # type: ignore[call-arg]
    assert settings.llm_data_collection == "deny"


def test_fix_branch_names_differ_for_the_same_run_number() -> None:
    # Run #2 on production collided with guardian/run-2 left by a local run (2026-12-04).
    assert fix_branch_name(2, "a1b2c3") == "guardian/run-2-a1b2c3"
    assert fix_branch_name(2, "a1b2c3") != fix_branch_name(2, "d4e5f6")


def _finished(status: str, **overrides: Any) -> Any:
    from app.core.enums import RunStatus
    from app.pipeline.notify import Finished

    values: dict[str, Any] = {
        "id": 7,
        "status": RunStatus(status),
        "pr_url": None,
        "pr_number": None,
        "error": None,
        "full_name": "sana/ledger",
        "email": "sana@example.com",
        "found": 3,
        "fixed": 2,
    }
    return Finished(**{**values, **overrides})


def test_finished_email_names_the_outcome_and_links_the_pr_and_report() -> None:
    from app.pipeline.notify import compose

    run = _finished("review", pr_url="https://github.com/sana/ledger/pull/4", pr_number=4)
    email = compose(run, "https://guardian.example/")
    assert email.subject == "Guardian fixed 2 of 3 in sana/ledger"
    assert "Pull request #4: https://github.com/sana/ledger/pull/4" in email.text
    assert "Run and report: https://guardian.example/runs/7" in email.text
    assert 'href="https://github.com/sana/ledger/pull/4"' in email.html
    assert "2 of 3 fixes are ready to review" in email.html


def test_finished_email_explains_a_stopped_run_and_skips_links_it_does_not_have() -> None:
    from app.pipeline.notify import compose

    email = compose(_finished("error", error="This run reached its <40-minute> time limit."), "")
    assert email.subject == "Guardian run #7 on sana/ledger stopped"
    assert "40-minute> time limit" in email.text
    assert "Pull request" not in email.text and "Run and report" not in email.text
    # Text from the run is escaped in the HTML, never markup.
    assert "&lt;40-minute&gt;" in email.html and "<40-minute>" not in email.html


def test_email_message_has_sender_recipient_and_subject() -> None:
    from app.mail import build

    message = build("bot@example.com", "sana@example.com", "Hello", "Body")
    assert (message["From"], message["To"], message["Subject"]) == (
        "Guardian <bot@example.com>",
        "sana@example.com",
        "Hello",
    )


async def test_pool_checks_each_connection_so_a_neon_suspend_does_not_crash_the_worker(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from psycopg_pool import AsyncConnectionPool

    from app.core import db

    built: dict[str, Any] = {}

    class FakePool:
        check_connection = AsyncConnectionPool.check_connection

        def __init__(self, conninfo: str, **kwargs: Any) -> None:
            built.update(kwargs)

        async def open(self) -> None:
            return None

    monkeypatch.setattr(db, "AsyncConnectionPool", FakePool)
    await db.open_pool("postgresql://example")
    assert built["check"] is AsyncConnectionPool.check_connection
