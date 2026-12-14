import { AnimatePresence, motion } from 'framer-motion'
import { HardDrive, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useStore } from '../store/StoreContext.jsx'

/** Honest notice: data lives only in this browser. */
export default function StorageNotice() {
  const { state, actions } = useStore()
  const show = !state.settings.storageNoticeDismissed
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, height: 0, marginBottom: 0 }}
          className="rr-card !rounded-2xl px-4 py-3 mb-6 flex items-start gap-3 text-sm border-primary/30"
          role="note"
        >
          <HardDrive size={18} className="text-primary mt-0.5 shrink-0" />
          <p className="flex-1 text-muted">
            <strong className="text-fg">Your data is stored only in this browser.</strong> It does not sync across devices and can be lost if browser data is
            cleared. Use <Link to="/settings" className="text-primary underline underline-offset-2">Settings → Backup</Link> to export a copy before your event.
          </p>
          <button className="rr-btn rr-btn-ghost rr-btn-icon !p-1" onClick={() => actions.setSetting('storageNoticeDismissed', true)} aria-label="Dismiss storage notice">
            <X size={16} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
