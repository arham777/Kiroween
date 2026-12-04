import { BRAND_MARK as M } from '@/lib/brand-mark'

/** The brackets follow the text colour, so the mark flips with the theme; the iris is the brand amber. */
export function GuardianMark({ label }: { label?: string }) {
  return (
    <svg
      viewBox={M.viewBox}
      className="guardian-mark"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path
        d={M.brackets}
        fill="none"
        stroke="currentColor"
        strokeWidth={M.bracketWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={M.center} cy={M.center} r={M.irisRadius} fill="var(--amber-fill)" />
      <circle cx={M.center} cy={M.center} r={M.pupilRadius} fill="var(--on-amber)" />
    </svg>
  )
}

/** Mark + wordmark: "Guard" in Geist 700 is the armour, "ian" in Geist Mono is the code. */
export function GuardianLogo() {
  return (
    <span className="guardian-logo">
      <GuardianMark />
      <span className="guardian-wordmark">
        Guard<span>ian</span>
      </span>
    </span>
  )
}
