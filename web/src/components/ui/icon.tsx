import type { Icon as PhosphorIcon } from '@phosphor-icons/react'

/** Phosphor regular at rest, fill on hover or when current (ui-design §9). The swap lives in CSS. */
export function Icon({
  glyph: Glyph,
  className = 'icon',
}: {
  glyph: PhosphorIcon
  className?: string
}) {
  return (
    <span className={className} aria-hidden="true">
      <Glyph weight="regular" className="r" />
      <Glyph weight="fill" className="f" />
    </span>
  )
}
