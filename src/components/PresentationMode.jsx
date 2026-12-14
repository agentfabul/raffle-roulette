import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Play, Volume2, VolumeX, Maximize, Minimize, LogOut, Home, Users, Gift, Timer, X } from 'lucide-react'
import ModeStage from './ModeStage.jsx'
import WinnerModal from './WinnerModal.jsx'
import CountdownOverlay from './CountdownOverlay.jsx'
import WelcomeScreen from './WelcomeScreen.jsx'
import MediaImage from './ui/MediaImage.jsx'
import { useRaffle } from '../hooks/useRaffle.js'
import { useStore } from '../store/StoreContext.jsx'
import { useTheme } from '../theme/ThemeContext.jsx'
import { prizeLabel } from '../utils/raffleLogic.js'
import { sound } from '../utils/sound.js'

/** Distraction-free stage for projectors and LED walls. No admin controls. */
export default function PresentationMode() {
  const { state, actions } = useStore()
  const { theme } = useTheme()
  const raffle = useRaffle()
  const navigate = useNavigate()
  const { event, prize, prizes, totalParticipants, pool, phase } = raffle
  const [welcome, setWelcome] = useState(state.settings.raffle.showWelcome)
  const [fs, setFs] = useState(!!document.fullscreenElement)
  const [controls, setControls] = useState(true)
  const hideTimer = useRef()
  const muted = state.settings.sounds.muted

  const toggleFs = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      /* Fullscreen can be refused by the browser; the layout still works. */
    }
  }, [])

  useEffect(() => {
    const on = () => setFs(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])

  // Auto-hide the small control bar and cursor when idle.
  useEffect(() => {
    const wake = () => {
      setControls(true)
      clearTimeout(hideTimer.current)
      hideTimer.current = setTimeout(() => setControls(false), 3000)
    }
    wake()
    window.addEventListener('mousemove', wake)
    window.addEventListener('touchstart', wake)
    return () => {
      window.removeEventListener('mousemove', wake)
      window.removeEventListener('touchstart', wake)
      clearTimeout(hideTimer.current)
    }
  }, [])

  useEffect(() => {
    if (state.settings.sounds.music && !muted) sound.startMusic()
    return () => sound.stopMusic()
  }, [state.settings.sounds.music, muted])

  const exit = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    navigate('/raffle')
  }, [navigate])

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input,textarea,select')) return
      if (phase === 'reveal') return // WinnerModal handles its own keys
      const k = e.key.toLowerCase()
      if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('button')) {
        e.preventDefault()
        if (welcome) setWelcome(false)
        else raffle.begin()
      } else if (k === 'f') toggleFs()
      else if (k === 'm') actions.updateSettings('sounds', { muted: !muted })
      else if (k === 'w' && phase === 'idle') setWelcome((w) => !w)
      else if (k === 'q') exit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [welcome, phase, raffle, toggleFs, actions, muted, exit])

  if (!event) {
    return (
      <div className="min-h-screen grid place-items-center text-center p-6">
        <div>
          <p className="text-muted mb-4">No active event to present.</p>
          <button className="rr-btn rr-btn-primary" onClick={() => navigate('/events')}>
            <Home size={16} /> Choose an event
          </button>
        </div>
      </div>
    )
  }

  const busy = phase !== 'idle'
  return (
    <div className={`relative min-h-screen ${controls ? '' : 'cursor-none'}`}>
      <AnimatePresence mode="wait">
        {welcome ? (
          <motion.div key="welcome" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.05 }}>
            <WelcomeScreen event={event} theme={theme} onBegin={() => setWelcome(false)} />
          </motion.div>
        ) : (
          <motion.main key="stage" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="relative z-10 min-h-screen flex flex-col px-4 sm:px-10 py-6 gap-4">
            <header className="flex flex-wrap items-center justify-between gap-6">
              <div className="flex items-center gap-4 min-w-0">
                <MediaImage id={event.logoId} alt="" className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-primary/50 shadow-[0_0_30px_var(--rr-glow)]" />
                <div className="min-w-0">
                  <h1 className="font-display font-black text-3xl sm:text-5xl theme-text leading-tight truncate">{event.name}</h1>
                  {event.description && <p className="text-muted text-sm sm:text-lg truncate max-w-3xl">{event.description}</p>}
                </div>
              </div>
              <div className="flex gap-3">
                <div className="rr-card rr-card-gold px-5 py-3 text-center min-w-[140px]">
                  <div className="text-[10px] uppercase tracking-[0.25em] text-muted flex items-center justify-center gap-1">
                    <Users size={12} /> Participants
                  </div>
                  <div className="font-display text-3xl font-black theme-text">{totalParticipants}</div>
                  <div className="text-[11px] text-muted">{pool.length} eligible</div>
                </div>
                <div className="rr-card rr-card-gold px-5 py-3 min-w-[220px] max-w-sm">
                  <div className="text-[10px] uppercase tracking-[0.25em] text-muted flex items-center gap-1">
                    <Gift size={12} /> Current prize
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    {prize?.imageId && <MediaImage id={prize.imageId} alt="" className="w-12 h-12 rounded-xl object-cover" />}
                    <div className="font-display text-xl sm:text-2xl font-bold theme-text leading-tight">{prize ? prizeLabel(prize) : prizes.length ? 'All prizes awarded' : 'Lucky Draw'}</div>
                  </div>
                </div>
              </div>
            </header>

            <section className="relative grow min-h-[50vh]" aria-label="Raffle stage">
              <ModeStage raffle={raffle} />
            </section>

            <footer className="flex flex-col items-center gap-3 pb-4">
              {raffle.autoIn !== null && (
                <div className="flex items-center gap-3">
                  <span className="rr-chip !text-base !px-4 !py-1.5">
                    <Timer size={16} /> Next draw in {raffle.autoIn}s
                  </span>
                  <button className="rr-btn rr-btn-sm" onClick={raffle.cancelAuto}>
                    <X size={14} /> Cancel
                  </button>
                </div>
              )}
              <motion.button whileTap={{ scale: 0.97 }} className={`rr-btn rr-btn-primary rr-btn-xl !text-2xl !px-16 !py-6 ${!busy ? 'rr-pulse' : ''}`} onClick={() => raffle.begin()} disabled={busy || raffle.exhausted}>
                <Play size={26} fill="currentColor" /> {busy ? 'Drawing…' : raffle.exhausted ? 'Drawing complete' : 'Start Drawing'}
              </motion.button>
            </footer>
          </motion.main>
        )}
      </AnimatePresence>

      {/* auto-hiding control bar */}
      <motion.div
        animate={{ opacity: controls ? 1 : 0, y: controls ? 0 : 20 }}
        className="fixed bottom-4 right-4 z-[960] flex gap-1.5 rr-card !rounded-full p-1.5"
        style={{ pointerEvents: controls ? 'auto' : 'none' }}
        role="toolbar"
        aria-label="Presentation controls"
      >
        <button className="rr-btn rr-btn-ghost rr-btn-icon" onClick={() => actions.updateSettings('sounds', { muted: !muted })} aria-label={muted ? 'Unmute (M)' : 'Mute (M)'} data-tip={muted ? 'Unmute (M)' : 'Mute (M)'}>
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <button className="rr-btn rr-btn-ghost rr-btn-icon" onClick={toggleFs} aria-label={fs ? 'Exit full screen (F)' : 'Full screen (F)'} data-tip={fs ? 'Exit full screen (F)' : 'Full screen (F)'}>
          {fs ? <Minimize size={18} /> : <Maximize size={18} />}
        </button>
        <button className="rr-btn rr-btn-ghost rr-btn-icon" onClick={() => setWelcome((w) => !w)} disabled={busy} aria-label="Welcome screen (W)" data-tip="Welcome screen (W)">
          <Home size={18} />
        </button>
        <button className="rr-btn rr-btn-ghost rr-btn-icon" onClick={exit} aria-label="Exit presentation (Q)" data-tip="Exit (Q)">
          <LogOut size={18} />
        </button>
      </motion.div>

      <CountdownOverlay count={phase === 'countdown' ? raffle.count : null} />
      <WinnerModal open={phase === 'reveal'} draw={raffle.draw} onContinue={raffle.closeReveal} onRedraw={raffle.redraw} autoIn={raffle.autoIn} presentation />
    </div>
  )
}
