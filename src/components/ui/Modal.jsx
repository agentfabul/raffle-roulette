import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useDragControls } from 'framer-motion'
import { X } from 'lucide-react'

/** Accessible modal: Esc to close, focus moved inside, background click closes. */
export default function Modal({ open, onClose, title, children, footer, size = 'md', labelledBy }) {
  const ref = useRef(null)
  const drag = useDragControls()
  // Keep the latest onClose without re-running the focus effect: parents often pass
  // a new function each render, and re-running would yank focus back to the first field.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement
    const onKey = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.()
      if (e.key === 'Tab' && ref.current) {
        const f = ref.current.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')
        if (!f.length) return
        const first = f[0]
        const last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    const t = setTimeout(() => ref.current?.querySelector('input,select,textarea,button:not([data-close])')?.focus(), 50)
    return () => {
      document.removeEventListener('keydown', onKey)
      clearTimeout(t)
      prev?.focus?.()
    }
  }, [open])

  const widths = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-4xl', xl: 'max-w-6xl' }
  const titleId = labelledBy || 'rr-modal-title'
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[900] flex items-end justify-center sm:items-center p-0 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className={`rr-card relative w-full ${widths[size]} max-h-[92vh] flex flex-col !rounded-b-none sm:!rounded-[1.25rem] !bg-[color-mix(in_oklab,var(--rr-bg)_88%,transparent)]`}
            initial={{ y: 40, scale: 0.97, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 30, scale: 0.97, opacity: 0 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            drag="y"
            dragListener={false}
            dragControls={drag}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.8 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 600) onCloseRef.current?.()
            }}
          >
            {/* Phone bottom-sheet grab handle: drag down to dismiss. */}
            <div
              className="sm:hidden flex justify-center pt-2.5 pb-1 cursor-grab touch-none"
              onPointerDown={(e) => drag.start(e)}
              aria-hidden="true"
            >
              <span className="h-1.5 w-12 rounded-full bg-line" />
            </div>
            <div className="flex items-center justify-between gap-4 px-5 sm:px-6 pt-2 sm:pt-5 pb-3 border-b border-line touch-none sm:touch-auto" onPointerDown={(e) => window.matchMedia('(max-width: 639px)').matches && !e.target.closest('button') && drag.start(e)}>
              <h2 id={titleId} className="font-display text-xl font-semibold">
                {title}
              </h2>
              <button data-close className="rr-btn rr-btn-ghost rr-btn-icon" onClick={onClose} aria-label="Close dialog">
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto overscroll-contain px-5 sm:px-6 py-5 grow">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-2 px-5 sm:px-6 py-4 border-t border-line pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
