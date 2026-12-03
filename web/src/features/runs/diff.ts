// Turns `git diff` output into rows for the patch table (ui-design §10 diff).

export type DiffRow = {
  kind: 'ctx' | 'add' | 'del' | 'file'
  oldLine: number | null
  newLine: number | null
  code: string
}

const HUNK = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/
const FILE = /^diff --git a\/.+ b\/(.+)$/

export function parseDiff(diff: string): DiffRow[] {
  const rows: DiffRow[] = []
  let oldLine = 0
  let newLine = 0
  let inHunk = false
  for (const line of diff.split('\n')) {
    // A patch can touch the source file and its test; a file row names each one.
    const file = FILE.exec(line)
    if (file) {
      rows.push({ kind: 'file', oldLine: null, newLine: null, code: file[1] ?? '' })
      inHunk = false
      continue
    }
    const hunk = HUNK.exec(line)
    if (hunk) {
      oldLine = Number(hunk[1])
      newLine = Number(hunk[2])
      inHunk = true
      continue
    }
    if (!inHunk || line.startsWith('\\')) continue
    if (line.startsWith('+'))
      rows.push({ kind: 'add', oldLine: null, newLine: newLine++, code: line.slice(1) })
    else if (line.startsWith('-'))
      rows.push({ kind: 'del', oldLine: oldLine++, newLine: null, code: line.slice(1) })
    else if (line.startsWith(' '))
      rows.push({ kind: 'ctx', oldLine: oldLine++, newLine: newLine++, code: line.slice(1) })
  }
  return rows
}
