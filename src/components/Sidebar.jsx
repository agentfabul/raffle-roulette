import { useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { LayoutDashboard, CalendarDays, Users, Gift, Disc3, Trophy, History, Settings, Info, X, MapPin } from 'lucide-react'
import Logo from './Logo.jsx'
import MediaImage from './ui/MediaImage.jsx'
import { useEvents } from '../hooks/useEvents.js'
import { formatDate } from '../utils/format.js'

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/events', label: 'My Events', icon: CalendarDays },
  { to: '/participants', label: 'Participants', icon: Users },
  { to: '/prizes', label: 'Prize Management', icon: Gift },
  { to: '/raffle', label: 'Raffle Machine', icon: Disc3 },
  { to: '/winners', label: 'Winners', icon: Trophy },
  { to: '/history', label: 'Raffle History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/about', label: 'About', icon: Info },
]

function SidebarContent({ onNavigate }) {
  const { activeEvent } = useEvents()
  return (
    <div className="flex flex-col h-full">
      <div className="px-5 pt-6 pb-5">
        <Logo />
      </div>
      <nav aria-label="Main navigation" className="px-3 flex-1 overflow-y-auto">
        <ul className="space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive ? 'text-fg bg-primary/15' : 'text-muted hover:text-fg hover:bg-surface-2'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && <motion.span layoutId="nav-pill" className="absolute left-0 top-2 bottom-2 w-1 rounded-full bg-primary" />}
                    <Icon size={18} className={isActive ? 'text-primary' : ''} />
                    {label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="p-4">
        {activeEvent ? (
          <NavLink to="/events" onClick={onNavigate} className="block rr-card rr-card-gold p-3.5 hover:-translate-y-0.5 transition">
            <div className="text-[10px] uppercase tracking-widest text-muted mb-2">Active event</div>
            <div className="flex items-center gap-3">
              <MediaImage
                id={activeEvent.logoId}
                className="w-10 h-10 rounded-xl object-cover"
                fallback={<div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary grid place-items-center font-display font-bold text-white">{activeEvent.name[0]}</div>}
              />
              <div className="min-w-0">
                <div className="font-semibold text-sm truncate">{activeEvent.name}</div>
                <div className="text-xs text-muted truncate flex items-center gap-1">
                  <MapPin size={11} /> {activeEvent.location || formatDate(activeEvent.date)}
                </div>
              </div>
            </div>
          </NavLink>
        ) : (
          <NavLink to="/events" onClick={onNavigate} className="block rr-card p-3.5 text-sm text-muted">
            No active event — create one
          </NavLink>
        )}
        <div className="flex justify-center gap-3 mt-3 text-[11px] text-muted">
          <NavLink to="/privacy" onClick={onNavigate} className="hover:text-fg hover:underline">
            Privacy
          </NavLink>
          <span aria-hidden="true">·</span>
          <NavLink to="/terms" onClick={onNavigate} className="hover:text-fg hover:underline">
            Terms
          </NavLink>
        </div>
      </div>
    </div>
  )
}

export default function Sidebar({ mobileOpen, onClose }) {
  // While the phone drawer is open: Esc closes it and the page behind does not scroll.
  useEffect(() => {
    if (!mobileOpen) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [mobileOpen, onClose])

  return (
    <>
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 border-r border-line bg-[color-mix(in_oklab,var(--rr-bg)_70%,transparent)] backdrop-blur-xl z-30 no-print">
        <SidebarContent />
      </aside>
      <AnimatePresence>
        {mobileOpen && (
          <motion.div className="lg:hidden fixed inset-0 z-[800]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              className="absolute inset-y-0 left-0 w-[min(18rem,85vw)] bg-bg border-r border-line shadow-2xl pb-safe touch-pan-y"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 320 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={{ left: 0.6, right: 0 }}
              onDragEnd={(_, info) => {
                if (info.offset.x < -70 || info.velocity.x < -400) onClose()
              }}
            >
              <button className="absolute top-4 right-3 rr-btn rr-btn-ghost rr-btn-icon z-10" onClick={onClose} aria-label="Close menu">
                <X size={18} />
              </button>
              <SidebarContent onNavigate={onClose} />
              <div className="absolute right-1.5 top-1/2 -translate-y-1/2 h-12 w-1 rounded-full bg-line" aria-hidden="true" />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
