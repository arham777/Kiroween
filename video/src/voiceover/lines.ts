/**
 * The narration, one line per beat. The SSOT for both the voiceover generator
 * (which turns `text` into public/voiceover/<id>.wav) and the on-screen
 * subtitles, so what is heard and what is read can never drift.
 *
 * Written for a non-technical viewer: the problem and what Guardian does about it,
 * never the tools inside it. Checked against notes/demo-video-brief.md: no sandbox
 * claim for the live run, Claude Code disclosed once.
 */
export interface VoiceLine {
  id: string;
  text: string;
  spoken?: string;
}

export const VOICE_LINES = [
  {
    id: 'hook',
    text: "One careless line of code can let a stranger run commands on your server. And in a busy code review, it's easy to miss.",
  },
  {
    id: 'intro',
    text: "Guardian reads your code, finds what breaks your rules or puts you at risk, fixes it, proves every fix, and hands you the changes to approve.",
  },
  {
    id: 'signin',
    text: "Sign in with GitHub, then choose which projects Guardian may look at.",
  },
  {
    id: 'start',
    text: "Pick what to check, ask for an email when it's done, and press start.",
  },
  {
    id: 'learn',
    text: "First, it learns your rules. Teams write down how code should be written, and Guardian turns those notes into a simple checklist.",
  },
  {
    id: 'rules',
    text: "This team says: build database queries safely, never run input as a system command, and keep passwords out of the code.",
  },
  {
    id: 'scan',
    text: "Next, it checks every file against that checklist, and for known security holes. Each problem is listed once, worst first.",
  },
  {
    id: 'findings',
    text: "It found three real problems, and exactly where each one is.",
  },
  {
    id: 'fix',
    text: "Then it fixes them, with the smallest change possible, so nothing else breaks. Here, the risky command becomes a safe one.",
  },
  {
    id: 'prove',
    text: "A fix only counts once it's proven. Your project's own tests run, then the file is checked again. The problem has to be gone.",
  },
  {
    id: 'retry',
    text: "A fix that only hides the warning is rejected, and Guardian tries again, up to two more times.",
  },
  {
    id: 'pr',
    text: "Every proven fix lands in one request for your team to review. Nothing changes until you approve it.",
  },
  {
    id: 'report',
    text: "You also get a plain report to share, and an email when it's done.",
  },
  {
    id: 'kiro',
    text: "We built Guardian with Kiro. Specs held the plan and the task list. Steering kept the code consistent. Hooks tested every change the moment it was saved.",
    spoken: "We built Guardian with Keero. Specs held the plan and the task list. Steering kept the code consistent. Hooks tested every change the moment it was saved.",
  },
  {
    id: 'claude',
    text: "Claude Code helped implement the tasks written in those specs.",
  },
  {
    id: 'outro',
    text: "It finds the problem, fixes it, proves the fix, and hands it to you to approve. Guardian. Try it live today.",
  },
] as const satisfies readonly VoiceLine[];

export type VoiceLineId = (typeof VOICE_LINES)[number]['id'];
