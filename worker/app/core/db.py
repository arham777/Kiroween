"""One async connection pool for the worker. Only pipeline/ imports this (architecture.md §2)."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from psycopg import AsyncConnection
from psycopg_pool import AsyncConnectionPool

_pool: AsyncConnectionPool | None = None


async def open_pool(database_url: str) -> None:
    global _pool
    # Neon scales to zero after 5 idle minutes and closes our kept connection; checking on checkout swaps a
    # dead one for a fresh one instead of crashing the worker with AdminShutdown.
    _pool = AsyncConnectionPool(
        database_url, min_size=1, max_size=4, open=False, check=AsyncConnectionPool.check_connection
    )
    await _pool.open()


async def close_pool() -> None:
    if _pool is not None:
        await _pool.close()


@asynccontextmanager
async def transaction() -> AsyncIterator[AsyncConnection]:
    if _pool is None:
        raise RuntimeError("Database pool is not open; call open_pool first.")
    async with _pool.connection() as conn, conn.transaction():
        yield conn
