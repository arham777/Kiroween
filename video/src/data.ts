/**
 * Everything the video shows about the product, in one place. Taken from the
 * real guardian-demo repository and the live run recorded for this video, so no
 * screen shows a file, rule or number the product didn't produce.
 */
export type Severity = 'Critical' | 'High' | 'Medium' | 'Low';

export const RUN = {
  repo: 'arham777/guardian-demo',
  repoName: 'guardian-demo',
  branch: 'main',
  id: 5,
  pr: 10,
  files: 7,
  rulesLearned: 4,
  url: 'kiroween-phi.vercel.app',
} as const;

/** guardian-demo's four README rules, in plain words for a non-technical viewer. */
export const RULES = [
  'Build database queries safely',
  'Never run input as a system command',
  'Keep passwords out of the code',
  'Every part of the code has tests',
] as const;

export interface Finding {
  title: string;
  path: string;
  line: string;
  severity: Severity;
  tests: number;
}

export const FINDINGS: readonly Finding[] = [
  {
    title: 'A stranger could run commands on the server',
    path: 'app/backup.py',
    line: 'L5',
    severity: 'Critical',
    tests: 4,
  },
  {
    title: 'A stranger could trick the database',
    path: 'app/accounts.py',
    line: 'L15–16',
    severity: 'High',
    tests: 5,
  },
  {
    title: 'A password is written in the code',
    path: 'app/settings.py',
    line: 'L1',
    severity: 'High',
    tests: 6,
  },
];

/** The critical fix, as the fixer wrote it (guardian-demo PR, app/backup.py). */
export const BACKUP_DIFF = {
  path: 'app/backup.py',
  before: 'return subprocess.run(f"tar -czf backup.tgz {folder}", shell=True, check=False)',
  after: 'return subprocess.run(["tar", "-czf", "backup.tgz", folder], check=False)',
  context: ['def archive(folder: str) -> subprocess.CompletedProcess:'],
  why: 'The folder name went to the system as part of a command, so a stranger could slip in their own. Now it is passed as plain data.',
} as const;

/** Lines from the planted bugs, for the hook. */
export const HOOK_CODE = [
  'def find_by_owner(conn, owner):',
  `    query = f"SELECT id, owner FROM accounts WHERE owner = '{owner}'"`,
  '    return conn.execute(query).fetchall()',
  '',
  'DB_PASSWORD = "ledger-admin-2026"',
  '',
  'def archive(folder: str):',
  '    return subprocess.run(f"tar -czf backup.tgz {folder}", shell=True)',
  '',
  'def database_password() -> str:',
  '    return DB_PASSWORD',
] as const;

/** The five pipeline stages, in plain words (the app calls them Ingestion, Detection, Patches, Sandbox, Pull request). */
export const STAGES = ['Learn', 'Check', 'Fix', 'Prove', 'Review'] as const;

/** The .kiro folder as committed in the Guardian repo. */
export const KIRO = {
  tasksDone: 49,
  specs: ['requirements.md', 'design.md', 'tasks.md', 'design-preview.html'],
  steering: ['architecture.md', 'coding-standards.md', 'ui-design.md'],
  hooks: [
    { file: 'web-typecheck-on-save.json', does: 'On save → pnpm --dir web run typecheck' },
    { file: 'worker-tests-on-save.json', does: 'On save → uv run pytest -q' },
  ],
} as const;
