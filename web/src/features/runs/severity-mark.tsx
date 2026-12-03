import type { Violation } from '@/db/schema'

type Severity = Violation['severity']

// Three bars, lit by level: severity never depends on colour alone (ui-design §4.4).
const SEVERITY = {
  critical: ['Critical', 3],
  high: ['High', 2],
  medium: ['Medium', 1],
  low: ['Low', 0],
} as const

export function SeverityMark({ severity }: { severity: Severity }) {
  const [label, bars] = SEVERITY[severity]
  return (
    <span className="sev" data-sev={severity}>
      <svg viewBox="0 0 12 12" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <rect
            key={i}
            className={i < bars ? 'on' : ''}
            x={i * 4.5}
            y={8 - i * 3.5}
            width="3"
            height={4 + i * 3.5}
            rx="1"
          />
        ))}
      </svg>
      {label}
    </span>
  )
}
