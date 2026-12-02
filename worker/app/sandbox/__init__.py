"""Verify a patch in a sealed container (R4.1, design.md §6).

prepare: once per run, network on, installs dependencies, commits the result as an image.
verify:  per attempt, network none, copies the patched files in, runs lint then tests.
"""

import asyncio
import io
import re
import tarfile
import time
from dataclasses import dataclass
from pathlib import Path

import docker
import docker.errors
from docker.models.containers import Container

from app.core.limits import OUTPUT_TAIL_BYTES
from app.core.settings import get_settings
from app.sandbox import local
from app.sandbox.commands import Plan, plan_for
from app.sandbox.limits import VERIFY_LIMITS, WALL_CLOCK_SECONDS, WORK_DIR

_PASSED = re.compile(r"(\d+) passed")
_FAILED = re.compile(r"(\d+) failed")
_SKIP_DIRS = {".git", "node_modules", ".venv", "__pycache__"}


class SandboxUnavailable(Exception):
    pass


@dataclass(frozen=True, slots=True)
class Image:
    tag: str
    plan: Plan
    local_dir: Path | None = None  # set only in SANDBOX_MODE=local


@dataclass(frozen=True, slots=True)
class VerifyResult:
    ok: bool
    passed: int
    failed: int
    seconds: int
    output_tail: str


def _client() -> docker.DockerClient:
    try:
        return docker.from_env()
    except docker.errors.DockerException as exc:
        raise SandboxUnavailable("Docker is not reachable from the worker.") from exc


def _tar_tree(root: Path) -> bytes:
    buffer = io.BytesIO()
    with tarfile.open(fileobj=buffer, mode="w") as tar:
        for path in root.rglob("*"):
            if path.is_file() and not _SKIP_DIRS.intersection(path.relative_to(root).parts):
                tar.add(path, arcname=str(path.relative_to(root)))
    return buffer.getvalue()


def _tar_files(files: dict[str, str]) -> bytes:
    buffer = io.BytesIO()
    with tarfile.open(fileobj=buffer, mode="w") as tar:
        for name, text in files.items():
            data = text.encode("utf-8")
            info = tarfile.TarInfo(name)
            info.size, info.uid, info.gid, info.mode = len(data), 1000, 1000, 0o644
            tar.addfile(info, io.BytesIO(data))
    return buffer.getvalue()


def _exec(container: Container, command: list[str], user: str) -> tuple[int, str]:
    result = container.exec_run(
        command,
        workdir=WORK_DIR,
        user=user,
        environment={"PYTHONDONTWRITEBYTECODE": "1", "CI": "1"},
    )
    return result.exit_code, result.output.decode(errors="replace")


def _prepare_sync(root: Path, run_id: int) -> Image:
    client = _client()
    plan = plan_for(root)
    client.images.pull(plan.base_image)
    container = client.containers.run(
        plan.base_image, ["sleep", str(WALL_CLOCK_SECONDS * 2)], detach=True, working_dir=WORK_DIR
    )
    try:
        container.put_archive(WORK_DIR, _tar_tree(root))
        for command in plan.install:
            code, output = _exec(container, command, user="root")
            if code != 0:
                raise RuntimeError(
                    f"Installing dependencies failed ({' '.join(command)}): {output[-OUTPUT_TAIL_BYTES:]}"
                )
        _exec(container, ["chown", "-R", "1000:1000", WORK_DIR], user="root")
        tag = f"guardian-run-{run_id}"
        container.commit(repository=tag, tag="latest")
        return Image(tag=f"{tag}:latest", plan=plan)
    finally:
        container.remove(force=True)


def _verify_sync(image: Image, files: dict[str, str]) -> VerifyResult:
    client = _client()
    started = time.monotonic()
    container = client.containers.run(image.tag, ["sleep", str(WALL_CLOCK_SECONDS)], detach=True, **VERIFY_LIMITS)
    try:
        container.put_archive(WORK_DIR, _tar_files(files))
        output = ""
        ok = True
        for command in image.plan.checks:
            code, text = _exec(container, command, user="1000:1000")
            output += f"$ {' '.join(command)}\n{text}\n"
            if code != 0:
                ok = False
                break
        passed = sum(int(n) for n in _PASSED.findall(output))
        failed = sum(int(n) for n in _FAILED.findall(output))
        return VerifyResult(ok, passed, failed, int(time.monotonic() - started), output[-OUTPUT_TAIL_BYTES:])
    finally:
        container.remove(force=True)


def _is_local() -> bool:
    return get_settings().sandbox_mode == "local"


def _verify_local(image: Image, files: dict[str, str]) -> VerifyResult:
    if image.local_dir is None:
        raise SandboxUnavailable("The local sandbox folder is missing.")
    started = time.monotonic()
    ok, output = local.run_checks(image.local_dir, image.plan, files)
    passed = sum(int(n) for n in _PASSED.findall(output))
    failed = sum(int(n) for n in _FAILED.findall(output))
    return VerifyResult(ok, passed, failed, int(time.monotonic() - started), output[-OUTPUT_TAIL_BYTES:])


async def prepare(root: Path, run_id: int) -> Image:
    if _is_local():
        plan = plan_for(root)
        work = await asyncio.to_thread(local.prepare, root, plan)
        return Image(tag=f"local-run-{run_id}", plan=plan, local_dir=work)
    return await asyncio.to_thread(_prepare_sync, root, run_id)


async def verify(image: Image, files: dict[str, str]) -> VerifyResult:
    if image.local_dir is not None:
        return await asyncio.to_thread(_verify_local, image, files)
    return await asyncio.to_thread(_verify_sync, image, files)


async def discard(image: Image) -> None:
    if image.local_dir is not None:
        await asyncio.to_thread(local.discard, image.local_dir)
        return

    def _remove() -> None:
        try:
            _client().images.remove(image.tag, force=True)
        except docker.errors.ImageNotFound:
            return

    await asyncio.to_thread(_remove)
