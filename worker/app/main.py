"""Worker entry: the /wake doorbell and the drain loop (design.md §3.5)."""

import asyncio
import contextlib
import hmac

from aiohttp import web

from app.core import db
from app.core.limits import SWEEP_INTERVAL_SECONDS
from app.core.llm import LLM, build_llm
from app.core.logging import configure_logging, log
from app.core.settings import get_settings
from app.pipeline import notify, runs
from app.pipeline.run import run_pipeline


def is_authorised(header: str | None, secret: str) -> bool:
    expected = f"Bearer {secret}"
    return header is not None and hmac.compare_digest(header.encode(), expected.encode())


def build_app(wake: asyncio.Event, secret: str) -> web.Application:
    async def ring(request: web.Request) -> web.Response:
        if not is_authorised(request.headers.get("Authorization"), secret):
            return web.Response(status=401)
        wake.set()
        return web.Response(status=202)

    async def health(_: web.Request) -> web.Response:
        return web.json_response({"ok": True})

    app = web.Application()
    app.router.add_post("/wake", ring)
    app.router.add_get("/health", health)
    return app


async def drain(llm: LLM) -> None:
    while (run := await runs.claim()) is not None:
        log.info("run.claimed", run_id=run.id, repo=run.repo)
        try:
            await run_pipeline(run, llm)
        except Exception:
            # run_pipeline already recorded the failure on the run; keep draining the queue.
            log.exception("run.failed", run_id=run.id)
        await notify.run_finished(run.id)


async def serve() -> None:
    configure_logging()
    settings = get_settings()
    await db.open_pool(settings.database_url)
    orphans = await runs.fail_orphans()
    if orphans:
        log.warning("runs.orphans_failed", count=orphans)

    wake = asyncio.Event()
    wake.set()  # drain once on startup
    runner = web.AppRunner(build_app(wake, settings.worker_wake_secret.get_secret_value()))
    await runner.setup()
    await web.TCPSite(runner, "0.0.0.0", settings.wake_port).start()  # noqa: S104  reachable only through Tailscale Funnel
    log.info("worker.ready", port=settings.wake_port)

    llm = build_llm(settings)
    try:
        while True:
            # A timeout is the hourly sweep: it picks up runs whose doorbell was lost.
            with contextlib.suppress(TimeoutError):
                await asyncio.wait_for(wake.wait(), timeout=SWEEP_INTERVAL_SECONDS)
            wake.clear()
            await drain(llm)
    finally:
        await runner.cleanup()
        await db.close_pool()


if __name__ == "__main__":
    # psycopg's async driver needs the selector loop; it is already the default on Linux.
    asyncio.run(serve(), loop_factory=asyncio.SelectorEventLoop)
