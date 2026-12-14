import { AnimatePresence, motion } from 'framer-motion'

export default function CountdownOverlay({ count }) {
  return (
    <AnimatePresence>
      {count !== null && count > 0 && (
        <motion.div className="fixed inset-0 z-[940] grid place-items-center bg-black/55 backdrop-blur-sm pointer-events-none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-live="assertive">
          <AnimatePresence mode="popLayout">
            <motion.div
              key={count}
              initial={{ scale: 2.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              className="font-display font-black text-[38vmin] leading-none gold-text drop-shadow-[0_0_60px_var(--rr-glow)]"
            >
              {count}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
