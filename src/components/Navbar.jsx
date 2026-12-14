import { useNavigate } from 'react-router-dom'
import { Menu, Sun, Moon, Volume2, VolumeX, Maximize, Lock, CalendarDays } from 'lucide-react'
import { useStore } from '../store/StoreContext.jsx'
import { useEvents } from '../hooks/useEvents.js'

export default function Navbar({ onMenu }) {
  const { state, runtime, actions } = useStore()
  const { activeEvents, activeEventId, setActiveEvent } = useEvents()
  const navigate = useNavigate()
  const dark = state.settings.ui.mode === 'dark'
  const muted = state.settings.sounds.muted
  const unlocked = state.settings.admin.pinHash && runtime.adminUnlockedUntil > Date.now()

  return (
    <header className="sticky top-0 z-20 no-print border-b border-line bg-[color-mix(in_oklab,var(--rr-bg)_65%,transparent)] backdrop-blur-xl">
      <div className="flex items-center gap-2 sm:gap-3 px-4 sm:px-6 h-16">
        <button className="lg:hidden rr-btn rr-btn-ghost rr-btn-icon" onClick={onMenu} aria-label="Open menu">
          <Menu size={20} />
        </button>
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <CalendarDays size={16} className="text-primary shrink-0 hidden sm:block" />
          <label htmlFor="event-switch" className="sr-only">
            Active event
          </label>
          <select
            id="event-switch"
            className="rr-input !py-2 !rounded-full max-w-[16rem] sm:max-w-xs truncate"
            value={activeEventId || ''}
            onChange={(e) => setActiveEvent(e.target.value || null)}
          >
            {!activeEvents.length && <option value="">No events yet</option>}
            {activeEvents.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.name}
              </option>
            ))}
          </select>
          {runtime.drawing && <span className="rr-chip !bg-primary/20 !border-primary/40 animate-pulse hidden sm:inline-flex">Drawing in progress</span>}
        </div>
        {unlocked && (
          <button className="rr-btn rr-btn-sm" onClick={actions.lockAdmin} data-tip="Lock admin actions again" data-tip-pos="bottom">
            <Lock size={14} /> <span className="hidden sm:inline">Lock</span>
          </button>
        )}
        <button
          className="rr-btn rr-btn-ghost rr-btn-icon"
          onClick={() => actions.updateSettings('sounds', { muted: !muted })}
          aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
          data-tip={muted ? 'Unmute' : 'Mute'}
          data-tip-pos="bottom"
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <button
          className="rr-btn rr-btn-ghost rr-btn-icon"
          onClick={() => actions.updateSettings('ui', { mode: dark ? 'light' : 'dark' })}
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          data-tip={dark ? 'Light mode' : 'Dark mode'}
          data-tip-pos="bottom"
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button className="rr-btn rr-btn-primary rr-btn-sm sm:!px-4" onClick={() => navigate('/present')} disabled={!activeEventId} aria-label="Open full-screen presentation mode">
          <Maximize size={15} /> <span className="hidden sm:inline">Present</span>
        </button>
      </div>
    </header>
  )
}
