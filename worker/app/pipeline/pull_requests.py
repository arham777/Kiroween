"""Push the verified fixes and open one pull request (R5.1, design.md §3.4)."""

import secrets
from dataclasses import dataclass

from app import github
from app.code_intel.checkout import Checkout
from app.core.enums import RunStatus
from app.core.limits import AUTO_OPEN_PR
from app.pipeline import runs


@dataclass(frozen=True, slots=True)
class VerifiedFix:
    violation_id: int
    title: str
    file_path: str
    root_cause: str
    tests_passed: int
    seconds: int


def compose_body(run_id: int, fixes: list[VerifiedFix], failed_count: int, skipped_count: int, sealed: bool) -> str:
    where = "in an isolated container with no network" if sealed else "in local test mode (not a sealed container)"
    lines = [
        f"Guardian run #{run_id} found these violations and fixed them. Every fix passed the repository's own "
        f"checks {where} before it was added here. One commit per fix, so any single fix can be dropped.",
        "",
    ]
    for fix in fixes:
        tests = (
            f"{fix.tests_passed} tests passed"
            if fix.tests_passed
            else "lint and compile checks passed (no tests found)"
        )
        lines += [
            f"### {fix.title}",
            f"`{fix.file_path}`",
            "",
            fix.root_cause,
            "",
            f"Sandbox: {tests} in {fix.seconds} s.",
            "",
        ]
    if failed_count:
        lines.append(
            f"{failed_count} other fix{'es' if failed_count != 1 else ''} failed the sandbox and are left out."
        )
    if skipped_count:
        lines.append(
            f"{skipped_count} other violation{'s were' if skipped_count != 1 else ' was'} not attempted"
            " because the run hit a limit; the run page says which."
        )
    return "\n".join(lines)


def fix_branch_name(run_id: int, suffix: str) -> str:
    """Run ids repeat across databases (local, production), so the name alone could hit an old branch."""
    return f"guardian/run-{run_id}-{suffix}"


async def finish(
    run: runs.Run,
    checkout: Checkout,
    token: str,
    fixes: list[VerifiedFix],
    *,
    found: int,
    failed: int,
    skipped: int,
    sealed: bool,
) -> None:
    if found == 0:
        await runs.set_status(run, RunStatus.CLEAN, "No violations found. Nothing to fix.")
        return
    if not fixes:
        await runs.set_status(run, RunStatus.UNFIXED, "No fix passed its tests, so no pull request was opened.")
        return
    branch = fix_branch_name(run.id, secrets.token_hex(3))
    title = f"fix: {len(fixes)} violation{'s' if len(fixes) != 1 else ''} found by Guardian run #{run.id}"
    body = compose_body(run.id, fixes, failed, skipped, sealed)
    await github.push_branch(checkout.root, checkout.workdir, branch, token)
    if not AUTO_OPEN_PR:
        await runs.set_status(
            run,
            RunStatus.READY,
            f"Pushed {branch}. The pull request is ready to open.",
            fix_branch=branch,
            pr_title=title,
            pr_body=body,
        )
        return
    pr = await github.open_pr(run.repo, branch, run.branch, title, body, token)
    await runs.set_status(
        run,
        RunStatus.REVIEW,
        f"Opened pull request #{pr.number}.",
        fix_branch=branch,
        pr_title=title,
        pr_body=body,
        pr_number=pr.number,
        pr_url=pr.url,
    )
