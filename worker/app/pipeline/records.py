"""Rows that are written once and never change: learned rules, patch attempts, LLM calls."""

from app.agents.rules import LearnedRule
from app.code_intel.edits import Patch
from app.core import db
from app.core.limits import MAX_LLM_CALLS_PER_RUN
from app.core.llm import CallRecord, OnCall
from app.sandbox import VerifyResult


class CallBudgetSpent(Exception):
    pass


async def save_rules(repo_id: int, rules: list[LearnedRule]) -> list[str]:
    """Replace the repo's learned rules with this run's and return every enabled rule's text.

    The model words the same rule differently each run, so keeping old rows would pile up near-copies.
    Rules a user turned off stay, so their choice survives re-learning.
    """
    async with db.transaction() as conn:
        await conn.execute(
            "DELETE FROM rules WHERE repo_id = %s AND enabled AND NOT (text = ANY(%s))",
            (repo_id, [rule.text for rule in rules]),
        )
        for rule in rules:
            await conn.execute(
                "INSERT INTO rules (repo_id, text, source_path, quote) VALUES (%s, %s, %s, %s)"
                " ON CONFLICT (repo_id, text) DO NOTHING",
                (repo_id, rule.text, rule.source_path, rule.quote),
            )
        cur = await conn.execute("SELECT text FROM rules WHERE repo_id = %s AND enabled ORDER BY id", (repo_id,))
        return [row[0] for row in await cur.fetchall()]


async def save_attempt(violation_id: int, attempt: int, patch: Patch, root_cause: str, result: VerifyResult) -> None:
    async with db.transaction() as conn:
        await conn.execute(
            "INSERT INTO patch_attempts (violation_id, attempt, diff, root_cause, files_changed, ok, tests_passed,"
            " tests_failed, seconds, output_tail) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
            (
                violation_id,
                attempt,
                patch.diff,
                root_cause,
                list(patch.files),
                result.ok,
                result.passed,
                result.failed,
                result.seconds,
                result.output_tail,
            ),
        )


def call_recorder(run_id: int) -> OnCall:
    """Write every LLM call and stop the run's fixing once it has spent its budget (property 13)."""
    spent = 0

    async def on_call(call: CallRecord) -> None:
        nonlocal spent
        spent += 1
        async with db.transaction() as conn:
            await conn.execute(
                "INSERT INTO llm_calls (run_id, task, provider, model, tokens_in, tokens_out, ms, ok)"
                " VALUES (%s, %s, %s, %s, %s, %s, %s, %s)",
                (
                    run_id,
                    call.task,
                    call.provider,
                    call.model,
                    call.tokens_in,
                    call.tokens_out,
                    call.ms,
                    call.ok,
                ),
            )
        if spent >= MAX_LLM_CALLS_PER_RUN:
            raise CallBudgetSpent(f"This run used its {MAX_LLM_CALLS_PER_RUN} model calls.")

    return on_call
