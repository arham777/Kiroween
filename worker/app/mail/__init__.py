"""Send one plain-text email over SMTP with TLS (stdlib only). Mechanics: arguments in, nothing stored."""

import asyncio
import smtplib
import ssl
from dataclasses import dataclass
from email.message import EmailMessage


@dataclass(frozen=True, slots=True)
class Mailbox:
    host: str
    port: int
    user: str
    password: str


def build(sender: str, to: str, subject: str, text: str, html: str | None = None) -> EmailMessage:
    message = EmailMessage()
    message["From"] = f"Guardian <{sender}>"
    message["To"] = to
    message["Subject"] = subject
    message.set_content(text)
    # Clients that show HTML pick the branded version; the plain text stays for the rest.
    if html:
        message.add_alternative(html, subtype="html")
    return message


def _send_blocking(mailbox: Mailbox, message: EmailMessage) -> None:
    with smtplib.SMTP_SSL(mailbox.host, mailbox.port, context=ssl.create_default_context(), timeout=30) as smtp:
        smtp.login(mailbox.user, mailbox.password)
        smtp.send_message(message)


async def send(mailbox: Mailbox, to: str, subject: str, text: str, html: str | None = None) -> None:
    # A thread, like core.process: smtplib blocks, and the worker's event loop must keep serving /wake.
    await asyncio.to_thread(_send_blocking, mailbox, build(mailbox.user, to, subject, text, html))
