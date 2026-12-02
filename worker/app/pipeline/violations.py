"""Record findings as violations and change their status (R2.2, design.md §3.2)."""

import hashlib
from dataclasses import dataclass

from psycopg.rows import class_row

from app.code_intel.scanners import Finding
from app.core import db
from app.core.enums import SEVERITY_ORDER, EventKind, Severity, ViolationStatus
from app.core.limits import MAX_VIOLATIONS_PER_RUN
from app.pipeline.events import emit


@dataclass(frozen=True, slots=True)
class Violation:
    id: int
    run_id: int
    rule_code: str
    title: str
    severity: Severity
    file_path: str
    line_start: int
    line_end: int
    explanation: str
    allowed_paths: list[str]
    status: ViolationStatus


def fingerprint(finding: Finding) -> str:
    normalised = " ".join(finding.snippet.split())
    return hashlib.sha256(f"{finding.rule_code}|{finding.file_path}|{normalised}".encode()).hexdigest()


async def record(run_id: int, findings: list[Finding], allowed: dict[str, list[str]]) -> list[Violation]:
    ordered = sorted(findings, key=lambda f: (SEVERITY_ORDER[f.severity], f.file_path, f.line_start))
    saved: list[Violation] = []
    async with db.transaction() as conn:
        cur = conn.cursor(row_factory=class_row(Violation))
        for index, finding in enumerate(ordered):
            status = ViolationStatus.QUEUED if index < MAX_VIOLATIONS_PER_RUN else ViolationStatus.SKIPPED
            reason = (
                None
                if status is ViolationStatus.QUEUED
                else f"Over the {MAX_VIOLATIONS_PER_RUN}-fix limit for one run."
            )
            await cur.execute(
                "INSERT INTO violations (run_id, checker, rule_code, fingerprint, severity, title, file_path,"
                " line_start, line_end, explanation, allowed_paths, status, skip_reason)"
                " VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)"
                " RETURNING id, run_id, rule_code, title, severity, file_path, line_start, line_end, explanation,"
                " allowed_paths, status",
                (
                    run_id,
                    finding.checker,
                    finding.rule_code,
                    fingerprint(finding),
                    finding.severity,
                    finding.title,
                    finding.file_path,
                    finding.line_start,
                    finding.line_end,
                    finding.explanation,
                    allowed.get(finding.file_path, [finding.file_path]),
                    status,
                    reason,
                ),
            )
            row = await cur.fetchone()
            if row is not None:
                saved.append(row)
    return saved


async def set_status(
    violation: Violation, status: ViolationStatus, message: str, skip_reason: str | None = None
) -> None:
    async with db.transaction() as conn:
        await conn.execute(
            "UPDATE violations SET status = %s, skip_reason = coalesce(%s, skip_reason) WHERE id = %s",
            (status, skip_reason, violation.id),
        )
        await emit(
            conn,
            violation.run_id,
            EventKind.VIOLATION,
            message,
            None,
            {"id": violation.id, "status": status},
        )
