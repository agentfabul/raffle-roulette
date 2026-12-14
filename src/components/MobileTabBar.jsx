import { NavLink, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { LayoutDashboard, CalendarDays, Users, Disc3, Menu } from 'lucide-react'
import { useStore } from '../store/StoreContext.jsx'

const TABS = [
  { to: '/', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/events', label: 'Events', icon: CalendarDays },
  { to: '/participants', label: 'People', icon: Users },
]

// Routes reached through "More" light up the More tab instead.
const MORE_ROUTES = ['/prizes', '/winners', '/history', '/settings', '/about']

/** Light haptic tick on phones that support it (ignored elsewhere). */
export function haptic(ms = 8) {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* unsupported */
  }
}

/** Phone / tablet bottom navigation. Hidden from lg up, where the sidebar shows. */
export default function MobileTabBar({ onMore, moreOpen }) {
  const { pathname } = useLocation()
  const { runtime } = useStore()
  const onMoreRoute = MORE_ROUTES.some((r) => pathname.startsWith(r))

  return (
    <nav aria-label="Quick navigation" className="lg:hidden fixed inset-x-0 bottom-0 z-40 no-print pointer-events-none">
      <div className="rr-tabbar pointer-events-auto mx-auto border-t border-line pb-safe">
        <ul className="grid grid-cols-5 items-end max-w-lg mx-auto px-2">
          {TABS.slice(0, 2).map((t) => (
            <Tab key={t.to} {...t} />
          ))}
          <li className="flex justify-center">
            <NavLink
              to="/raffle"
              onClick={() => haptic(12)}
              aria-label="Raffle machine"
              className={({ isActive }) =>
                `relative -mt-6 mb-1 grid place-items-center w-16 h-16 rounded-full text-on-primary shadow-[0_10px_30px_-6px_var(--rr-primary)] border-4 border-[var(--rr-bg)] transition-transform active:scale-90 ${
                  isActive ? 'bg-gradient-to-br from-primary to-secondary' : 'bg-gradient-to-br from-primary to-accent'
                }`
              }
            >
              <motion.span animate={runtime.drawing ? { rotate: 360 } : { rotate: 0 }} transition={runtime.drawing ? { repeat: Infinity, duration: 1.1, ease: 'linear' } : { duration: 0.3 }}>
                <Disc3 size={28} />
              </motion.span>
              {runtime.drawing && <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-red-500 border-2 border-[var(--rr-bg)] animate-pulse" aria-hidden="true" />}
            </NavLink>
          </li>
          <Tab {...TABS[2]} />
          <li>
            <button
              type="button"
              onClick={() => {
                haptic()
                onMore()
              }}
              aria-expanded={moreOpen}
              aria-haspopup="dialog"
              className={`relative w-full flex flex-col items-center gap-0.5 pt-2.5 pb-2 text-[11px] font-medium transition-colors ${
                onMoreRoute || moreOpen ? 'text-primary' : 'text-muted'
              }`}
            >
              {onMoreRoute && <motion.span layoutId="tab-pill" className="absolute top-0 h-1 w-8 rounded-b-full bg-primary" />}
              <Menu size={22} />
              More
            </button>
          </li>
        </ul>
      </div>
    </nav>
  )
}

function Tab({ to, label, icon: Icon, end }) {
  return (
    <li>
      <NavLink
        to={to}
        end={end}
        onClick={() => haptic()}
        className={({ isActive }) => `relative flex flex-col items-center gap-0.5 pt-2.5 pb-2 text-[11px] font-medium transition-colors active:scale-95 ${isActive ? 'text-primary' : 'text-muted'}`}
      >
        {({ isActive }) => (
          <>
            {isActive && <motion.span layoutId="tab-pill" className="absolute top-0 h-1 w-8 rounded-b-full bg-primary" />}
            <motion.span animate={{ y: isActive ? -1 : 0, scale: isActive ? 1.08 : 1 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }}>
              <Icon size={22} />
            </motion.span>
            {label}
          </>
        )}
      </NavLink>
    </li>
  )
}
