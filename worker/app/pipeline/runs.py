"""Claiming runs and every run status change (design.md §3.1, §3.5). The only writer of runs.status."""

from dataclasses import dataclass
from typing import Any

from psycopg.rows import class_row
from psycopg.types.json import Jsonb

from app.core import db
from app.core.enums import EventKind, RunStage, RunStatus
from app.pipeline.events import emit

_CLAIM = """
WITH next AS (
  SELECT id FROM runs WHERE status = 'queued' ORDER BY id FOR UPDATE SKIP LOCKED LIMIT 1
)
UPDATE runs r SET status = 'running', stage = 'ingest', started_at = now()
FROM next, repos p
WHERE r.id = next.id AND p.id = r.repo_id
RETURNING r.id, r.repo_id, p.full_name AS repo, r.branch, p.installation_id
"""

_TERMINAL = {RunStatus.CLEAN, RunStatus.UNFIXED, RunStatus.READY, RunStatus.REVIEW, RunStatus.ERROR}


@dataclass(frozen=True, slots=True)
class Run:
    id: int
    repo_id: int
    repo: str
    branch: str
    installation_id: int | None


async def claim() -> Run | None:
    async with db.transaction() as conn:
        cur = conn.cursor(row_factory=class_row(Run))
        await cur.execute(_CLAIM)
        run = await cur.fetchone()
        if run is not None:
            await emit(
                conn,
                run.id,
                EventKind.RUN,
                f"Started on {run.repo} at {run.branch}.",
                RunStage.INGEST,
                {"status": RunStatus.RUNNING},
            )
        return run


async def fail_orphans() -> int:
    """With one worker, a run still 'running' at startup was interrupted (design.md §3.5)."""
    async with db.transaction() as conn:
        cur = await conn.execute(
            "UPDATE runs SET status = 'error', error = 'Interrupted by a restart.', finished_at = now() "
            "WHERE status = 'running' RETURNING id"
        )
        ids = [row[0] for row in await cur.fetchall()]
        for run_id in ids:
            await emit(
                conn,
                run_id,
                EventKind.RUN,
                "Interrupted by a restart.",
                None,
                {"status": RunStatus.ERROR},
            )
        return len(ids)


async def set_stage(run: Run, stage: RunStage, message: str) -> None:
    async with db.transaction() as conn:
        await conn.execute("UPDATE runs SET stage = %s WHERE id = %s", (stage, run.id))
        await emit(conn, run.id, EventKind.RUN, message, stage, {"stage": stage})


async def set_status(run: Run, status: RunStatus, message: str, **fields: Any) -> None:
    assignments = ["status = %s", *(f"{name} = %s" for name in fields)]
    values: list[Any] = [status, *(Jsonb(v) if isinstance(v, dict) else v for v in fields.values())]
    if status in _TERMINAL:
        assignments.append("finished_at = now()")
    async with db.transaction() as conn:
        sql = f"UPDATE runs SET {', '.join(assignments)} WHERE id = %s"  # noqa: S608  column names are ours, values bound
        await conn.execute(sql, (*values, run.id))
        await emit(conn, run.id, EventKind.RUN, message, None, {"status": status})


async def merge_stats(run: Run, stats: dict[str, int]) -> None:
    async with db.transaction() as conn:
        await conn.execute("UPDATE runs SET stats = stats || %s WHERE id = %s", (Jsonb(stats), run.id))
        await emit(conn, run.id, EventKind.RUN, "Stats updated.", None, {"stats": stats})


async def fail(run: Run, exc: BaseException) -> None:
    await set_status(run, RunStatus.ERROR, f"Stopped: {exc}", error=str(exc)[:500])
