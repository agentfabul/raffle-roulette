import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ShieldCheck, Check, X } from 'lucide-react'
import { gpcEnabled, setConsent, useConsent } from '../utils/consent.js'

/**
 * First-visit privacy notice. Raffle data never leaves the browser; the only
 * optional thing is anonymous, cookie-free visit statistics, which stay off
 * until the visitor accepts. Both choices are equally easy to pick.
 */
export default function ConsentBanner() {
  const { decided } = useConsent()
  const gpc = gpcEnabled()

  return (
    <AnimatePresence>
      {!decided && (
        <motion.section
          role="region"
          aria-label="Privacy choices"
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          transition={{ type: 'spring', damping: 26, stiffness: 300 }}
          className="fixed z-[850] no-print inset-x-3 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] lg:bottom-5 lg:left-auto lg:right-5 lg:max-w-md"
        >
          <div className="rr-card !bg-[color-mix(in_oklab,var(--rr-bg)_94%,transparent)] backdrop-blur-xl p-4 sm:p-5 shadow-2xl border-primary/30">
            <h2 className="font-semibold flex items-center gap-2 text-sm sm:text-base">
              <ShieldCheck size={18} className="text-primary shrink-0" /> Your privacy
            </h2>
            <p className="text-xs sm:text-sm text-muted mt-2 leading-relaxed">
              Your raffle data stays <b className="text-fg">only in this browser</b>, which the app needs in order to work. With your permission we also count{' '}
              <b className="text-fg">anonymous visits</b> (pages, country, device) to improve the site. No cookies, and never any raffle data.
            </p>
            {gpc && <p className="text-xs text-primary mt-2">Your browser’s Global Privacy Control signal is on, so statistics stay off unless you accept.</p>}
            <p className="text-xs text-muted mt-2">
              By using Raffle Roulette you agree to the{' '}
              <Link to="/terms" className="underline text-fg hover:text-primary">
                Terms of Use
              </Link>
              . See the{' '}
              <Link to="/privacy" className="underline text-fg hover:text-primary">
                Privacy Policy
              </Link>
              .
            </p>
            <div className="grid grid-cols-2 gap-2 mt-4">
              <button className="rr-btn rr-btn-sm !py-2.5" onClick={() => setConsent(false)}>
                <X size={14} /> Necessary only
              </button>
              <button className="rr-btn rr-btn-sm !py-2.5 !bg-primary/20 !border-primary/50" onClick={() => setConsent(true)}>
                <Check size={14} /> Accept statistics
              </button>
            </div>
            <p className="text-[11px] text-muted mt-2.5">You can change this any time in Settings → Privacy & cookies.</p>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
