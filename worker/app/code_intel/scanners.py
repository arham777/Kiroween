"""Deterministic detection with Semgrep and Bandit (R2.1), normalised to one Finding shape (R2.2)."""

import asyncio
import json
from dataclasses import dataclass, replace
from typing import Any

from app.code_intel.checkout import Checkout
from app.core.enums import SEVERITY_ORDER, Severity
from app.core.logging import log
from app.core.process import run_process

_SEMGREP_SEVERITY = {"ERROR": Severity.HIGH, "WARNING": Severity.MEDIUM, "INFO": Severity.LOW}
_BANDIT_SEVERITY = {"HIGH": Severity.HIGH, "MEDIUM": Severity.MEDIUM, "LOW": Severity.LOW}
_EXCLUDES = ["node_modules", ".venv", "dist", "build", ".next"]
# High-confidence defaults plus OWASP Top 10 and hardcoded secrets. p/security-audit is left out on purpose:
# its moderate-confidence rules flood a fixer with findings people would not act on.
SEMGREP_CONFIGS = ["p/default", "p/owasp-top-ten", "p/secrets"]
TITLE_MAX_CHARS = 90
NEAR_LINES = 3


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
    cwe: str | None


def _clean_path(path: str) -> str:
    return path.replace("\\", "/").removeprefix("./")


# Weaknesses that are injection, code execution or leaked credentials are never below high, whatever
# label the tool gives them: the 2025 CWE Top 25 ranks them among the most exploited.
_HIGH_AT_LEAST = {
    "CWE-22",
    "CWE-77",
    "CWE-78",
    "CWE-89",
    "CWE-94",
    "CWE-95",
    "CWE-259",
    "CWE-502",
    "CWE-798",
    "CWE-918",
}


def _rated(severity: Severity, cwe: str | None) -> Severity:
    if cwe in _HIGH_AT_LEAST and SEVERITY_ORDER[severity] > SEVERITY_ORDER[Severity.HIGH]:
        return Severity.HIGH
    return severity


def _with_cwe(cwe: str | None, message: str) -> str:
    return f"{cwe}. {message}" if cwe else message


async def _run_json(args: list[str], cwd: str) -> dict[str, Any]:
    result = await run_process(args, cwd=cwd, limit_seconds=600)
    stdout, stderr = result.stdout, result.stderr
    # Both tools exit non-zero when they find something; only unparseable output is a failure.
    try:
        parsed: dict[str, Any] = json.loads(stdout or b"{}")
    except json.JSONDecodeError as exc:
        raise RuntimeError(f"{args[0]} returned unreadable output: {stderr.decode(errors='replace')[:500]}") from exc
    return parsed


def _short_title(text: str) -> str:
    first = text.strip().split(". ")[0].rstrip(".")
    if len(first) <= TITLE_MAX_CHARS:
        return first
    # Cut at a word boundary; the full message stays in the explanation.
    return first[: TITLE_MAX_CHARS - 1].rsplit(" ", 1)[0].rstrip(" ,;:") + "…"


async def semgrep(checkout: Checkout, paths: list[str]) -> list[Finding]:
    args = ["semgrep", "scan", "--json", "--quiet", "--metrics", "off"]
    for config in SEMGREP_CONFIGS:
        args += ["--config", config]
    for name in _EXCLUDES:
        args += ["--exclude", name]
    report = await _run_json([*args, *paths], str(checkout.root))
    findings = []
    for item in report.get("results", []):
        extra = item.get("extra", {})
        message = extra.get("message", "")
        cwes = extra.get("metadata", {}).get("cwe") or []
        cwe = (cwes[0] if isinstance(cwes, list) and cwes else cwes or None) or None
        cwe = cwe.split(":")[0] if isinstance(cwe, str) else None
        findings.append(
            Finding(
                checker="semgrep",
                rule_code=item["check_id"].rsplit(".", 1)[-1],
                severity=_rated(_SEMGREP_SEVERITY.get(extra.get("severity", ""), Severity.LOW), cwe),
                title=_short_title(message),
                file_path=_clean_path(item["path"]),
                line_start=item["start"]["line"],
                line_end=item["end"]["line"],
                explanation=_with_cwe(cwe, message),
                snippet=extra.get("lines", ""),
                cwe=cwe,
            )
        )
    return findings


async def bandit(checkout: Checkout, paths: list[str]) -> list[Finding]:
    # B101 (assert) fires on tests; B403/B404 only say a module is imported. None gives a fixer anything to fix.
    args = [
        "bandit",
        "-r",
        *paths,
        "-f",
        "json",
        "-q",
        "-s",
        "B101,B403,B404",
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
        cwe_id = (item.get("issue_cwe") or {}).get("id")
        cwe = f"CWE-{cwe_id}" if cwe_id else None
        findings.append(
            Finding(
                checker="bandit",
                rule_code=item["test_id"],
                severity=_rated(severity, cwe),
                title=_short_title(item["issue_text"]),
                file_path=_clean_path(item["filename"]),
                line_start=min(lines),
                line_end=max(lines),
                explanation=_with_cwe(cwe, item["issue_text"]),
                snippet=item.get("code", ""),
                cwe=cwe,
            )
        )
    return findings


def _same_problem(a: Finding, b: Finding) -> bool:
    if a.file_path != b.file_path:
        return False
    if a.line_start == b.line_start:
        return True
    # One weakness often spans a few lines: Bandit flags where the SQL is built, Semgrep where it runs.
    near = a.line_start <= b.line_end + NEAR_LINES and b.line_start <= a.line_end + NEAR_LINES
    return near and a.cwe is not None and a.cwe == b.cwe


def merge_duplicates(findings: list[Finding]) -> list[Finding]:
    """One violation per problem: the most severe finding stays and names the other tools that saw it."""
    ordered = sorted(findings, key=lambda f: (SEVERITY_ORDER[f.severity], f.file_path, f.line_start, f.checker))
    kept: list[Finding] = []
    for finding in ordered:
        index = next((i for i, k in enumerate(kept) if _same_problem(k, finding)), None)
        if index is None:
            kept.append(finding)
            continue
        first = kept[index]
        kept[index] = replace(
            first,
            line_start=min(first.line_start, finding.line_start),
            line_end=max(first.line_end, finding.line_end),
            explanation=f"{first.explanation} Also reported by {finding.checker} {finding.rule_code}"
            f" at line {finding.line_start}.",
        )
    return kept


async def _scan_all(checkout: Checkout, targets: list[str]) -> list[Finding]:
    results = await asyncio.gather(semgrep(checkout, targets), bandit(checkout, targets), return_exceptions=True)
    findings: list[Finding] = []
    for result in results:
        if isinstance(result, BaseException):
            log.warning("scan.tool_failed", error=str(result))
            continue
        findings += result
    if all(isinstance(r, BaseException) for r in results):
        raise RuntimeError("Both Semgrep and Bandit failed to run.")
    return findings


async def scan(checkout: Checkout) -> list[Finding]:
    findings = merge_duplicates(await _scan_all(checkout, ["."]))
    return [f for f in findings if (checkout.root / f.file_path).is_file()]


async def still_flagged(checkout: Checkout, rule_code: str, file_path: str) -> bool:
    """Re-scan one patched file: passing tests is not proof the weakness is gone (arXiv 2603.06858)."""
    # Unmerged on purpose: merging could fold this rule's finding into another tool's and hide it.
    return any(f.rule_code == rule_code and f.file_path == file_path for f in await _scan_all(checkout, [file_path]))
