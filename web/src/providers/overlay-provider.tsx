'use client'
import { XIcon } from '@phosphor-icons/react/ssr'
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Icon } from '@/components/ui/icon'

// The one place overlays live (ui-design §10, the global overlay rule). A native modal <dialog> makes
// the page behind it inert, closes on Escape and hands focus back to the opener; this adds scrim clicks.

export type Overlay = { title: string; actions?: ReactNode; body: ReactNode }

type OverlayControls = { open: (overlay: Overlay) => void; close: () => void }

const OverlayContext = createContext<OverlayControls | null>(null)

export function OverlayProvider({ children }: { children: ReactNode }) {
  const [overlay, setOverlay] = useState<Overlay | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const close = useCallback(() => setOverlay(null), [])
  const controls = useMemo(() => ({ open: setOverlay, close }), [close])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (overlay && !dialog.open) dialog.showModal()
    if (!overlay && dialog.open) dialog.close()
  }, [overlay])

  return (
    <OverlayContext.Provider value={controls}>
      {children}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the keyboard path is Escape, which the native dialog handles */}
      <dialog
        ref={dialogRef}
        className="overlay-dialog"
        aria-labelledby="overlay-title"
        onClose={close}
        onClick={(event) => {
          // A click on the dialog box itself, outside the panel, is a click on the scrim.
          if (event.target === event.currentTarget) close()
        }}
      >
        {overlay && (
          <div className="overlay-panel">
            <header className="overlay-head">
              <h2 id="overlay-title">{overlay.title}</h2>
              <div className="overlay-actions">
                {overlay.actions}
                <button className="icon-btn" type="button" aria-label="Close" onClick={close}>
                  <Icon glyph={XIcon} />
                </button>
              </div>
            </header>
            <div className="overlay-body">{overlay.body}</div>
          </div>
        )}
      </dialog>
    </OverlayContext.Provider>
  )
}

export function useOverlay(): OverlayControls {
  const controls = useContext(OverlayContext)
  if (!controls) throw new Error('useOverlay must be used inside OverlayProvider')
  return controls
}
