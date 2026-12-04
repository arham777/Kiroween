---
inclusion: fileMatch
fileMatchPattern: "web/**"
---
# Guardian Design System

**Version:** 4.1 · **Updated:** 2026-12-04 · **Status:** Ready for implementation
**Reference screens:** [design-preview.html](../specs/guardian-core/design-preview.html): run #48 (default, or `#run/48`), the Runs list at `#runs`, Violations at `#violations`, Pull requests at `#pulls`, Rules at `#rules`, the New run form at `#new`, Settings at `#settings`, first run at `#start`, the sample run at `#sample`, the command palette on `Ctrl K`. Toggle the theme top right.
**Applies to:** every screen in `/web`, both themes, every breakpoint.

This document is the rulebook. Every rule is written as **MUST**, **SHOULD** or **NEVER**. A MUST or NEVER is not up for debate in code review; a SHOULD needs a one-line reason in the PR to break. If a rule here and a habit disagree, the rule wins. If a rule here and the reference screen disagree, fix whichever is wrong in the same PR.

---

## 0. The idea in one line

> **Guardian is a quiet white (or black) sheet where the only loud things are the findings, the fixes and the one action that ships them.**

The product is a reviewer. A good reviewer is calm, precise and specific. The interface behaves the same way: neutral chrome, real data at its real size, colour reserved for severity, outcome and the single next step.

**The signature element** is the **journey**: every violation carries its own four-step track (detected, patched, sandboxed, in PR) on its row. The pipeline at the top is the sum of those journeys. No competitor screen draws a fix's life this way; protect it.

---

## 1. What changed from v1, and why

The v1 wireframe and design doc were audited against a measured study of real product screens (the `design-taste-frontend` app-screen rules), shadcn, Vercel Geist, Radix Colors, GitHub Primer and Linear. These are the problems found and the rule that now replaces each.

| v1 problem (measured) | Why it hurts | v2 rule |
| --- | --- | --- |
| Emoji as icons (🛡 ⚡ ✓ ⚙ 🐳 🔍 📄) | Renders differently per OS, reads as a template | Phosphor icons, regular at rest and fill on hover (§9) |
| A rainbow of agent tags: blue, amber, orange, green, **violet** | Five hues with no meaning; violet is the stock AI-generated accent | Agents are named in text; colour is never identity (§4.6) |
| Timestamps at **1.7:1** contrast, 34 text blocks at **10px** | Unreadable; fails WCAG AA | Every word ≥ 4.5:1 on its surface; nothing under 11px (§4, §5) |
| Four typefaces loaded (Inter, JetBrains Mono, generic monospace, Arial fallback) | Inconsistent rendering, slow load | Two faces: Geist + Geist Mono, mono only for code (§5) |
| No `h1`; the page could belong to any product | Screen readers and people both lose the title | One noun `h1` per screen plus a one-sentence finding (§11.1) |
| Tiny tracked uppercase labels ("CONNECT REPOSITORY", "LABEL / BADGE") | Shouty, hard to read, the commonest generated-UI tell | Sentence case everywhere (§13) |
| Borders around every card plus borders between cards | Visual noise; depth by outline | Separation by tone step; lines only inside lists (§8) |
| Amber on tabs, selected rows, step numbers, stats, badges | Accent everywhere means accent nowhere | Amber budget: mark, primary action, active progress, tab indicator, focus (§4.3) |
| Light mode "deferred" | Half the users and every daylight demo | Light and dark ship together, from one token set (§3) |
| Severity orange next to amber accent | High severity and the brand read as the same colour | Severity red and rust, kept apart from amber; medium is neutral (§4.4) |
| Diff lines coloured as text (red/green code) | Kills syntax readability | Code stays in ink; the change lives in the row tint and the sign (§10.8) |
| Figures in proportional digits, left-aligned | Durations and counts jitter as they update | Tabular figures on every number (§5.3) |

---

## 2. Principles

1. **Colour is information.** It appears only on severity, outcome (passed, failed), the change in a diff, and the one primary action. Chrome is neutral. Target: under 3% of pixels carry hue.
2. **Tone, not lines.** Surfaces separate by a step in lightness. A line appears only where rows of the same list need separating. *(v4: cards also carry the theme's 1px border and `--shadow-xs`, §8.)*
3. **Real data, real size.** Twelve violations are drawn as twelve. Zero is `0`. Missing is `—`. Every total is computed from its rows.
4. **One question per screen.** Each screen answers one question first, with its biggest element, and puts the most frequent action one click away.
5. **Both themes are first-class.** A token missing in one theme is a bug.
6. **Stillness by default.** Motion confirms a state change. Nothing performs an entrance.

---

## 3. Theming: light and dark

### 3.1 Model

- The theme is set by `data-theme="light" | "dark"` on `<html>`. With no attribute, the system preference (`prefers-color-scheme`) decides.
- **MUST** resolve the theme before first paint (no flash of the wrong theme). In Next.js this is `next-themes` with `attribute={["data-theme", "class"]}` (our roles read `data-theme`; the tweakcn theme and evilcharts read `.dark`), `defaultTheme="system"`, `enableSystem`, `disableTransitionOnChange`.
- **MUST** persist an explicit choice. The default is "system".
- **MUST** define every colour token in both themes. Components reference **roles** (`--well`, `--muted`), never raw hex and never `dark:` overrides of individual colours.
- **MUST** set `color-scheme: light | dark` so form controls and scrollbars follow.
- **NEVER** invert one theme to make the other. Dark is designed: its greys, status hues and diff tints are chosen separately and measured.

### 3.2 What stays the same across themes

Layout, spacing, type sizes, radii, icon set, motion, copy, the amber fill of the primary button (`#F2A20C` with dark text works on both grounds). Only the colour roles change.

### 3.3 The two looks

| | Light | Dark |
| --- | --- | --- |
| Feel | Clean white sheet on a near-neutral stone frame | True-neutral near-black, no navy, no slate |
| Ground | `#F4F4F3` frame, `#FFFFFF` sheet | `#0A0A0A` frame, `#111111` sheet |
| Depth | Wells one step **darker** than the sheet | Wells one step **lighter** than the sheet |
| Text | Warm ink `#141413` (never pure black) | Off-white `#F2F2F0` (never pure white) |
| Amber as text | `#9A5700` (pure amber fails on white) | `#F5B23D` |

---

## 4. Colour

### 4.1 Surfaces: the five-layer model

```
frame   ── the chrome: sidebar + top bar (one tint, one piece, no line between them)
sheet   ── the work surface, inset 8px from the window's right and bottom, radius 12
well    ── a recessed group on the sheet (violations, patch, log). Tone step, no border
hover   ── a row or control under the pointer
active  ── the selected row, the current nav item, a pressed control
float   ── menus, popovers, dialogs, toasts, tooltips: the only layer with a shadow
```

- **NEVER** nest more than frame → sheet → well. A card inside a well is a fourth level and is not allowed; use rows, a fact strip (§10.11) or space.
- **NEVER** put a border around a container to separate it. Use the next surface step.
- On a **sheet**, interactive fills (inputs, secondary buttons) use `--well`. Inside a **well**, they use `--sheet`. The rule: a control is always one step away from what it sits on.

### 4.2 Tokens

All values are measured. "Ratio" is the WCAG contrast of that text on the surface named.

**Surfaces and lines**

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--frame` | `#F4F4F3` | `#0A0A0A` | Sidebar, top bar, page behind the sheet |
| `--sheet` | `#FFFFFF` | `#111111` | Main work surface |
| `--well` | `#F7F7F6` | `#181818` | Grouped content on the sheet |
| `--hover` | `#EFEFEE` | `#1F1F1F` | Pointer over a row or control |
| `--active` | `#E8E8E6` | `#262626` | Selected row, current nav item |
| `--rule` | `#E5E5E3` | `#242424` | Row rules inside lists, the rule under tabs |
| `--track` | `#E1E1DF` | `#2A2A2A` | Empty part of a progress bar or journey |
| `--control-mid` | `#8F8E8A` | `#75746F` | Non-text controls at 3:1: switch off-track, checkbox ring, active scrollbar |
| `--scrim` | `rgba(20,20,19,.4)` | `rgba(0,0,0,.6)` | Behind dialogs and the command palette |

**Text** (three tiers; every tier passes 4.5:1 on every surface it can sit on, including `--active`)

| Token | Light | Ratio (worst case) | Dark | Ratio (worst case) | Use |
| --- | --- | --- | --- | --- | --- |
| `--text` | `#141413` | 15.0 on active | `#F2F2F0` | 16.9 on sheet | Titles, body, data, code |
| `--muted` | `#5C5B57` | 5.5 on active | `#B4B4B0` | 7.3 on active | Descriptions, nav labels, secondary values |
| `--faint` | `#646360` | 4.9 on active | `#94948F` | 5.0 on active | Meta, timestamps, units, placeholders |

- **NEVER** introduce a fourth text grey. Two greys must be far enough apart to read as two.
- **NEVER** use a "disabled" grey that fails contrast. A disabled control stays legible and says why it is disabled (§10.1).

**Brand**

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--amber-fill` | `#F2A20C` | `#F2A20C` | Primary button fill, the mark, live progress, tab indicator |
| `--amber-fill-hover` | `#F5B23D` | `#F5B23D` | Primary button hover |
| `--amber-ink` | `#9A5700` (5.6:1 on white) | `#F5B23D` (10.2:1) | Amber as text, the focus ring, "now" markers |
| `--on-amber` | `#141413` (8.7:1 on fill) | `#141413` | Label on an amber fill |

**Status, severity and diff**

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--critical` / `--critical-bg` | `#991B12` on `#FDEDEC` (7.3:1) | `#F9A3A3` on `#2E1616` (8.7:1) | Critical severity, failures, deletions count |
| `--high` / `--high-bg` | `#8A2C0D` on `#FFF1E8` (7.8:1) | `#F6B089` on `#2C1C12` (9.0:1) | High severity only |
| `--positive` / `--positive-bg` | `#1D5C39` on `#E8F5EC` (7.1:1) | `#7ED9A5` on `#132A1D` (9.0:1) | Passed, verified, additions count |

**Badge contrast rule:** every badge, pill and status label MUST reach **7:1 (WCAG AAA)** between its text and its own tint, in both themes. The medium severity pill uses `--text` on the opposite surface for the same reason. Body text keeps the 4.5:1 floor.
| `--diff-add-bg` / `--diff-add-ink` | `#E6F4EA` / `#0B5D2A` | `#12261A` / `#8FE0B0` | Added line tint / its sign and line number |
| `--diff-del-bg` / `--diff-del-ink` | `#FCEBEA` / `#9E1C1C` | `#2E1616` / `#F4A3A3` | Removed line tint / its sign and line number |

**Elevation**

| Token | Light | Dark |
| --- | --- | --- |
| `--shadow-float` | `0 12px 32px -8px rgba(20,20,19,.18), 0 2px 6px rgba(20,20,19,.06)` | `0 16px 40px -8px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.06)` |

### 4.3 The amber budget

Amber is Guardian's only brand hue. It appears in exactly these places and nowhere else:

1. The Guardian mark.
2. The one primary button on a screen.
3. Live progress: the in-progress segment of a stage bar or a journey, the "Streaming" dot.
4. The 2px indicator under the selected tab.
5. The focus ring (`--amber-ink`).
6. The word "now" on the newest log entry.

- **NEVER** amber on: nav items, selected rows, card backgrounds, headings, stat numbers, badges, borders, icons at rest, links.
- **NEVER** a second accent colour. No blue for info, no purple for PRs, no teal for agents.

### 4.4 Severity

Four levels, aligned with Semgrep, Snyk and GitHub code scanning. Severity is **always** a word plus a glyph plus (for the top two) a hue, so it never depends on colour alone.

| Level | Glyph (3 bars) | Pill | When |
| --- | --- | --- | --- |
| Critical | 3 lit | `--critical` on `--critical-bg` | Exploitable now: injection, secrets, RCE |
| High | 2 lit | `--high` on `--high-bg` | Exploitable with conditions, or architecture that breaks a hard rule |
| Medium | 1 lit | `--muted` on the opposite surface (sheet inside a well) | Drift from a rule, no direct exploit |
| Low | 0 lit | `--faint` text, no fill | Style or hygiene |

- **MUST** sort lists by severity, then by file path.
- **NEVER** use amber, yellow or orange-yellow for any severity: it collides with the brand.
- **NEVER** use a saturated fill with white text for severity. Pale pair only.

### 4.5 Fix status (a violation's lifecycle)

| Status | Mark | Colour |
| --- | --- | --- |
| Queued | grey dot + "Queued" | `--faint` |
| Patching | amber dot + "Patching" | dot `--amber-fill`, text `--muted` |
| In sandbox | amber dot + "In sandbox" | dot `--amber-fill`, text `--muted` |
| Verified | green dot + "Verified" | `--positive` |
| Failed tests | red dot + "Failed tests" | `--critical` |
| In PR | `git-pull-request` icon + "In PR #142" | `--text` |

- **MUST** show one status mark per row. A severity pill and a status are two different facts and both appear; two marks for the same fact do not.

### 4.6 Identity colour (people, agents)

- **People** get a stable initial on a pale tint of their own hue, the only decorative hue allowed. Neighbouring people differ by at least 60° of hue.
- **Agents** (Ingestion, Architect, Fixer, Sandbox, GitHub) are named in text at weight 500. **NEVER** give an agent its own colour.

---

### 4.7 The logo

> **v5 (2026-12-04), decided by Arham:** the shield-with-plus is replaced by the **Sentinel Eye**.

- **Mark:** two code brackets `< >` as the corners of an eye, an amber iris (`--amber-fill`) with an `--on-amber` pupil between them. The brackets mean code, the eye means it is always watched. Geometry lives once in `web/src/lib/brand-mark.ts`; the UI mark (`components/ui/guardian-logo.tsx`), the favicon (`app/icon.tsx`) and the PDF report all draw from it.
- **Wordmark:** "**Guard**" in Geist 700 (the armour) + "ian" in Geist Mono 400 (the code), one word with no gap. Tracking -0.03em on Guard, -0.06em on ian.
- **Colour:** brackets take `currentColor` (`--text`), so the mark flips with the theme. The iris is the only amber, which keeps the logo inside the amber budget (§4.3, item 1).
- **Where it goes:** the full logo at 22px mark + 16px wordmark in the sidebar brand row and on the sign-in card; the mark alone in the top bar below 1024px, where the sidebar is hidden; mark + wordmark in the PDF report header.
- **Favicon:** the mark on an ink tile (`#141413`, radius 22%), white brackets. The tile is what lets one icon read on light and dark browser tabs, including Safari, which ignores media queries inside SVG favicons. The tile is for the favicon only: **NEVER** put the mark on a tile inside the UI (§9).
- **NEVER** redraw, recolour, outline or animate the mark; **NEVER** set the wordmark in one face.

## 5. Typography

### 5.1 Faces

| Face | Job | Loaded weights |
| --- | --- | --- |
| **Geist** | Everything: UI, titles, body, labels, figures | 400, 500, 600 |
| **Geist Mono** | Code only: file paths, line ranges in code, SHAs, branch names, IDs, diffs, log timestamps, terminal output | 400, 500 |

- Load with the `geist` npm package (`GeistSans`, `GeistMono`) in `app/layout.tsx`. Fallbacks: `-apple-system, "Segoe UI", system-ui, sans-serif` and `ui-monospace, "SF Mono", Consolas, monospace`.
- **NEVER** a third face. **NEVER** monospace for labels, numbers, headings or decoration.

### 5.2 Scale

Five sizes do the work; two more exist for one job each.

| Token | Size / line | Weight | Tracking | Use |
| --- | --- | --- | --- | --- |
| `--fs-title` | 24 / 32 | 600 | -0.02em | The screen's `h1` (20/28 on phones) |
| `--fs-stat` | 20 / 28 | 500 | -0.01em | Stage values in the pipeline (16/24 on phones) |
| `--fs-section` | 16 / 24 | 600 | -0.01em | Well titles (`h2`) |
| `--fs-lead` | 15 / 22 | 400 | 0 | The one finding sentence under the `h1` |
| `--fs-body` | 14 / 20 | 400, 500 | 0 | Body, nav, rows, buttons |
| `--fs-code` | 13 / 22 | 400 | 0 | Code blocks and diffs (mono) |
| `--fs-meta` | 12 / 16 | 400, 500 | 0 | Meta, units, pills, timestamps, inline code in rows |

- **NEVER** under 11px. **NEVER** over 32px on an app screen; nothing here is a landing page.
- Weights: 400 for reading, 500 for emphasis inside UI (row titles, selected tab, agent names), 600 for titles and the primary button. **NEVER** 700+, except the "Guard" of the wordmark (§4.7).
- Headlines and titles: **MUST** fit on one line at desktop and two on a phone. Cut words before shrinking type.

### 5.3 Figures

- **MUST** set `font-variant-numeric: tabular-nums` on every number that is counted, timed, compared or updated (the `.num` utility).
- **MUST** right-align numeric columns, with the header right-aligned over them.
- A unit is a smaller, fainter suffix: `847` + `files`, `38` + `s`. The value is in `--text`, the unit in `--faint` at `--fs-meta`.

### 5.4 Case and punctuation

- **Sentence case** for everything: buttons ("Open pull request"), titles, tabs, labels, menu items, table headers. Product names keep their case (GitHub, Docker, Semgrep).
- **NEVER** uppercase with letter-spacing as a label style.
- Ranges use an en dash with no spaces: `L42–58`, `09:14–09:20`.
- Truncate with an ellipsis on one line. **NEVER** break inside a word, a path or a range; truncate the path from the middle when the filename matters (`backend/…/users.py`).

---

## 6. Space and layout

### 6.1 Scale (4px base)

| Token | Value | Typical use |
| --- | --- | --- |
| `--s1` | 4 | Icon to tiny label, journey segment gap |
| `--s2` | 8 | Icon to label, between buttons, list padding |
| `--s3` | 12 | Row horizontal padding, inner gaps |
| `--s4` | 16 | Stage padding, between form fields |
| `--s5` | 20 | Well header horizontal padding |
| `--gap` | 12 | **The gap between cards**: between wells, between the two columns, under the pipeline |
| `--s6` | 24 | Sheet padding, title row to content |
| `--s8` | 32 | Large separations, phone bottom padding |
| `--s12` | 48 | Between unrelated sections on long screens |

- **NEVER** arbitrary values (13px, 22px). Exceptions are fixed component dimensions defined in this doc (row heights, 6px status dot).
- **One gutter per screen.** The gap between cards is `--gap` (12px) horizontally and vertically. The space inside a card (20px sides) is always larger than the space between cards, so each card still reads as one group.

### 6.2 Shell (desktop)

```
┌──────────┬──────────────────────────────────────────────┐
│ sidebar  │ top bar 48px: breadcrumb · search · theme    │  ← one frame tint, no line
│ 232px    ├──────────────────────────────────────────────┤
│          │ ╭─ sheet ──────────────────────────────────╮ │
│ mark     │ │ 24px padding                             │ │
│ repo ⇅   │ │ title row                                │ │
│ nav      │ │ pipeline                                 │ │
│          │ │ main column 1fr  │ 24 │  rail 384px      │ │
│ person   │ ╰──────────────────────────────────────────╯ │ ← 8px inset right and bottom
└──────────┴──────────────────────────────────────────────┘
```

Grid arithmetic at 1440px: 232 sidebar + 1200 sheet + 8 inset = 1440. Sheet 1200 − 2 × 24 = 1152 content = 756 main + 12 gap + 384 rail. **MUST** write this sum in a comment wherever a grid is defined.

- **The frame never scrolls.** Sidebar (`position: sticky; top: 0; height: 100vh`) and top bar (`position: sticky; top: 0`, `--frame` fill) stay in place; only the sheet scrolls under the top bar. A sidebar taller than the window scrolls inside itself.
- **Columns end level.** In any multi-column row, the last card of each column fills the leftover height (`flex: 1`) so every column ends on the same line. A card whose content can grow without limit (the agent log) gets `flex: 1 1 0; height: 0` and scrolls inside itself, so it never decides the row's height.

### 6.3 Breakpoints

| Name | Width | Behaviour |
| --- | --- | --- |
| Phone | < 640 | Frame gone; 48px top bar with menu, crumb, theme. Title 20px. Buttons fill the row. Pipeline stacks to one column. Rows become two-line items. Diff scrolls inside its own frame. |
| Tablet | 640–1024 | Frame folds into the top bar; the sheet is the screen. Pipeline scrolls sideways inside its row. Workspace is one column. |
| Small desktop | 1024–1180 | Sidebar returns; workspace is one column, rail below main. |
| Desktop | 1180+ | Full shell, main + 384px rail. **Primary target: 1440×900.** |
| Wide | 1600+ | The sheet grows; content stays readable (prose capped at 80ch). |

- **NEVER** let the page scroll sideways. Only a diff, a log line or a wide table may, inside its own frame.
- **MUST**, at 1440×900, show every block the screen exists for (title, finding, pipeline, the first rows of violations, the PR draft) without scrolling.

### 6.4 Density

Guardian is a medium-density tool: **two-line rows at 64px** (title, then path · lines · category), 32px nav rows, 36px controls. **NEVER** a one-line compact mode or a density toggle; long paths stay readable. Density changes row pitch, padding and type together, never one alone.

---

## 7. Shape

| Token | Value | Use |
| --- | --- | --- |
| `--r-chip` | 4px | Pills, severity, kbd hints, inline code |
| `--r-control` | 6px | Buttons, inputs, rows, nav items, diff frame, fact strip |
| `--r-well` | 8px | Wells, the pipeline |
| `--r-sheet` | 12px | The sheet |
| full | 999px | Status dots, avatars, toggles only |

- **Tight family, chosen once:** radii step down as surfaces nest: sheet 12 → well 8 → row and control 6 → chip 4. No soft (16px+) corners anywhere.
- **NEVER** mix radii on one component. **NEVER** a pill-shaped button.

---

## 8. Separation and elevation

> **v4 (2026-12-03), decided by Arham:** Guardian adopts the tweakcn "vercel" theme (`web/src/app/theme.css`, `pnpm dlx shadcn@latest add https://tweakcn.com/r/themes/vercel.json`) with amber as `--primary`. **Cards now carry a real 1px `--border` plus `--shadow-xs`**, as shadcn does; this replaces the tone-only rule below for cards (well, KPI card, stage, notice, secondary button) and the inset panel. Interactive states still change the background, never the border. Lists inside a card keep their inset rules.

- **Containers separate by tone.** Frame, sheet, well, hover and active are each one step apart.
- **Lines are allowed in exactly three places:** between rows of the same list (`--rule`, 1px, drawn as `box-shadow: inset 0 1px 0 var(--rule)`), under a tab row (1px), and the 2px gap that splits a divided strip (pipeline stages, fact strip), which is the sheet showing through, not a drawn line.
- **Shadows are for floating things only**: menu, popover, dialog, toast, tooltip, command palette. Use `--shadow-float`. **NEVER** a shadow on a resting well, button or row.
- **Interactive states change the background, never the border.** Hover → `--hover`, selected → `--active`, focus → ring.
- **z-index** scale, nothing in between: base 0, sticky header 10, dropdown/popover 40, dialog overlay 50, toast 60, tooltip 70.

### 8.1 Scrollbars

Scrollbars are part of the brand: thin, quiet, and they **never move the layout**.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--scroll-thumb` | `#C4C4C0` (1.6:1 on well) | `#4A4A47` (2.0:1 on well) | Thumb at rest: present, not loud |
| `--scroll-thumb-hover` | `#8F8E8A` (3.1:1 on well) | `#75746F` (3.8:1 on well) | Thumb while the pointer is in that scroll area (≥ 3:1, the non-text minimum) |

- **Shape:** an 8px lane with a 4px fully rounded thumb (2px transparent inset), **no track fill, no arrow buttons**, transparent corner.
- **Two code paths, never mixed.** Chrome, Edge and Safari use `::-webkit-scrollbar` styling; Firefox uses `scrollbar-width: thin` + `scrollbar-color`. Chrome ignores the `::-webkit-scrollbar` rules as soon as `scrollbar-color` is set and falls back to its native bar, which on Windows draws arrow buttons. So the standard properties sit inside `@supports not selector(::-webkit-scrollbar)`.
- **No layout shift, ever.** `html { scrollbar-gutter: stable }` reserves the lane even when the page doesn't overflow. Every inner scroll area that can switch between overflowing and not (agent log, sidebar, menus with many items) also gets `scrollbar-gutter: stable`. Measured: locking page scroll moves content **0px** with the gutter and **10px** without it.
- **NEVER** hide scrollbars on a scrollable region a person reads (log, diff, lists). The one exception is a sideways tab row on phones, which is swiped.
- **NEVER** auto-hide-then-show scrollbars with an animation, and **NEVER** make them appear only on hover. A bar that pops in and out reads as a glitch.

```css
html { scrollbar-gutter: stable; }
html.scroll-locked { overflow: hidden; }          /* the overlay provider toggles this */

@supports selector(::-webkit-scrollbar) {
  ::-webkit-scrollbar { width: 8px; height: 8px; }
  ::-webkit-scrollbar-track, ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
  ::-webkit-scrollbar-thumb { background-color: var(--scroll-thumb); background-clip: content-box;
    border: 2px solid transparent; border-radius: 999px; }
  :where(body *):hover::-webkit-scrollbar-thumb { background-color: var(--scroll-thumb-hover); }
}
@supports not selector(::-webkit-scrollbar) {
  * { scrollbar-width: thin; scrollbar-color: var(--scroll-thumb) transparent; }
  :where(body *):hover { scrollbar-color: var(--scroll-thumb-hover) transparent; }
}
```

---

## 9. Icons

- **Set:** Phosphor Icons (`@phosphor-icons/react`), `fill: currentColor`. Two weights only: **regular** and **fill**.
- **The fill rule:** an icon inside an interactive element (nav item, button, icon button, selectable row) shows **regular** at rest and switches to **fill** on hover, on the current nav item (`aria-current="page"`) and on the selected item. The swap is instant (no cross-fade). Static icons (meta line, verdict, log) stay regular. Status icons (check, x, spinner) never swap.
- **Choose icons whose fill weight is the shape itself.** **NEVER** an icon whose fill version draws a box or tile behind the glyph (Phosphor `Pulse` fill is a square, so Runs uses `PlayCircle`).
- **Sizes:** 16px everywhere in UI (nav, buttons, rows, headers); 14px inside 12px text; 12px for the severity glyph; 20px only for the mark.
- **Colour:** inherits text colour. Icons are `--muted` at rest in nav and `--text` when the item is current.
- **NEVER** an icon on an extra background: no tinted square, circle, chip or tile behind any icon. **NEVER** an icon on top of a heading or a stat. **NEVER** emoji.
- **MUST** give every icon-only button an `aria-label`. Decorative icons next to a word get `aria-hidden="true"`.
- **MUST** declare icons once (a sprite or a shared component map), never paste the same path twice.

| Concept | Phosphor icon |
| --- | --- |
| Runs | `PlayCircle` |
| Violations | `ShieldWarning` |
| Pull request | `GitPullRequest` |
| Rules | `BookOpen` |
| Settings | `SlidersHorizontal` |
| Docs / help | `Question` |
| Branch | `GitBranch` |
| Commit | `GitCommit` |
| Duration | `Clock` |
| File | `FileCode` |
| Done | `Check` |
| Failed | `X` |
| In progress | `CircleNotch` (rotating) |
| Waiting | `CircleDashed` |
| Retry | `ArrowCounterClockwise` |
| Stop | `Stop` |
| Search | `MagnifyingGlass` |
| Theme | `Moon` / `Sun` |
| Switcher | `CaretUpDown` |
| Expand / collapse | `CaretRight` (rotates 90°) |
| External link | `ArrowUpRight` (after the label) |
| Merged | `GitMerge` |
| New run | `Plus` |
| Start run | `PlayCircle` |
| Ingestion (plan) | `GitBranch` |
| Sandbox (plan) | `Cube` |
| Menu (phone) | `List` |
| Jump to latest | `ArrowDown` |
| Notice | `Info` |

```tsx
// components/ui/icon.tsx: one place decides regular vs fill
<span className="group/icon">  {/* the interactive parent carries `group` */}
  <Icon weight="regular" className="group-hover:hidden group-aria-[current=page]:hidden" />
  <Icon weight="fill" className="hidden group-hover:block group-aria-[current=page]:block" />
</span>
```

---

## 10. Components

Every component lists anatomy, sizes and **all** of its states. A component is not done until each state exists.

### 10.1 Buttons

| Variant | Fill | Label | Hover | Use |
| --- | --- | --- | --- | --- |
| Primary | `--amber-fill` | `--on-amber`, 600 | `--amber-fill-hover` | The one action the screen exists for. **One per screen.** |
| Secondary | `--well` (on sheet) / `--sheet` (in well) | `--text`, 500 | `--active` | Real alternatives: Stop run, Cancel |
| Ghost | none | `--muted`, 500 | `--hover`, label `--text` | Tertiary: Show all, Retry, Copy |
| Icon | none, 32×32 | `--muted` | `--hover` | Toolbar utilities. Always `aria-label`. |
| Danger | `--critical-bg` | `--critical`, 500 | one step darker tint | Destructive, always confirmed (§10.15) |

- Height 36px (`--control-h`), small 28px. Padding 0 14px. Radius 6 (`--r-control`). Icon 16px, 8px before the label.
- Pressed: `transform: scale(.98)` for 120ms.
- Focus: 2px `--amber-ink` outline, 2px offset.
- Disabled: `--well` fill, `--faint` label, `cursor: not-allowed`, **and** a tooltip or adjacent text that says why ("No verified fixes yet").
- Loading: keep the width and the fill, swap the icon for a rotating `CircleNotch`, label says what is happening ("Opening…", "Preparing PDF…"), `aria-busy="true"`. **MUST** ignore further clicks until the work ends (disabled plus a ref guard for a click that lands before the re-render), then return to the normal label. A failure is shown next to the button in `--critical`, and the button works again. This applies to every button that waits on the server: Start run, Download PDF, rule switches.
- A count belongs inside the button when it scopes the action: "Open pull request **3**" (tally on a 12% ink tint).
- Labels are verbs that name the result: "Open pull request", "Stop run", "Retry with tests in context". **NEVER** "Submit", "OK", "Click here".
- Touch (`pointer: coarse`): min height 44px.

### 10.2 Text inputs, token fields, selects

- Label **above**, 13px / 500, `--text`, 8px gap. **NEVER** a placeholder as the only label. **NEVER** a floating label.
- Height 40px in forms (44px on touch), 32px in toolbars. Padding 0 12px. Radius 6 (`--r-control`).
- Fill: `--well` on a sheet, `--sheet` inside a well. **No border.**
- Placeholder: `--faint` (passes 4.5:1). A placeholder shows the format ("owner/repo or a github.com link"), never the label.
- Hover: `--hover` fill. Focus: 2px `--amber-ink` ring via `box-shadow`, fill unchanged.
- Code-like values (branch, token, SHA) are typed in Geist Mono 13px; names and URLs in Geist.
- **Every field has a help line** (12px `--faint`, 8px below) that says what the value is used for. On error the same line turns into the error: `--critical` text with an `X` icon, and the field gets a 2px `--critical` ring and `aria-invalid="true"`. Fixing the value restores the help line. The line is linked with `aria-describedby`.
- **Validate on blur** (only once something was typed) **and on submit**. Never on every keystroke. On submit, every invalid field shows its error and focus moves to the first one.
- Error messages say what to do: "Enter the repository to scan.", "That isn't a GitHub repository. Use owner/repo or a github.com link.", "GitHub tokens start with ghp_ or github_pat_ and have no spaces."
- **Token / secret fields:** Geist Mono, masked by default, a ghost "Show"/"Hide" button inside the field's right end (vertically centred, `aria-pressed`), never echoed back after save (show `ghp_…Qx1` with the last three characters).
- **Repository field:** accepts `owner/repo`, `https://github.com/owner/repo` and `.git` URLs; cleans to `owner/repo` on blur so the person sees what Guardian will use.
- Spacing: 8px label to field, 8px field to help, 20px between fields, 24px from the last help line to the actions. Actions are right-aligned, secondary first, primary last; on phones they share the row equally.

### 10.3 Toggle, checkbox, radio

- **Switch** (`role="switch"`, `aria-checked`): 28×16, a 12px `--sheet` knob. Off track `--control-mid` (3:1, so "off" is still visibly a control); on track `--text` (near-black in light, off-white in dark). **NEVER** amber or green for "on". The knob slides 12px in `--t-fast`. An invisible `::before` grows the hit area to 44px without changing the look. The switch is labelled by its row title and described by its row text.
- **Checkbox:** 16px, radius `--r-chip`, `--sheet` fill with a 1.5px inset `--control-mid` ring at rest; checked = `--text` fill with a `--sheet` tick, ring gone. A locked option stays checked, uses a `--muted` fill and label, and a line below says why ("Critical violations are always fixed."). Used for settings choices and bulk actions only.
- **Radio choices of 2–4 short values** use the segmented control (§10.5), not a column of radio dots.
- Each control's label is clickable; the hit area is at least 32px tall (44px on touch).
- `--control-mid` (light `#8F8E8A`, dark `#75746F`) is the one mid grey for non-text controls: switch off-track, checkbox ring, active scrollbar thumb.

### 10.4 Tabs (underline)

- Sit on a full-width 1px `--rule`. Label 14px; selected label `--text` 500 with a 2px `--amber-fill` indicator exactly as wide as the label; others `--muted`.
- A count follows the label in `--faint` ("Critical 2").
- Counts are computed from the current data and update with it.
- On phones, tabs scroll sideways inside their row. `role="tablist"`, arrow keys move between tabs.

### 10.5 Segmented control

- For 2–4 mutually exclusive views or values (Unified / Split diff; sandbox retries 1 / 2 / 3). 28px tall, 2px track padding, segments at least 44px wide, radius `--r-chip` inside a `--r-control` track. As wide as its options, never stretched.
- Track is one step from its surface: `--well` on a sheet, `--sheet` inside a well. Selected segment `--active` with `--text` 500; others `--muted`, `--hover` on hover.
- Built from real radio inputs (visually hidden, still focusable) so arrow keys work natively; the focus ring sits on the segment.

### 10.5a Buttons inside wells

- A control is always one step from what it sits on. Inside a well (or a settings panel), secondary buttons and inputs take `--sheet`, with `--active` / `--hover` on hover. A component with its own fill (the inverted "Jump to latest", the danger button) does not carry the secondary class, so this rule never overrides it.

### 10.6 Pipeline

The run's five stages in one divided strip: **Ingestion → Detection → Patches → Sandbox → Pull request.**

- Anatomy per stage: name (13/500) + state icon (right), value (20/500, tabular) + unit, one note line (12px `--faint`), a 4px progress bar at the **true ratio**.
- States: `done` (check in `--positive`, bar `--muted`), `active` (rotating loader in `--amber-ink`; bar shows done in `--muted`, live in `--amber-fill`, failed in `--critical`), `waiting` (dashed circle, value `—`, empty track), `failed` (x in `--critical`, note says what failed), `not reached` (a finished run whose stage produced nothing, such as no pull request because no fix passed: `MinusCircle` in `--faint`, value `—`, the note says why). **NEVER** a check on a stage that produced nothing.
- Stages are split by the sheet showing through a 2px gap, not by lines.
- Values come from the data: Patches = patched / total, Sandbox = passed with failed and running in the note.
- Phone: one stage per row, value and note side by side.

### 10.7 Violation row and the journey

- Grid: severity (92px column) · title + path line (flexible) · status + journey (right).
- Title 14/500, one line, ellipsis. Path line: path in Geist Mono 12px `--muted`, then the line range (tabular), then the category in `--faint`.
- **Journey:** four segments (detected, patched, sandboxed, in PR), each 14×4px, radius 2, 3px apart. Done `--muted`, live `--amber-fill`, failed `--critical`, not yet `--track`. `role="img"` with an `aria-label` naming the status.
- Hover `--hover`, selected `--active` (it drives the patch view), focus ring. Arrow keys move, Enter selects.
- Cap overview lists at 6 rows with "Show all 12" and a "6 of 12" count. **NEVER** paginate a short list.

### 10.8 Diff viewer

- Unified by default; split view optional via segmented control.
- Frame: `--sheet` inside the patch well, radius 6, scrolls horizontally inside itself.
- Columns: old line number, new line number (both 44px, right-aligned, tabular, `--faint`), sign (20px), code.
- **Code stays in `--text`** on added and removed rows. The change is carried by the row tint (`--diff-add-bg`, `--diff-del-bg`) and the coloured sign and line number (`--diff-add-ink`, `--diff-del-ink`). Context rows in `--muted`.
- Signs are `+` and `−` (U+2212), never colour alone.
- Header: `Patch` + file icon + path (mono) + delta `+1 −5` (mono, green and red).
- Above the code: **"Why this fix."** one or two sentences naming the rule and what moved where.
- Below the code: the sandbox verdict line ("Passed in sandbox · 214 tests, ruff clean, 38 s" or "Failed after 2 retries · 212 passed, 2 failed" with the stderr excerpt and a Retry action).
- Secrets in diffs are always masked (`ghp_9fK2••••Qx1`).

### 10.9 Code and inline code

- Block code: Geist Mono 13/22 on the opposite surface, radius 6, 12px 16px padding, scrolls horizontally, never wraps.
- Inline code in prose: Geist Mono at the surrounding size minus 1px, `--text`, no background chip. The face change is the signal.
- stderr / terminal output: Geist Mono 12/20, `--muted`, wraps (`pre-wrap`), max 8 lines with "Show full output".

### 10.10 Agent log

- **Terminal order:** oldest at the top, newest at the bottom, so the run reads as a story from clone to PR. Each entry: timestamp (Geist Mono 12, `--faint`, 64px column) · agent name (13/500) · message (13/20, `--muted`, inline code in `--text`).
- Entries separated by a 1px inset rule.
- The newest (bottom) entry gets " · now" in `--amber-ink`. The header shows a pulsing amber dot + "Streaming" while the SSE stream is open, and "Ended 09:20" when it closes.
- **Auto-follow:** on load and on every new entry, the list scrolls to the bottom, but only while the person is within 24px of the bottom. Re-pin after webfonts load (line heights change).
- **When the person scrolls up**, following stops and a **"Jump to latest"** button (`ArrowDown` icon, small, inverted fill: `--text` background, `--sheet` label) floats 12px above the log's bottom edge, centred. Clicking it scrolls to the bottom, resumes following and hides the button.
- **MUST** use `aria-live="polite"`.
- Messages state facts with numbers and paths: "#5 failed: 2 tests patch the old import path." **NEVER** "Thinking…", "Working on it", or a blinking cursor.

### 10.11 Pull request draft and the fact strip

- Title (14/500, the conventional-commit title the PR will get), branch (mono 12, `git-branch` icon).
- **Fact strip:** one container split by 2px gaps into equal cells; each cell a 12px `--faint` label over an 18/500 tabular value with a faint unit. 3–5 cells. **NEVER** one card per number, never an icon on a number.
- Included fixes as a checklist (`check` in `--positive`), then one `--faint` line for what is left out and why.

### 10.12 Wells and well headers

- Fill `--well`, radius 8, no border, no shadow.
- Header: `h2` 16/600 on the left; one quiet aside on the right (a sort note, "Draft", a delta, a "Streaming" state). 16px top, 20px sides.
- Wells in one row **MUST** end level (measured: the bottoms match to the pixel). The tallest column sets the height; the last well in each other column stretches to meet it (§6.2).

### 10.13 Sidebar and top bar

**v4 (2026-12-03), tweakcn inset:** the sidebar sits flat on `--sidebar`; the work is one inset panel beside it (8px margin, 1px `--border`, `--shadow-xs`, radius 12, `--background`) whose sticky 56px top bar has a 1px bottom border and holds only the breadcrumb. In the sidebar, from the top: the brand; the **account card** (`--well`, 32px amber initial, `@login` 13/600, "Manage GitHub access", opens the installation settings); **New run**, full width in `--foreground`; nav groups **Workspace** (Overview, Runs) and **Security** (Rules) under 11px uppercase labels; 36px links whose icon is `--faint`, `--text` on hover and `--amber-ink` when current (via `--nav-icon`); count badges, amber for Needs you and `--well` for rules on; at the foot a **Light / Dark** segmented switch. Below 1024px the panel goes edge to edge and the sidebar folds into the menu.

- **Sidebar** 232px on `--frame`: the logo (§4.7) (48px row, aligned with the top bar), a full-width **New run** button (`Plus` icon, `--sheet` fill on the frame, the sidebar's only button), then the nav: **Overview** (`SquaresFour`), **Runs** (`PlayCircle`, with the "needs you" count), **Rules** (`ListChecks`). At the bottom, the **connected GitHub account**: a 24px initial, `@login` (13px) and "Manage access ↗" (12px `--faint`, opens GitHub in a new tab); when nothing is connected, "Not connected" with a **Connect GitHub** text link. The account row is the scope of everything on screen, so it is always visible. (The repository switcher waits until there is per-user sign-in; the Overview lists every repository instead.)
- **Phone and tablet (< 1024px):** the sidebar folds into a `List` menu button at the left of the top bar (`aria-label="Open menu"`). It opens the same nav, New run and account row in the one overlay (§10.15), full screen on a phone; choosing a destination closes it.
- Nav rows 32px, 8px padding, icon 16 + 10px + label 14px `--muted`. Current: `--active` fill and `--text` label with `aria-current="page"`. **NEVER** a coloured pill or a left accent bar.
- A count on a nav item only when it is a queue to act on ("Pull requests 3").
- **Top bar** 48px on `--frame`, no line under it: breadcrumb (left, last item `--text` 500), search centred (32px, `--sheet` fill, `Ctrl K` hint), theme toggle (right).

### 10.14 Search and command palette

The top bar keeps a real search field: it is the front door to the command palette, the fastest way through a run.

**Trigger**
- A 32px field centred in the top bar: `MagnifyingGlass` icon, "Search files, rules and runs", and a shortcut hint on the right (`Ctrl K` on Windows and Linux, `⌘ K` on macOS, detected once).
- `Ctrl K` / `⌘ K` opens it from anywhere and closes it again if it's open. The trigger has `aria-haspopup="dialog"` and `aria-keyshortcuts="Control+K Meta+K"`.
- On phones the field is hidden; the palette opens from the menu sheet.

**Anatomy**
- A dialog (`role="dialog"`, `aria-modal`, a visually hidden title "Search Guardian") on `--sheet`, `--shadow-float`, radius `--r-well`, 560px wide (full width minus 32px on small screens), 14vh from the top, over `--scrim`.
- **Field row** 52px: search icon, a 15px input with focus already in it, an `Esc` hint. A 1px `--rule` under it.
- **Results** up to 360px (or 56% of the screen), scrolling inside with a reserved gutter. Group labels 12px `--faint` in this order: **Actions, Files, Rules, Runs**. Each result is a 36px row: 16px icon, the label in `--text`, and an optional right-aligned hint in `--faint` (paths and rule sources in Geist Mono).
- **Footer** 1px `--rule` above: "↑ ↓ to move · Enter to open · Esc to close".

**Content** (built from the same data as the screen, never a separate list)
- **Actions** name the result with its number: "Open pull request with 3 fixes", "Stop run #48", "Switch to dark theme", "Show all 12 violations".
- **Files:** one row per file that has a violation; it opens that file's **most severe** violation and selects its row.
- **Rules:** each learned rule with the file it came from.
- **Runs:** recent runs with their outcome in words ("Yesterday · 9 violations, PR #141 merged").

**Behaviour**
- Typing filters label and hint together, case-insensitive; the first match becomes active.
- ↑ ↓ move the active row and wrap around. Hovering with the mouse moves it too. Enter or click runs it. The active row uses `--active` and its icon switches to fill, the same as a selected list row.
- The input owns focus the whole time; results are linked with `aria-activedescendant`, so screen readers announce the active row.
- After running a result, focus goes to what it acted on (the selected violation row, the PR button). After Escape or a scrim click, focus returns to the search field.
- **No results:** keep the frame and say what was searched: "No files, rules or runs match “zzzz”."

### 10.15 Overlays: menus, popovers, dialogs, toasts, tooltips

- **One global overlay provider** at the app root owns open/close state. Components request an overlay; they never hold their own.
- **Scroll lock without a jump.** While a dialog, drawer or command palette is open, the provider adds `scroll-locked` to `<html>` (page scroll stops) and removes it on close. Because the scrollbar lane is reserved (§8.1), nothing behind the overlay moves sideways and nothing flickers. **NEVER** lock scroll by setting `overflow: hidden` on `body` with padding compensation, and **NEVER** for menus, popovers, tooltips or toasts (they don't lock scroll at all).
- Overlays open and close with opacity and a 0.96 → 1 scale only (`--t-base`/`--t-slow`). The scrollbar, the page and the frame do not change during the transition.
- All floating surfaces: `--sheet` fill, `--shadow-float`, radius 8 (dialogs) or 6 (menus, toasts).
- **Dialog:** an accessible title (`aria-labelledby`), traps focus, closes on Escape and on overlay click (unless destructive and unsaved), returns focus on close. Backdrop `--scrim`: `rgba(20,20,19,.4)` light, `rgba(0,0,0,.6)` dark. Width 480px; actions bottom right, primary last.
- **Destructive confirm:** names the object and the consequence ("Delete run #48? Its patches and logs are removed. Pull requests already opened stay on GitHub."), the confirm button repeats the verb ("Delete run").
- **Menu:** 6px radius, 4px padding, 32px items, `--hover` on hover, keyboard navigable.
- **Toast:** bottom right, 360px, one sentence + optional action, auto-dismiss 5s (never for errors), stacks up to 3.
- **Tooltip:** 12px on `--text` fill with `--sheet` label (inverted), 4px radius, 400ms delay in, instant out, no arrow.

### 10.16 People

- 24px circle, two initials 11/600, pale tint of the person's own hue with dark text of the same hue (light) or the reverse (dark).

---

## 11. Screen rules

### 11.1 Title row

- `h1`: the object's name, a noun ("backend-api"), with its run number in `--faint` beside it. **NEVER** "Dashboard", "Welcome back" or a greeting.
- Under it, **the finding:** one 15px sentence that states what matters most in this run's data, with numbers: "12 violations, **2 critical**. 3 fixes passed the sandbox and are ready for a pull request; 1 failed its tests twice and needs a person."
- Then the meta line (12–13px `--faint`, icons 16): branch, commit SHA (mono), start time and duration.
- Right: the secondary action(s) and the one primary.

### 11.2 Screen questions

| Screen | The one question | Biggest element | Primary action |
| --- | --- | --- | --- |
| Overview | Is my code getting safer, and what needs me now? | The fact strip + "Needs you" list | New run |
| Run detail (reference screen) | What did Guardian find, and which fixes are ready to ship? | Violations with their journeys | Open pull request (n) |
| New run | Which repo, and is Guardian allowed in? | The repo + token form | Start run |
| Runs list | Which run needs me? | Runs table, failing first | New run |
| Violations (repo) | What is still open across runs? | Violations table | Fix selected |
| Pull requests | What did Guardian ship, and was it merged? | PR table with checks | Open on GitHub |
| Rules | What does Guardian think the rules are? | Rule list with source file | Edit in steering |
| Settings | Who and what can Guardian touch? | Settings in two columns | Save per panel |

### 11.2a Overview

Answers **"is my code getting safer, and what needs me now?"** URL `/`; the sidebar's first item and the front door once anything has run. With no runs at all, `/` opens New run (§11.5 first run).

- **Title row:** `h1` "Overview"; the finding counts what needs a person across every repository: "2 repositories. **6 pull requests waiting for review**, 1 run with no fix." Primary **New run**.
- **v4 (2026-12-03): every block is a tweakcn card** (`--card`, 1px `--border`, `--shadow-xs`, radius 12, `--gap` 12 between cards).
- **Four KPI cards** (`repeat(4, 1fr)`), each a link, in the tweakcn dashboard style: a faint wash rising from the foot (`--foreground` 4% into `--card`); the 14px `--muted-foreground` label with an outlined badge on the right; the 30px/600 figure (unit in 14px); then, 24px lower, a 14/500 line with its icon and a 14px `--muted-foreground` line.
  - **Violations found**: badge "1 critical" (critical tone when above 0); "3 critical or high"; "Latest run of 2 repositories".
  - **Fixed in sandbox**: "1 of 3", badge "33% passed" (positive tone); "No fix failed its tests" or "n fixes failed tests"; "2 skipped with no safe fix".
  - **Pull requests**: badge "6 open"; "6 waiting for review"; "0 merged, 0 closed".
  - **Rules learned**: badge "5 on"; "5 on, 0 off"; "From 1 file in your repositories". Links to Rules.
  All come from the same rows as the Runs list (asserted: fixed ≤ found).
- **Row 1, `2fr 1fr`:** **Fixes per run**, an evilcharts stacked area chart (`@evilcharts/recharts-area-chart`, Recharts) of the last 12 runs, oldest left: "Fixed in sandbox" in `--chart-2` at the bottom, "Not fixed" in `--chart-1` (amber) on top, so the top edge is everything found; gradient fill, solid 1.5px strokes, legend top right, tooltip on hover, and an `aria-label` that reads every run's figures. Beside it **By severity**: four rows, the severity mark, "n · %", a 6px meter in the severity's tone.
- **Row 2, `2fr 1fr`:** **Needs you** (at most 4 rows, then "View all n" in the header): runs that fixed nothing, critical violations without a passing fix, PRs to review; each row an icon, a title, a 12px `--faint` line, the time and a caret, the whole row a link. Empty: "Nothing needs you. Every fix Guardian made is merged or waiting on GitHub." Beside it **Repositories**: a 32px initial mark, `owner/` in `--faint` + name, the latest run's status pill, `branch · run #n · when`, "1 of 3 fixed", and a 4px `--positive` meter.
- **Below 1180px** the KPI cards go 2×2 and the rows stack; **below 640px** the KPI cards stack and the Needs you time hides.
- Never name a class after a Tailwind utility (`fixed` is `position: fixed`); Tailwind scans our markup too.
- Vendored evilcharts source lives in `web/src/components/evilcharts/` and is excluded from Biome lint; our two edits there are marked `Guardian:`.

### 11.2b Run detail layout

- **Title row** as §11.1. The primary is **View pull request #6** (↗, new tab) once a PR exists; **View report** is secondary.
- **Outcome notice** directly under the title row, only when a finished run did not ship every fix. A partial run uses the neutral Notice (§11.6) with `Info`: "1 of 3 fixes shipped in pull request #6. 2 were skipped: …". A run that shipped nothing uses the outcome's own pale pair: "No fix passed, so no pull request was opened. 2 fixes were skipped: the run reached its 40-minute limit." The reason is the most common skip reason or the run's error, quoted from the data. `XCircle` + `--critical` on `--critical-bg` for failed or unfixed; nothing for runs whose fixes all shipped.
- **Pipeline** (§10.6).
- **Review row:** violations and their patch **side by side**, so reviewing never needs a scroll between list and diff: `minmax(320px, 400px) 1fr` with the one `--gap`. Selecting a violation swaps the patch in place; the selected row takes `--active`.
- **Below:** the pull request card and the agent log, `1fr 1fr`, ending level (§6.2); the log scrolls inside itself at a fixed 320px. The PR card lists every violation: `Check` + title for what went in, `MinusCircle` + "Left out (skipped): title" in `--faint` for the rest, then "Open #6 on GitHub ↗".
- **Below 1180px:** the review row stacks (list, then patch), then PR, then log.

### 11.3 Runs list

Answers **"which run needs me?"** One table in one card (v4, §8), with the tabs above the card. URL `/runs`; the sidebar's Runs item.

- **Title row:** `h1` "Runs"; the finding sentence counts what needs a person, computed from the rows: "1 running, **2 pull requests waiting for review**, 1 run failed to start." (bold only on the part that asks for action). Primary **New run** on the right.
- **Tabs:** All · Running · Needs you · Done, each with its count. "Needs you" = an open PR to review, or a run that failed. "Done" = merged, or no violations.
- **Order:** Running, then Needs you, then Done; newest first inside each group. **NEVER** pure date order: a failure from last week must not sink under today's clean runs.
- **Columns** (two-line rows, ~64px; header 12px `--faint`, sentence case, no fill):

| Column | Line 1 | Line 2 | Align |
| --- | --- | --- | --- |
| Run | repository name (14/500, the link) with `#48` in `--faint` after it | `branch · sha` in Geist Mono 12 `--muted` | left |
| Status | the **run status pill** (below) | why, 12px `--faint`; a failure's reason in `--critical` | left |
| Found | count, tabular | | right |
| Fixed | verified **/ found** (the total in `--faint`) | | right |
| Progress | a 112px bar at the true ratio: verified `--muted`, failed `--critical`, live `--amber-fill` | | left |
| Pull request | `#141` | Open / Merged | left |
| When | recency ("Today 09:14", "Mon 16:02", "7 days ago") | duration | right |

- **Run status pill** (22px tall, `--r-chip`, 12px/500, a 14px glyph then the word; 7:1 on its own tint, §4.2). The glyph carries the meaning, so it never depends on colour alone:

| Status | Glyph | Ink on tint |
| --- | --- | --- |
| Queued | `CircleDashed` | `--muted` on `--well` |
| Running | `CircleNotch` (spins; still under reduced motion) | `--text` on `--well`, the glyph `--amber-ink` (live progress, §4.3) |
| PR ready / PR open | `GitPullRequest` | `--text` on `--active` |
| Merged / No violations | `CheckCircle` | `--positive` on `--positive-bg` |
| No fix passed / Run failed | `XCircle` | `--critical` on `--critical-bg` |
| PR closed | `GitPullRequest` | `--faint` on `--well` |

- **Honest values:** a run that found nothing prints `0` in Found and `—` in Fixed and Progress. A run that failed before scanning has `—` everywhere except its reason.
- **Rows:** 1px `--rule` between rows (a real table may have lines); hover `--hover` across the row with 6px end radii; the whole row opens the run, and the run number is the real link for keyboard and screen readers.
- **Below the table:** the count in 13px `--faint` ("All 7 runs", "3 of 7 runs"). Load more past 50 rows, with the range ("1–50 of 284"). **NEVER** pagination under a short list.
- **Phone:** the header row hides (still read by screen readers); each run becomes a stacked item: run and when on line 1, branch and duration on line 2, status and PR next, then "Found 12 · Fixed 3 / 12". The progress bar drops because the two figures say the same thing.
- **Tablet:** the table scrolls sideways inside its own frame if it must; the page never does.

### 11.3a Violations

Answers **"what is still open in this repository, and which rule do we keep breaking?"** URL `/violations`; the sidebar's Violations item.

- **"Open" means what the latest run found**, not a separate store. The page is computed from the newest run's violations, so it can never disagree with the run screen.
- **Title row:** `h1` "Violations"; the finding names the totals and the worst offender: "12 open across 9 rules, **2 critical**. “Secrets load through pydantic-settings” is broken most: 3 open. 19 fixes merged in recent runs." Secondary **Open run #48** on the right (the place where the fixing happens).
- **Main column, "By rule":** one row per rule that has open violations, as a native `<details>` disclosure (keyboard and screen-reader support for free). Collapsed by default, so the rule names scan as a list.
  - Summary row, 56px: `CaretRight` (rotates 90° when open, fills on hover and when open), rule name 14/500 with its source file in mono 12 `--faint` below, "3 open" right-aligned, then the **worst** severity pill at a fixed 84px so every count shares one right edge.
  - Order: worst severity first, then most open.
  - Expanded: each violation as a link row: title 13px, then `path lines · since #44` in mono 12, and its standing on the right. Clicking opens the run with that violation selected and focused.
- **Right column (384px):**
  - **Files with the most open:** the top 6 files, path (minus `backend/`) in mono with the count right-aligned and a 2px proportional bar under each: the top file in `--text`, the rest `--control-mid`.
  - **Where they stand:** one 4px stacked bar (journey marks: failed `--critical`, ready `--muted`, being fixed `--amber-fill`, queued `--track`) and a four-row list with status dots: Needs a person, Fix ready, Being fixed, Queued, in that order (what needs a person first). The four counts sum to the open total (asserted in code).
- **Balance:** two cards in the rail are chosen so both columns end level with real content, not a stretched card with a blank band.
- **Repository-level wording of a run status:** Verified → "Fix ready", In sandbox / Patching → "Being fixed", Failed tests → "Needs a person", Queued → "Queued".
- **Phone:** the rail moves under the list; violation rows wrap their path at slashes instead of truncating (the whole path matters more than one line).
- **Zero state:** "No open violations. The last run checked 847 files against 9 rules." in the frame, with the run link. Never an illustration.

### 11.3b Pull requests

Answers **"what did Guardian ship, and what is waiting on us?"** URL `/pulls`; the sidebar's Pull requests item. Its nav badge counts the pull requests that need a person (ready to open + waiting for review), computed from the same data as the page.

- **Title row:** `h1` "Pull requests"; finding: "**1 ready to open**, 2 waiting for review, 2 merged." No action in the title row: each section carries its own.
- **Three sections on the sheet, in this order** (what needs a person first). Each has an `h2` (16/600) with its count in `--faint`; rows sit on the sheet, split by 1px `--rule`, no card around them.

| Section | Row line 1 | Row lines 2–3 | Actions |
| --- | --- | --- | --- |
| **Ready to open** (the newest run's draft) | "Draft" in `--faint`, the PR title 14/500, the branch in mono 12 | Checks (below), then "From run #48 · 8 more still running or queued" 12px `--faint` | Secondary **Review in run #48**, primary **Open pull request** (the page's one primary) |
| **Waiting for review** | `#138` tabular `--faint`, title, branch | Checks, then "Opened Mon 16:10 from run #45" | Secondary **Review on GitHub** with `ArrowUpRight` |
| **Merged** (compact, 12px vertical padding) | `GitMerge` icon, `#141`, title | "9 fixes · merged yesterday 19:02 by Sana Rauf · 1 left for the next run" | Ghost small **View on GitHub** ↗ |

- **Checks line** (13px): `Check` in `--positive` + "214 tests passed", `Check` + "6 of 7 fixes included", and only when something was dropped: `X` in `--critical` + "1 left out: failed its tests" in `--text`. The three facts come from the run; the numbers must reconcile (included + left out + still running = found).
- **External links** open in a new tab (`target="_blank" rel="noopener"`) and always show `ArrowUpRight` after the label, so leaving Guardian is never a surprise.
- **Dates mid-sentence:** "Today" and "Yesterday" go lower-case ("merged yesterday 19:02"); weekday names and dates keep their capitals ("merged Tue 12:40").
- **Phone:** the title wraps under the number and branch; the actions fill the row.
- **Zero state:** "No pull requests yet. Guardian opens one when a run's fixes pass the sandbox." with a link to the latest run.

### 11.3c Rules

Answers **"what does Guardian think our rules are, and where did it get them?"**: the proof that Guardian learns *your* rules. URL `/rules`; the sidebar's Rules item.

- **Title row:** `h1` "Rules"; finding: "9 rules learned from 2 files in run #48, 1 added here. **9 of 10 on.**" and the section's save stamp under it.
- **Add a rule in plain words** (above the table, 756px wide): label above, a 40px input with a placeholder that shows the format ("For example: No print statements in services/"), a secondary **Add rule** (`Plus`) beside it (stacked on phones), and a help line: "Guardian checks it from the next run. Rules added here live in Guardian; add them to .kiro/steering/ to keep them with the code." Validated like every field (§10.2): empty → "Describe the rule, for example …"; under 8 characters → "Say a little more so Guardian can check it: what, and where." Whitespace is cleaned before saving. A new rule goes to the top of the table.
- **The table** (a real `<table>` on the sheet; header 12px `--faint`, 1px row rules):

| Column | Content |
| --- | --- |
| (switch) | A §10.3 switch labelled with the rule's name. On by default. |
| Rule | Name 14/500; below it, **the exact line it was learned from** as a `<q>` (13px `--muted`, max 64ch, curly quotes). Added rules show "Checked from the next run" instead. |
| Learned from | `file L13` in mono 12; added rules say "Added in Guardian" with "by Sana Rauf" below. |
| Checked by | Layer check, Semgrep, Bandit, Semgrep and Bandit, or "Guardian reads it" for plain-words rules. |
| Open | Count of open violations from the latest run, tabular, right-aligned; `—` for a rule that hasn't run yet. |

- **Built now (2026-12-03):** the switch, Rule with its quote, and Learned from, one table per repository under an `h2` with the repository name. "Checked by" and "Open" wait until violations record which rule they break; "Add a rule" waits until the worker checks plain-words rules. Show no column whose data does not exist yet.
- **Switching a rule off** saves at once (stamp "Saved 17:15"), dims the name and quote to `--faint`, adds "Off from the next run" under it, and keeps focus on the switch. It never hides the row: an off rule must stay visible so it can be turned back on.
- **Honesty about where rules live:** learned rules come from the repository; switching one off is a Guardian setting, not an edit to the file. Rules added here are labelled as living in Guardian, and the help line says how to make them permanent.
- **Phone:** each rule becomes a stacked item: switch on the left, name and open count on line 1, the quote, then file and checker.

### 11.4 Settings

Answers **"who and what can Guardian touch?"** for one repository. URL `/settings`; the sidebar's Settings item (which becomes the current nav item). Three sections, nothing more for the hackathon build.

- **Title row:** `h1` "Settings" and one line about the object, not the interface: "How Guardian works on **kestrel-io/backend-api**, connected on 2026-11-06."
- **Section row:** a 340px label column (16/600 title, 14px `--muted` description, then the save stamp) beside a panel (`--well`, radius `--r-well`, 20px padding, no border, no shadow). Sections are split by one full-width 1px `--rule` with 32px above and below. Inside a panel, groups are split by the same rule with 20px each side. Below 900px the label stacks above its panel.

| Section | Contents | Saves |
| --- | --- | --- |
| **GitHub access** | Masked token `ghp_…Qx1` (mono), "Scopes: repo and pull request · last used today 09:14" (or "not used yet"), a secondary **Replace** | Replace opens an inline form in the panel: New token field with help line, Cancel (ghost) and **Save token** (secondary). Validated with the same rule as New run. On save the form closes, the mask updates and focus returns to Replace. |
| **Run behaviour** | Switch "Open the pull request automatically" (default **off**). Sandbox retries as a 1 / 2 / 3 segmented control (default **2**). Severities to fix as checkboxes: Critical (locked on), High, Medium on, Low off. | Each control saves on change. |
| **Disconnect** | One line of what will go ("48 runs since 2026-11-06") and a **Disconnect repository** danger button, last on the page, in its own section. | Through a confirm dialog only. |

- **One save model per section, and it is visible.** Controls that save themselves stamp their section's label column: a `Check` icon and "Saved 15:44" in `--positive`, 12px, `aria-live="polite"`. **NEVER** a page-level Save button mixed with self-saving controls; the token form's own Save is an action on that one value.
- **Settings feed the product.** The values live in one settings object; the New run plan reads it ("Three retries, then it stops", "waits for you to open it"), and so does the run's PR behaviour. **NEVER** restate a setting as a literal anywhere else.
- **Disconnect confirm** (`role="alertdialog"`, through the overlay controller): title "Disconnect kestrel-io/backend-api?", body with the consequence and the real count ("Guardian deletes the stored token and all 48 runs with their logs. Pull requests already opened stay on GitHub. This can't be undone."), **Cancel** focused first, then **Disconnect repository** (danger, repeats the verb). After it, the person lands on New run.

### 11.5 New run

The first screen a new person (and every judge) sees. One focused page. Access comes from the Guardian GitHub App: the person installs it on the repositories they choose, and nothing is typed or pasted.

```
┌ sheet ─────────────────────────────────────────────────────────────────────┐
│ New run                                                                    │
│ Guardian scans one branch, fixes what it can and opens a pull request.     │
│ It never pushes to your branch or merges anything.                         │
│                                                                            │
│ Repository                          │ ┌ What Guardian will do ───────────┐ │
│ [ owner/repo ▾ (installed repos)  ] │ │ ⑂ Ingestion   clones, parses,    │ │
│ Public or private. …                │ │               learns your rules  │ │
│ Branch                              │ │ ⛉ Detection   Semgrep, Bandit,   │ │
│ [ main                            ] │ │               the learned rules  │ │
│ Guardian reads this branch …        │ │ ⎘ Patches     smallest diff      │ │
│                                     │ │ ▢ Sandbox     Docker, no network,│ │
│                                     │ │               2 retries          │ │
│                                     │ │ ⑂ Pull request one PR, never     │ │
│                [Cancel] [Start run] │ │               merged for you     │ │
│ 560px                         12px  │ └ fills the rest ──────────────────┘ │
└────────────────────────────────────────────────────────────────────────────┘
```

- **Reached from** the sidebar's New run button, the palette's "Start a new run" action, and the Runs list's primary action. URL `/runs/new`.
- `h1` "New run" and a finding-style sentence that states the promise: what Guardian does and what it never does.
- **Form** (560px column, in a v4 card): Repository (a select of the repositories the App is installed on), Branch (the repository's default branch), each with its help line (§10.2). Not connected yet, or the saved installation is gone: the form becomes one **Connect GitHub** primary with the reason above it ("GitHub no longer lets Guardian use the saved connection…"). Primary **Start run** (`PlayCircle`), secondary **Cancel** back to the run list.
- **The plan** (a well filling the rest of the row): the five pipeline stages in order, each an icon, the stage name (14/500) and one sentence (13px `--muted`) of what it does to *this* repository. It answers "what am I agreeing to?" and fills the space a centred form would leave empty. Below 1180px it moves under the form.
- **Submitting:** the button keeps its width, shows a spinning icon and "Starting run…", `aria-busy="true"`, disabled. On success, go to the new run's page. On failure, the error appears **in the form** above the actions ("GitHub refused access to kestrel-io/backend-api.") and the button returns to "Start run".
- **Never** ask for anything Guardian can work out (language, test command, rule files). **Never** ask for a token: access is managed on GitHub, linked from the sidebar's account row ("Manage GitHub access").

#### First run (no repository connected)

The live link opens straight on New run. **NEVER** a welcome or landing page inside the app, and **NEVER** an empty Runs page as the first screen.

- **Shell says the truth:** the switcher reads "No repository yet", the breadcrumb is just "New run", nav counts are hidden.
- **The form loses Cancel** (there is nothing to go back to). Primary is still **Start run**.
- **Under the actions, one quiet line:** "No token handy? **Look at a sample run** on a demo repository first." (`--muted` text, the link as an ink text link with a `--control-mid` underline). This is how judges and curious visitors see the whole product without a token.

#### Sample run

- A finished-looking run on a demo repository (the run #48 data), at its normal layout, so the sample shows the real product, not a tour.
- **Above the title, one notice:** a `--well` strip with a neutral `Info` icon: "This is a sample run on a demo repository. Nothing here touches your code." and an ink text link **Start your own run** (back to the first-run form) on the right. **NEVER** amber or a tinted ground for a notice.
- Actions that would act on GitHub (Open pull request, Stop run, Retry) stay visible so the layout is real, but in the app they are disabled with the reason as their tooltip: "Sample run: start your own run to open pull requests."

### 11.6 States every block MUST have

| State | Rule |
| --- | --- |
| **Loading** | The final layout with each value replaced by a flat `--track` bar at its real size; labels and headers shown at once. No shimmer, no spinner over the whole screen, no layout shift when data lands. |
| **Empty** | Keep the frame and header; one sentence that says what will appear and when ("No diff to review yet. The fixer is writing this patch now."). No illustration. |
| **Zero** | Printed as a zero: `0 violations`. A clean repo is good news: "No violations. 847 files checked against 9 rules." |
| **Missing** | A `—` in `--faint` at label size. |
| **Error** | Inside the block that failed, never a full-screen banner. What failed, when data was last good, and a Retry: "Couldn't load the agent log. Last update 09:19. Retry". |
| **Stale** | A freshness stamp ("Updated 09:19") and a refresh icon button. |
| **Partial / running** | Show what is known now; live parts use the amber progress and the rotating loader. |
| **First run** | The whole app is empty: open New run with the sample-run line (§11.5), never a screen of empty frames. |
| **Notice** | A `--well` strip, neutral `Info` icon, one sentence, an optional text link. For context that is true for the whole screen (a sample, a read-only snapshot). Never amber, never a coloured ground. |

---

## 12. Motion

| Token | Value | Use |
| --- | --- | --- |
| `--ease-out` | `cubic-bezier(.23, 1, .32, 1)` | Everything that responds to a person |
| `--ease-in-out` | `cubic-bezier(.77, 0, .175, 1)` | Things moving across the screen (drawer) |
| `--t-fast` | 120ms | Hover, press, colour changes |
| `--t-base` | 180ms | Menus, popovers, tooltips, tabs |
| `--t-slow` | 240ms | Dialogs, drawers, toasts |

- **What moves:** hover and press feedback, menus and dialogs opening (opacity + scale from .96, never from 0), a new log entry (opacity, 180ms), the active-stage loader (rotation, 1.1s linear), the streaming dot (opacity pulse, 2s).
- **NEVER:** entrance animations on load, staggered card reveals, slide-ins, parallax, bouncing, animated gradients, typing effects, blinking cursors.
- Animate `transform` and `opacity` only (colour transitions on hover are the exception).
- **NEVER** animate a keyboard-initiated action (tab switch by arrow keys changes instantly).
- **Reduced motion (`prefers-reduced-motion: reduce`):** drop all movement and rotation; keep colour and opacity changes so state is still communicated.
- Theme switching changes instantly (`disableTransitionOnChange`); **NEVER** a cross-fade between themes.

---

## 13. Content and voice

### 13.1 Voice

Guardian writes like a senior reviewer leaving a comment: specific, brief, no hedging, no cheerleading.

- Lead with the fact and the number: "3 fixes passed the sandbox", not "Great news! Your fixes are looking good".
- Name the thing: the file, the rule, the test. "2 tests patch the old import path", not "Some tests failed".
- Say what happens next and who acts: "needs a person", "Retry with tests in context".
- **Words of the trade:** run, violation, rule, patch, fix, sandbox, verified, pull request, branch, commit. **NEVER** generic nouns: "items", "records", "entities", "tasks".
- **Banned words:** seamless, robust, leverage, streamline, comprehensive, enhance, utilize, delve, magic, supercharge, unlock, "AI-powered" (on UI), emoji.

### 13.2 Formatting data

| Data | Format | Example |
| --- | --- | --- |
| Counts | Thousands separator, no decimals | `847 files`, `1,284 runs` |
| Durations under 1 min | seconds | `38 s` |
| Durations under 1 h | minutes and seconds | `5 m 46 s` |
| Clock times | 24-hour, local, seconds only in logs | `09:14`, log `09:14:02` |
| Recency in lists | words | `Today 09:14`, `Yesterday`, `6 days ago` |
| Dates in tables | ISO | `2026-11-20` |
| Line ranges | `L` + en dash, no spaces | `L42–58`, single `L12` |
| Commit SHA | 7 characters, mono, copy button | `4f2c9a1` |
| Run and PR IDs | `#` + number | `Run #48`, `PR #142` |
| Diff size | mono, signed | `+18 −31` |
| Ratios | "n of total" | `5 of 12` |
| Change from zero | words, grey | `+4 (new)` |
| Secrets | prefix + mask + last 3 | `ghp_…Qx1` |

- Plurals are correct: "1 violation", "2 violations". Build strings with a plural helper, never `violation(s)`.
- **Every total is computed from its rows.** A figure shown twice comes from one variable.

---

## 14. Accessibility

- **Contrast:** every text token ≥ 4.5:1 on every surface it can sit on (measured in §4.2). UI marks that carry meaning (progress fills, journey segments, focus ring) ≥ 3:1 against their track or surface.
- **Focus:** visible on every interactive element: 2px `--amber-ink` outline, 2px offset, matching the element's radius. **NEVER** `outline: none` without a replacement.
- **Never colour alone:** severity has a word and a glyph; status has a word and a dot; diffs have `+`/`−` signs; failed stages have an `x` and a note.
- **Keyboard:** every action reachable; list rows are focusable options (↑ ↓ Enter); tabs use arrow keys; `Ctrl K` opens search; Escape closes any overlay and returns focus.
- **Semantics:** one `h1` per screen, `h2` per well; nav uses `aria-current="page"`; the log is `aria-live="polite"`; icon-only buttons have `aria-label`; decorative icons `aria-hidden`.
- **Touch:** 44px minimum targets on `pointer: coarse`.
- **Motion:** honour `prefers-reduced-motion` (§12).
- **Zoom:** layouts hold at 200% browser zoom without horizontal page scroll.

---

## 15. Implementation (Next.js App Router + Tailwind v4)

Use `pnpm` for every command.

```bash
pnpm add geist next-themes @phosphor-icons/react
```

### 15.1 Tokens live in one file

> **v4:** colours are defined once, as oklch, in `web/src/app/theme.css` (the tweakcn "vercel" theme with amber as `--primary`, `:root` and `.dark`). `guardian.css` maps Guardian's roles onto them (`--sheet: var(--card)`, `--rule: var(--border)`, `--ink-muted: var(--muted-foreground)`…); Guardian's text grey is `--ink-muted` because shadcn's `--muted` is a background. The hex block below is the v3 history.

`web/src/app/globals.css` declared the light roles on `:root` and the dark roles on `[data-theme="dark"]`, copied verbatim from §4.2 and the reference screen. Because `next-themes` always writes the attribute (resolving "system" itself), the `@media (prefers-color-scheme)` duplicate in the static preview is not needed in the app.

```css
@import "tailwindcss";

:root {
  color-scheme: light;
  --frame: #F4F4F3; --sheet: #FFFFFF; --well: #F7F7F6;
  --hover: #EFEFEE; --active: #E8E8E6; --rule: #E5E5E3; --track: #E1E1DF;
  --text: #141413; --muted: #5C5B57; --faint: #646360;
  --amber-fill: #F2A20C; --amber-fill-hover: #F5B23D; --amber-ink: #9A5700; --on-amber: #141413;
  /* …status, diff and shadow tokens from §4.2 */
}
[data-theme="dark"] {
  color-scheme: dark;
  --frame: #0A0A0A; --sheet: #111111; --well: #181818;
  /* …every role redefined, nothing else */
}

/* Map roles to Tailwind utilities once: bg-well, text-muted, rounded-well … */
@theme inline {
  --color-frame: var(--frame);   --color-sheet: var(--sheet);   --color-well: var(--well);
  --color-hover: var(--hover);   --color-active: var(--active); --color-rule: var(--rule);
  --color-text: var(--text);     --color-muted: var(--muted);   --color-faint: var(--faint);
  --color-amber-fill: var(--amber-fill); --color-amber-ink: var(--amber-ink);
  --color-critical: var(--critical); --color-high: var(--high); --color-positive: var(--positive);
  --font-sans: var(--font-geist-sans); --font-mono: var(--font-geist-mono);
  --radius-chip: 4px; --radius-control: 6px; --radius-well: 8px; --radius-sheet: 12px;
}
```

### 15.2 Rules for code

- **MUST** use role utilities (`bg-well`, `text-muted`). **NEVER** Tailwind palette colours (`bg-zinc-900`, `text-amber-500`) and **NEVER** `dark:` variants for colour; the tokens already switch.
- **NEVER** inline hex in components. A new colour is a new token here first, in both themes.
- **A flex child that grows (`flex: 1`) must be reset to `flex: none` when its row stacks into a column on phones**, or it grows in height instead of width (the input collapses).
- **Element ids never equal a route or hash** (`id="view-pulls"`, not `id="pulls"`): the browser jumps to a matching element on load and hides the title under the sticky top bar.
- `globals.css` MUST include `[hidden] { display: none !important; }`. Any component that sets `display` (every `.btn` is `inline-flex`) otherwise stays visible when hidden. Test visibility with `getComputedStyle`, not the `hidden` property.
- Primitives (`Button`, `Input`, `Tabs`, `SeverityMark`, `StatusMark`, `Journey`, `Well`) live in `components/ui/`, hold no data fetching and no business logic.
- Feature modules (`features/run/`, `features/violations/`) own data and state and import primitives only.
- Icons come from `@phosphor-icons/react` through one map in `components/ui/icons.ts` so the concept → icon table in §9 is enforced in one place.
- `ThemeProvider` from `next-themes` wraps the app in `app/layout.tsx` with `attribute={["data-theme", "class"]} defaultTheme="system" enableSystem disableTransitionOnChange`; add `suppressHydrationWarning` on `<html>`.
- **If overlays come from Radix / shadcn** (`Dialog`, `Sheet`, `AlertDialog`), their scroll lock (`react-remove-scroll`) adds its own right margin to `<body>` to make up for the scrollbar it hides. With `scrollbar-gutter: stable` already reserving that space, the margin doubles it and the page jumps left. Cancel it once in `globals.css`:

  ```css
  body[data-scroll-locked] { margin-right: 0 !important; --removed-body-scroll-bar-size: 0px !important; }
  ```

  Then open a dialog on a page that scrolls and one that doesn't; the content must not move in either.

---

## 16. Review checklist (before merging any UI)

- [ ] Looks right in **light and dark**, at 1440, 768 and 390px.
- [ ] One `h1`, a finding sentence, one primary action.
- [ ] No hex values, Tailwind palette colours or `dark:` colour overrides in components.
- [ ] Amber appears only in the six places of §4.3.
- [ ] Cards use the theme border + `--shadow-xs` and nothing more (§8 v4); no other borders around containers, no larger shadows on resting surfaces.
- [ ] No emoji, no icons on an extra background, interactive icons fill on hover, no uppercase tracked labels, nothing under 11px.
- [ ] Cards are 12px apart; every column in a row ends on the same line; the sidebar does not scroll with the page.
- [ ] Opening and closing every dialog, drawer and palette moves the page 0px; scrollbars are thin, brand-toned, without arrows, in both themes.
- [ ] Every badge and pill reaches 7:1 on its tint.
- [ ] Numbers are tabular, right-aligned in columns, with units in `--faint`.
- [ ] Every figure is computed from the data; nothing is typed twice.
- [ ] Loading, empty, zero, error states exist for every new block (loading layouts live in `features/*/skeletons.tsx`, headings shared through `labels.ts`; the error screen is `app/error.tsx`).
- [ ] Every button that waits on the server shows the busy state and ignores repeat clicks (§10.1).
- [ ] Keyboard: tab through the screen; focus is visible everywhere; Escape closes overlays.
- [ ] `prefers-reduced-motion` drops all movement.
- [ ] Copy uses words of the trade, sentence case, no banned words.
- [ ] `pnpm run typecheck` passes.

---

## 17. Never (consolidated)

- Emoji anywhere in the UI.
- A second accent colour; violet or indigo anywhere; a colour per agent.
- Amber on chrome, nav, selected rows, headings, stats or severity.
- Gradients, glows, glass, backdrop blur, neon on dark.
- Borders to separate containers other than the v4 card border; shadows on things at rest beyond `--shadow-xs`; a fourth nesting level.
- Uppercase letter-spaced labels; text under 11px; a fourth grey; a third typeface; monospace outside code.
- Icons in tinted squares or circles; sparklines on numbers; one card per stat.
- Saturated status fills with white text; colour as the only signal.
- Entrance animations, typing effects, blinking cursors, theme cross-fades.
- "Welcome back", "Dashboard" as a title, placeholder people or companies, vanity numbers.
- Pagination under a short list; a page that scrolls sideways.

---

## 18. References

Measured or verified for this document:

- `design-taste-frontend` app-screen study: 23 real product screens, the framed-sheet style (frame + white sheet inset 8px).
- Vercel Geist: colours and materials (`vercel.com/geist/colors`), typography classes (`vercel.com/geist/typography`): Geist Sans/Mono, 14px body, tabular label-13.
- shadcn/ui theming (`ui.shadcn.com/docs/theming`): role-based tokens (background, foreground, muted, accent, border, ring).
- Radix Colors (`radix-ui.com/colors`): 12-step scale roles; amber step 11 (`#AB6400`) as the precedent for amber-as-text on white.
- GitHub Primer primitives v10: diff tints (text stays default, colour in the background), danger/severe/attention pairs.
- Linear, "How we redesigned the Linear UI": themes generated from a few inputs, less coloured chrome.
- Semgrep, Snyk and GitHub code scanning docs: four severity levels, Critical → Low.
- Emil Kowalski, design-engineering notes: `cubic-bezier(.23,1,.32,1)` ease-out, sub-300ms UI motion, no `ease-in`, reduced motion means fewer and gentler.

Not adopted: Awwwards marketing-site patterns (scroll scenes, display type, entrance motion). They suit landing pages, not a tool people work in for hours. A future guardian.dev landing page gets its own brief that reuses these tokens and faces.
