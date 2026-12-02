"""Mirrors of the Postgres enums owned by web/src/db/schema.ts. tests/test_enums.py checks they match."""

from enum import StrEnum


class RunStatus(StrEnum):
    QUEUED = "queued"
    RUNNING = "running"
    CLEAN = "clean"
    UNFIXED = "unfixed"
    READY = "ready"
    REVIEW = "review"
    MERGED = "merged"
    CLOSED = "closed"
    ERROR = "error"


class RunStage(StrEnum):
    INGEST = "ingest"
    DETECT = "detect"
    FIX = "fix"
    PR = "pr"


class ViolationStatus(StrEnum):
    QUEUED = "queued"
    PATCHING = "patching"
    TESTING = "testing"
    VERIFIED = "verified"
    FAILED = "failed"
    SKIPPED = "skipped"


class Severity(StrEnum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class EventKind(StrEnum):
    LOG = "log"
    VIOLATION = "violation"
    RUN = "run"


SEVERITY_ORDER = {Severity.CRITICAL: 0, Severity.HIGH: 1, Severity.MEDIUM: 2, Severity.LOW: 3}
