import type { ReactNode } from 'react'

/** A whole-page state (not found, failed to load): the screen's title row and its way out. */
export function PageState({
  title,
  finding,
  children,
}: {
  title: string
  finding: ReactNode
  children: ReactNode
}) {
  return (
    <main className="sheet">
      <div className="title-row">
        <div>
          <h1>{title}</h1>
          <p className="finding">{finding}</p>
        </div>
        <div className="title-actions">{children}</div>
      </div>
    </main>
  )
}
