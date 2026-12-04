"""The finished-run email (D11): at most one per run, only to a user who asked for it."""

from dataclasses import dataclass

from app import mail
from app.core import db
from app.core.enums import RunStatus
from app.core.logging import log
from app.core.settings import get_settings
from app.mail import template

# Claims the email in the same statement that reads what it needs, so two workers never both send it.
_CLAIM = """
UPDATE runs AS r SET notified_at = now()
FROM users AS u, repos AS p
WHERE r.id = %s AND r.notified_at IS NULL AND r.finished_at IS NOT NULL
  AND u.id = r.user_id AND u.notify_by_email AND u.email IS NOT NULL AND p.id = r.repo_id
RETURNING r.id, r.status, r.pr_url, r.pr_number, r.error, p.full_name, u.email,
  (SELECT count(*) FROM violations v WHERE v.run_id = r.id) AS found,
  (SELECT count(*) FROM violations v WHERE v.run_id = r.id AND v.status = 'verified') AS fixed
"""


@dataclass(frozen=True, slots=True)
class Finished:
    id: int
    status: RunStatus
    pr_url: str | None
    pr_number: int | None
    error: str | None
    full_name: str
    email: str
    found: int
    fixed: int


@dataclass(frozen=True, slots=True)
class Email:
    subject: str
    text: str
    html: str


FOOTNOTE = "Nothing is merged for you. Read each change before merging."


def compose(run: Finished, app_url: str) -> Email:
    """The outcome first, then where to look: one plain-text and one branded HTML body with the same facts."""
    repo = run.full_name
    if run.status in (RunStatus.REVIEW, RunStatus.READY):
        subject = f"Guardian fixed {run.fixed} of {run.found} in {repo}"
        status, tone = "Pull request open", "positive"
        headline = f"{run.fixed} of {run.found} fixes are ready to review"
        outcome = (
            f"Guardian found {run.found} problems in {repo} and {run.fixed} fixes passed your tests and a re-scan."
        )
    elif run.status is RunStatus.CLEAN:
        subject = f"Guardian found nothing to fix in {repo}"
        status, tone, headline = "No violations", "positive", "Nothing to fix"
        outcome = f"Guardian checked {repo} and found no violations."
    elif run.status is RunStatus.UNFIXED:
        subject = f"Guardian found {run.found} problems in {repo} but no fix passed"
        status, tone, headline = "No fix passed", "neutral", f"{run.found} problems found, none fixed safely"
        outcome = (
            f"Guardian found {run.found} problems in {repo}, but no fix passed your tests,"
            " so no pull request was opened."
        )
    else:
        subject = f"Guardian run #{run.id} on {repo} stopped"
        status, tone, headline = "Run stopped", "critical", f"Run #{run.id} stopped"
        outcome = f"Guardian run #{run.id} on {repo} stopped: {run.error or 'see the run page for the reason'}."

    run_url = f"{app_url.rstrip('/')}/runs/{run.id}" if app_url else None
    lines = [outcome, ""]
    if run.pr_url:
        lines.append(f"Pull request #{run.pr_number}: {run.pr_url}")
    if run_url:
        lines.append(f"Run and report: {run_url}")
    lines += ["", FOOTNOTE, "", "Guardian"]

    pr = template.Link(f"Open pull request #{run.pr_number}", run.pr_url) if run.pr_url else None
    report = template.Link("View run and report", run_url) if run_url else None
    card = template.Card(
        status=status,
        tone=tone,
        headline=headline,
        summary=outcome,
        stats=[("Found", run.found), ("Fixed", run.fixed), ("Not fixed", run.found - run.fixed)] if run.found else [],
        primary=pr or report,
        secondary=report if pr else None,
        footnote=f"{repo} · Run #{run.id}. {FOOTNOTE}",
    )
    return Email(subject, "\n".join(lines), template.render(card))


async def run_finished(run_id: int) -> None:
    """Emails the run's owner once. A failed send is logged, never raised: the run itself is already done."""
    settings = get_settings()
    if not settings.smtp_user or not settings.smtp_password.get_secret_value():
        return
    async with db.transaction() as conn:
        cur = await conn.execute(_CLAIM, (run_id,))
        row = await cur.fetchone()
    if row is None:
        return
    run = Finished(row[0], RunStatus(row[1]), *row[2:])
    email = compose(run, settings.app_url)
    mailbox = mail.Mailbox(
        settings.smtp_host,
        settings.smtp_port,
        settings.smtp_user,
        # Google shows app passwords in groups of four; the spaces are not part of it.
        settings.smtp_password.get_secret_value().replace(" ", ""),
    )
    try:
        await mail.send(mailbox, run.email, email.subject, email.text, email.html)
        log.info("notify.sent", run_id=run.id)
    except Exception as exc:
        log.warning("notify.failed", run_id=run.id, error=str(exc))
