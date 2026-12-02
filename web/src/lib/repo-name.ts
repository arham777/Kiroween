const GITHUB_PREFIX = /^(?:https?:\/\/)?(?:www\.)?github\.com\//i
const OWNER_REPO = /^[\w.-]+\/[\w.-]+$/

/** Accepts `owner/repo` or a github.com link; returns `owner/repo`, or null when it is neither. */
export function normaliseRepo(value: string): string | null {
  const name = value
    .trim()
    .replace(GITHUB_PREFIX, '')
    .replace(/^\/+|\/+$/g, '')
    .replace(/\.git$/i, '')
  return OWNER_REPO.test(name) ? name : null
}
