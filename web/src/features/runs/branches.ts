/** The default branch first, then the rest by name; the current choice stays listed even if GitHub left it out. */
export function branchOptions(
  branches: readonly string[],
  defaultBranch: string,
  chosen: string,
): string[] {
  const rest = branches
    .filter((b) => b !== defaultBranch && b !== chosen)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  const head = chosen && chosen !== defaultBranch ? [defaultBranch, chosen] : [defaultBranch]
  return [...head, ...rest]
}
