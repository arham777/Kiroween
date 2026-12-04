"""The whole pipeline for one run (design.md §3.3). Reads like the product description."""

import dataclasses
import time

from app import github, sandbox
from app.agents import fixer
from app.agents import rules as rules_agent
from app.code_intel import checkout as repo
from app.code_intel import edits, scanners
from app.core.enums import RunStage, ViolationStatus
from app.core.limits import FIX_RETRIES, MAX_RUN_SECONDS
from app.core.llm import LLM, LLMExhausted, OnCall
from app.core.settings import get_settings
from app.pipeline import runs, violations
from app.pipeline.events import log_line
from app.pipeline.pull_requests import VerifiedFix, finish
from app.pipeline.records import CallBudgetSpent, call_recorder, save_attempt, save_rules


class RunTimeSpent(Exception):
    """The run reached MAX_RUN_SECONDS; fixes not yet started are skipped, passed ones still go in the PR."""


def ensure_time_left(deadline: float) -> None:
    if time.monotonic() >= deadline:
        raise RunTimeSpent(f"This run reached its {MAX_RUN_SECONDS // 60}-minute time limit.")


async def github_token_for(run: runs.Run) -> str:
    """The connected GitHub App's token for this repo; the server's own token only for local work."""
    settings = get_settings()
    if run.installation_id is None:
        # With the app set up, every real run has an installation; a missing one means the form was
        # tampered with, and the server's own token must not stand in for it (notes: security #3).
        if settings.github_app_id:
            raise PermissionError("This run has no GitHub App installation. Connect GitHub and start it again.")
        return settings.github_token.get_secret_value()
    key = settings.github_app_private_key.get_secret_value()
    return await github.installation_token(settings.github_app_id, key, run.installation_id)


async def run_pipeline(run: runs.Run, llm: LLM) -> None:
    settings = get_settings()
    token = await github_token_for(run)
    on_call = call_recorder(run.id)
    workdir = settings.workdir / f"run-{run.id}"
    checkout: repo.Checkout | None = None
    image: sandbox.Image | None = None
    deadline = time.monotonic() + MAX_RUN_SECONDS
    try:
        started = time.monotonic()
        checkout = await repo.clone(run.repo, run.branch, token, workdir)
        await log_line(run.id, RunStage.INGEST, f"Cloned {run.repo} at {checkout.sha[:7]}.")
        docs = repo.rule_docs(checkout)
        rule_texts = await save_rules(run.repo_id, await rules_agent.learn(llm, docs, on_call))
        files = repo.count_source_files(checkout)
        await runs.merge_stats(
            run,
            {"files": files, "rules": len(rule_texts), "ingest_s": int(time.monotonic() - started)},
        )
        await log_line(
            run.id,
            RunStage.INGEST,
            f"Read {files} source files. Learned {len(rule_texts)} rules from {len(docs)} documents.",
        )

        await runs.set_stage(run, RunStage.DETECT, "Scanning with Semgrep and Bandit.")
        started = time.monotonic()
        findings = await scanners.scan(checkout)
        allowed = {f.file_path: repo.related_files(checkout, f.file_path) for f in findings}
        found = await violations.record(run.id, findings, allowed)
        await runs.merge_stats(run, {"found": len(found), "detect_s": int(time.monotonic() - started)})
        await log_line(run.id, RunStage.DETECT, f"Found {len(found)} violations.")

        fixes: list[VerifiedFix] = []
        skipped = 0
        fixable = [v for v in found if v.status == ViolationStatus.QUEUED]
        if fixable:
            await runs.set_stage(run, RunStage.FIX, "Preparing the sandbox and fixing violations, most severe first.")
            image = await sandbox.prepare(checkout.root, run.id)
            # The report states whether fixes were proven in a sealed container or in local mode.
            await runs.merge_stats(run, {"sealed_sandbox": int(settings.sandbox_mode == "docker")})
            for index, violation in enumerate(fixable):
                try:
                    ensure_time_left(deadline)
                    fix = await fix_one(checkout, violation, image, llm, rule_texts, on_call)
                except (LLMExhausted, CallBudgetSpent, RunTimeSpent) as exc:
                    skipped = len(fixable) - index
                    for left in fixable[index:]:
                        await violations.set_status(
                            left,
                            ViolationStatus.SKIPPED,
                            f"#{left.id} skipped: {exc}",
                            skip_reason=str(exc),
                        )
                    await log_line(run.id, RunStage.FIX, f"Stopped fixing: {exc}")
                    break
                if fix is not None:
                    fixes.append(fix)

        await runs.set_stage(run, RunStage.PR, "Preparing the pull request.")
        # Installation tokens last an hour; a fresh one covers a long fix stage.
        await finish(
            run,
            checkout,
            await github_token_for(run),
            fixes,
            found=len(found),
            failed=len(fixable) - len(fixes) - skipped,
            skipped=skipped,
            sealed=settings.sandbox_mode == "docker",
        )
    except Exception as exc:
        await runs.fail(run, exc)
        raise
    finally:
        if image is not None:
            await sandbox.discard(image)
        if checkout is not None:
            repo.discard(checkout)


async def fix_one(
    checkout: repo.Checkout,
    violation: violations.Violation,
    image: sandbox.Image,
    llm: LLM,
    rule_texts: list[str],
    on_call: OnCall,
) -> VerifiedFix | None:
    """The R4.2 retry loop. Returns the fix when one attempt passes, None when every attempt failed."""
    brief = fixer.ViolationBrief(
        violation.title,
        violation.file_path,
        violation.line_start,
        violation.line_end,
        violation.explanation,
    )
    last_error: str | None = None
    for attempt in range(FIX_RETRIES + 1):
        await violations.set_status(
            violation,
            ViolationStatus.PATCHING,
            f"Writing a fix for #{violation.id}: {violation.title}.",
        )
        proposal = await fixer.propose(
            llm,
            brief,
            repo.read_files(checkout, violation.allowed_paths),
            rule_texts,
            last_error,
            on_call,
        )
        try:
            patch = await edits.apply_edits(checkout, proposal.edits, violation.allowed_paths)
        except edits.EditRejected as exc:
            last_error = str(exc)
            await log_line(
                violation.run_id,
                RunStage.FIX,
                f"#{violation.id} attempt {attempt + 1} rejected: {exc}",
            )
            continue
        await violations.set_status(
            violation,
            ViolationStatus.TESTING,
            f"Testing the fix for #{violation.id} in the sandbox.",
        )
        result = await sandbox.verify(image, patch.files)
        if result.ok and await scanners.still_flagged(checkout, violation.rule_code, violation.file_path):
            # Tests passing does not prove the weakness is gone, so the same scanner must agree.
            note = f"Tests passed, but {violation.rule_code} still flags {violation.file_path}."
            result = dataclasses.replace(result, ok=False, output_tail=f"{note}\n{result.output_tail}")
        await save_attempt(violation.id, attempt, patch, proposal.root_cause, result)
        if result.ok:
            await edits.keep(checkout, patch, f"fix: {violation.title} ({violation.file_path})")
            await violations.set_status(
                violation,
                ViolationStatus.VERIFIED,
                f"#{violation.id} passed: {result.passed} tests, {result.seconds} s.",
            )
            return VerifiedFix(
                violation.id,
                violation.title,
                violation.file_path,
                proposal.root_cause,
                result.passed,
                result.seconds,
            )
        edits.revert(checkout, patch)
        last_error = result.output_tail
        await log_line(
            violation.run_id,
            RunStage.FIX,
            f"#{violation.id} attempt {attempt + 1} failed its checks. Retrying with the output.",
        )
    await violations.set_status(
        violation,
        ViolationStatus.FAILED,
        f"#{violation.id} failed after {FIX_RETRIES} retries. Left out of the pull request.",
    )
    return None
