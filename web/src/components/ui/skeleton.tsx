import type { ReactNode } from 'react'

/** A flat `--track` bar standing in for one value at its real size (ui-design §11.6 Loading). */
export function Bar({ width, height = 12 }: { width: number | string; height?: number }) {
  return <span className="skel" style={{ width, height }} aria-hidden="true" />
}

/** Wraps a screen's loading layout: announced once to screen readers, then read as busy. */
export function Loading({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="loading" role="status" aria-busy="true">
      <span className="visually-hidden">{label}</span>
      {children}
    </div>
  )
}
