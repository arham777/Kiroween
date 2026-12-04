"""Guardian's branded HTML email: one card, the outcome first, one main button.

Email clients ignore web fonts, CSS variables and most of <style>, so everything is inline and laid out
with tables. The colours are the light-theme values of web/src/app/theme.css (ui-design.md §4).
"""

from dataclasses import dataclass
from html import escape

AMBER = "#f2a20c"
ON_AMBER = "#141413"
INK = "#141413"
MUTED = "#5c5b57"
CANVAS = "#f7f7f6"
CARD = "#ffffff"
RULE = "#e5e5e3"
FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"

# Badge text and its tint, the same pairs as the run status pills on the web.
TONES = {
    "positive": ("#1d5c39", "#e8f5ec"),
    "neutral": ("#5c5b57", "#f1f1ef"),
    "critical": ("#991b12", "#fdedec"),
}


@dataclass(frozen=True, slots=True)
class Link:
    label: str
    url: str


@dataclass(frozen=True, slots=True)
class Card:
    status: str
    tone: str
    headline: str
    summary: str
    stats: list[tuple[str, int]]
    primary: Link | None
    secondary: Link | None
    footnote: str


def _stats(stats: list[tuple[str, int]]) -> str:
    cells = "".join(
        f'<td style="padding:14px 16px;background:{CANVAS};border-radius:8px;" width="{100 // len(stats)}%">'
        f'<div style="font-size:24px;line-height:28px;font-weight:600;color:{INK};">{value}</div>'
        f'<div style="font-size:12px;line-height:16px;color:{MUTED};padding-top:2px;">{escape(label)}</div></td>'
        + ('<td width="8" style="font-size:0;">&nbsp;</td>' if index < len(stats) - 1 else "")
        for index, (label, value) in enumerate(stats)
    )
    return f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>{cells}</tr></table>'


def render(card: Card) -> str:
    ink, tint = TONES[card.tone]
    button = (
        f'<a href="{escape(card.primary.url)}" style="display:inline-block;background:{AMBER};color:{ON_AMBER};'
        f"font-size:14px;font-weight:600;line-height:20px;padding:10px 18px;border-radius:8px;"
        f'text-decoration:none;">{escape(card.primary.label)} &rarr;</a>'
        if card.primary
        else ""
    )
    second = (
        f'<a href="{escape(card.secondary.url)}" style="margin-left:16px;color:{INK};font-size:14px;line-height:20px;'
        f'text-decoration:underline;">{escape(card.secondary.label)}</a>'
        if card.secondary
        else ""
    )
    actions = " ".join(part for part in (button, second) if part)
    stats = f'<tr><td style="padding:20px 0 0;">{_stats(card.stats)}</td></tr>' if card.stats else ""
    action_row = f'<tr><td style="padding:24px 0 0;">{actions}</td></tr>' if actions else ""
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>{escape(card.headline)}</title></head>
<body style="margin:0;padding:0;background:{CANVAS};font-family:{FONT};color:{INK};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:{CANVAS};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
<tr><td style="padding:0 4px 16px;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="width:22px;height:22px;background:{AMBER};border-radius:6px;font-size:13px;line-height:22px;
text-align:center;font-weight:700;color:{ON_AMBER};">+</td>
<td style="padding-left:8px;font-size:15px;font-weight:600;color:{INK};">Guardian</td>
</tr></table></td></tr>
<tr><td style="background:{CARD};border:1px solid {RULE};border-radius:12px;padding:28px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td><span style="display:inline-block;background:{tint};color:{ink};font-size:12px;font-weight:600;
line-height:16px;padding:4px 8px;border-radius:6px;">{escape(card.status)}</span></td></tr>
<tr><td style="padding:14px 0 0;font-size:22px;line-height:28px;font-weight:600;color:{INK};">
{escape(card.headline)}</td></tr>
<tr><td style="padding:8px 0 0;font-size:15px;line-height:22px;color:{INK};">{escape(card.summary)}</td></tr>
{stats}
{action_row}
</table></td></tr>
<tr><td style="padding:16px 4px 0;font-size:12px;line-height:18px;color:{MUTED};">{escape(card.footnote)}</td></tr>
</table></td></tr></table></body></html>"""
