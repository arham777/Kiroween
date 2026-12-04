import { ImageResponse } from 'next/og'
import { BRAND_MARK as M } from '@/lib/brand-mark'

export const size = { width: 64, height: 64 }
export const contentType = 'image/png'

// The favicon renders outside the page's CSS, so it carries the theme's values (theme.css --primary, --on-amber).
// The ink tile keeps the white brackets readable on light and dark browser tabs alike, Safari included.
const TILE = '#141413'
const BRACKETS = '#ffffff'
const AMBER = '#F2A20C'

export default function Icon() {
  const inset = 6
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: TILE,
        borderRadius: 14,
      }}
    >
      <svg
        width={size.width - 2 * inset}
        height={size.height - 2 * inset}
        viewBox={M.viewBox}
        aria-hidden="true"
      >
        <path
          d={M.brackets}
          fill="none"
          stroke={BRACKETS}
          strokeWidth={M.bracketWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx={M.center} cy={M.center} r={M.irisRadius} fill={AMBER} />
        <circle cx={M.center} cy={M.center} r={M.pupilRadius} fill={TILE} />
      </svg>
    </div>,
    size,
  )
}
