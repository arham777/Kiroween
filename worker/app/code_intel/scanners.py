"""Deterministic detection with Semgrep and Bandit (R2.1), normalised to one Finding shape (R2.2)."""

import asyncio
import json
from dataclasses import dataclass
from typing import Any

from app.code_intel.checkout import Checkout
from app.core.enums import Severity
from app.core.logging import log

_SEMGREP_SEVERITY = {"ERROR": Severity.HIGH, "WARNING": Severity.MEDIUM, "INFO": Severity.LOW}
_BANDIT_SEVERITY = {"HIGH": Severity.HIGH, "MEDIUM": Severity.MEDIUM, "LOW": Severity.LOW}
_EXCLUDES = ["node_modules", ".venv", "dist", "build", ".next"]


@dataclass(frozen=True, slots=True)
class Finding:
    checker: str
    rule_code: str
    severity: Severity
    title: str
    file_path: str
    line_start: int
    line_end: int
    explanation: str
    snippet: str


async def _run_json(args: list[str], cwd: str) -> dict[str, Any]:
    proc = await asyncio.create_subprocess_exec(
        *args, cwd=cwd, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE
    )
    stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=600)
    # Both tools exit non-zero when they find something; only unparseable output is a failure.
    try:
        parsed: dict[str, Any] = json.loads(stdout or b"{}")
    except json.JSONDecodeError as exc:
        raise RuntimeError(f"{args[0]} returned unreadable output: {stderr.decode(errors='replace')[:500]}") from exc
    return parsed


def _short_title(text: str) -> str:
    first = text.strip().split(". ")[0].rstrip(".")
    return first[:90]


async def semgrep(checkout: Checkout) -> list[Finding]:
    args = ["semgrep", "scan", "--config", "p/default", "--json", "--quiet", "--metrics", "off"]
    for name in _EXCLUDES:
        args += ["--exclude", name]
    report = await _run_json(args, str(checkout.root))
    findings = []
    for item in report.get("results", []):
        extra = item.get("extra", {})
        message = extra.get("message", "")
        findings.append(
            Finding(
                checker="semgrep",
                rule_code=item["check_id"].rsplit(".", 1)[-1],
                severity=_SEMGREP_SEVERITY.get(extra.get("severity", ""), Severity.LOW),
                title=_short_title(message),
                file_path=item["path"],
                line_start=item["start"]["line"],
                line_end=item["end"]["line"],
                explanation=message,
                snippet=extra.get("lines", ""),
            )
        )
    return findings


async def bandit(checkout: Checkout) -> list[Finding]:
    # B101 (assert) only fires on tests and is noise for a fixer.
    args = [
        "bandit",
        "-r",
        ".",
        "-f",
        "json",
        "-q",
        "-s",
        "B101",
        "-x",
        ",".join(f"./{n}" for n in _EXCLUDES),
    ]
    report = await _run_json(args, str(checkout.root))
    findings = []
    for item in report.get("results", []):
        lines = item.get("line_range") or [item["line_number"]]
        severity = _BANDIT_SEVERITY.get(item["issue_severity"], Severity.LOW)
        if severity is Severity.HIGH and item.get("issue_confidence") == "HIGH":
            severity = Severity.CRITICAL
        findings.append(
            Finding(
                checker="bandit",
                rule_code=item["test_id"],
                severity=severity,
                title=_short_title(item["issue_text"]),
                file_path=item["filename"].removeprefix("./"),
                line_start=min(lines),
                line_end=max(lines),
                explanation=item["issue_text"],
                snippet=item.get("code", ""),
            )
        )
    return findings


async def scan(checkout: Checkout) -> list[Finding]:
    results = await asyncio.gather(semgrep(checkout), bandit(checkout), return_exceptions=True)
    findings: list[Finding] = []
    for result in results:
        if isinstance(result, BaseException):
            log.warning("scan.tool_failed", error=str(result))
            continue
        findings += result
    if all(isinstance(r, BaseException) for r in results):
        raise RuntimeError("Both Semgrep and Bandit failed to run.")
    # The same line flagged by both tools is one violation.
    unique = {(f.file_path, f.line_start): f for f in sorted(findings, key=lambda f: f.checker, reverse=True)}
    return [f for f in unique.values() if (checkout.root / f.file_path).is_file()]
