"""Write one run_events row: the live log and every state change the browser streams (R5.2)."""

from typing import Any

from psycopg import AsyncConnection
from psycopg.types.json import Jsonb

from app.core import db
from app.core.enums import EventKind, RunStage


async def emit(
    conn: AsyncConnection,
    run_id: int,
    kind: EventKind,
    message: str,
    stage: RunStage | None = None,
    data: dict[str, Any] | None = None,
) -> None:
    await conn.execute(
        "INSERT INTO run_events (run_id, kind, stage, message, data) VALUES (%s, %s, %s, %s, %s)",
        (run_id, kind, stage, message, Jsonb(data or {})),
    )


async def log_line(run_id: int, stage: RunStage, message: str) -> None:
    async with db.transaction() as conn:
        await emit(conn, run_id, EventKind.LOG, message, stage)
