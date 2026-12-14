import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Disc3, Play, Maximize, Users, Gift, RotateCcw, Timer, X, CalendarDays, Trophy } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import ModeStage from '../components/ModeStage.jsx'
import WinnerModal from '../components/WinnerModal.jsx'
import CountdownOverlay from '../components/CountdownOverlay.jsx'
import RaffleSettingsPanel, { ModePicker } from '../components/RaffleSettingsPanel.jsx'
import { useRaffle } from '../hooks/useRaffle.js'
import { useStore } from '../store/StoreContext.jsx'
import { prizeLabel, prizeRemaining, modeLabel } from '../utils/raffleLogic.js'
import { confirmDialog, toastSuccess } from '../utils/notify.js'
import { requirePin } from '../utils/admin.js'
import { sound } from '../utils/sound.js'
import { haptic } from '../components/MobileTabBar.jsx'
import { escapeHtml } from '../utils/escape.js'

export default function Raffle() {
  const store = useStore()
  const { state, actions } = store
  const raffle = useRaffle()
  const navigate = useNavigate()
  const { event, prize, prizes, pool, totalParticipants, phase, settings, eventWinners } = raffle
  const busy = phase !== 'idle'
  // Watch the main Start button so phones can show a floating one when it scrolls away.
  const [startEl, setStartEl] = useState(null)
  const [startVisible, setStartVisible] = useState(true)
  useEffect(() => {
    if (!startEl || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([entry]) => setStartVisible(entry.isIntersecting), { threshold: 0.2 })
    io.observe(startEl)
    return () => io.disconnect()
  }, [startEl])
  const categories = useMemo(() => [...new Set(state.participants.filter((p) => p.eventId === raffle.eventId).map((p) => p.category).filter(Boolean))], [state.participants, raffle.eventId])

  // Background music while on the raffle page (if enabled).
  useEffect(() => {
    if (state.settings.sounds.music && !state.settings.sounds.muted) sound.startMusic()
    return () => sound.stopMusic()
  }, [state.settings.sounds.music, state.settings.sounds.muted])

  // Space / Enter starts a draw when focus is not in a form field.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input,textarea,select,button,[role="dialog"]')) return
      if ((e.key === ' ' || e.key === 'Enter') && phase === 'idle') {
        e.preventDefault()
        raffle.begin()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, raffle])

  if (!event) {
    return (
      <div>
        <PageHeader title="Raffle Machine" icon={Disc3} />
        <div className="rr-card">
          <EmptyState icon={CalendarDays} title="No active event" text="Create or select an event before drawing." action={<button className="rr-btn rr-btn-primary" onClick={() => navigate('/events', { state: { create: true } })}>Create Event</button>} />
        </div>
      </div>
    )
  }

  async function resetEvent() {
    if (state.settings.admin.protectReset && !(await requirePin(store, 'Resetting an event is protected.'))) return
    const ok = await confirmDialog({
      title: 'Reset this event’s drawing?',
      html: `This deletes <b>${eventWinners.length} winner(s)</b> and all drawing history for “${escapeHtml(event.name)}”. Participants and prizes are kept and every prize becomes available again.`,
      danger: true,
      confirmText: 'Reset event',
    })
    if (!ok) return
    actions.resetEventDraws(event.id)
    toastSuccess('Event drawing reset')
  }

  const override = settings.prizeOverrideId
  return (
    <div>
      <PageHeader
        title="Raffle Control Center"
        subtitle={`Run the draw for “${event.name}”`}
        icon={Disc3}
        actions={
          <button className="rr-btn" onClick={() => navigate('/present')}>
            <Maximize size={16} /> Full-screen mode
          </button>
        }
      />
      <div className="grid xl:grid-cols-[380px_1fr] gap-6 items-start">
        {/* Control panel */}
        <aside className="rr-card p-4 sm:p-5 space-y-6 order-2 xl:order-1 min-w-0" aria-label="Raffle controls">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-surface-2 p-3">
              <div className="text-[10px] uppercase tracking-widest text-muted flex items-center gap-1">
                <Users size={11} /> Eligible
              </div>
              <div className="text-2xl font-display font-bold theme-text">{settings.mode === 'number' && !settings.numberRange.useParticipants ? '—' : pool.length}</div>
              <div className="text-[11px] text-muted">of {totalParticipants} participants</div>
            </div>
            <div className="rounded-2xl bg-surface-2 p-3">
              <div className="text-[10px] uppercase tracking-widest text-muted flex items-center gap-1">
                <Trophy size={11} /> Winners
              </div>
              <div className="text-2xl font-display font-bold theme-text">{eventWinners.length}</div>
              <div className="text-[11px] text-muted">{raffle.remainingUnits} prize unit(s) left</div>
            </div>
          </div>

          <div>
            <label className="rr-label" htmlFor="prize-select">
              Current prize
            </label>
            <select id="prize-select" className="rr-input" value={override || ''} disabled={busy} onChange={(e) => actions.updateSettings('raffle', { prizeOverrideId: e.target.value || null })}>
              <option value="">Automatic (follow sequence){prize && !override ? ` — ${prizeLabel(prize)}` : ''}</option>
              {prizes.map((p) => (
                <option key={p.id} value={p.id} disabled={prizeRemaining(p, eventWinners) === 0}>
                  {prizeLabel(p)} ({prizeRemaining(p, eventWinners)} left)
                </option>
              ))}
            </select>
            {!prizes.length && <p className="text-xs text-muted mt-1">No prizes set — winners are drawn without prizes.</p>}
          </div>

          <div>
            <div className="rr-label">Drawing mode</div>
            <ModePicker value={settings.mode} disabled={busy} onChange={(mode) => actions.updateSettings('raffle', { mode })} />
          </div>

          <RaffleSettingsPanel sections={['draw', 'eligibility', 'animation', 'sound']} disabled={busy} categories={categories} />

          <div className="pt-2 border-t border-line flex flex-col gap-2">
            <button className="rr-btn rr-btn-ghost rr-btn-sm hover:!bg-red-500/15" onClick={resetEvent} disabled={busy || (!eventWinners.length && !state.history.some((h) => h.eventId === event.id))}>
              <RotateCcw size={14} className="text-red-400" /> Reset event drawing
            </button>
          </div>
        </aside>

        {/* Stage */}
        <section className="order-1 xl:order-2 space-y-4 xl:sticky xl:top-20 min-w-0" aria-label="Drawing stage">
          <div className="rr-card rr-card-gold overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3 sm:py-4 border-b border-line">
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-[0.25em] text-muted">Now drawing</div>
                <div className="font-display text-lg sm:text-xl font-bold theme-text line-clamp-2 sm:truncate flex items-center gap-2">
                  <Gift size={18} className="text-primary shrink-0" />
                  {prize ? prizeLabel(prize) : prizes.length ? 'All prizes awarded' : 'Lucky draw'}
                </div>
              </div>
              <span className="rr-chip">{modeLabel(settings.mode)}</span>
            </div>
            <div className="relative h-[44vh] min-h-[300px] sm:h-[52vh] sm:min-h-[380px]">
              <ModeStage raffle={raffle} />
            </div>
            <div ref={setStartEl} className="flex flex-col items-center gap-3 px-4 sm:px-5 py-5 sm:py-6 border-t border-line">
              {raffle.autoIn !== null ? (
                <div className="flex items-center gap-3">
                  <span className="rr-chip !text-sm !px-4 !py-1.5">
                    <Timer size={14} /> Next draw in {raffle.autoIn}s
                  </span>
                  <button className="rr-btn rr-btn-sm" onClick={raffle.cancelAuto}>
                    <X size={14} /> Cancel
                  </button>
                </div>
              ) : null}
              <motion.button
                whileTap={{ scale: 0.97 }}
                className={`rr-btn rr-btn-primary rr-btn-xl w-full sm:w-auto !text-lg sm:!text-xl sm:!px-14 !py-4 sm:!py-5 ${!busy ? 'rr-pulse' : ''}`}
                onClick={() => {
                  haptic(15)
                  raffle.begin()
                }}
                disabled={busy || raffle.exhausted}
              >
                <Play size={22} fill="currentColor" /> {phase === 'spinning' || phase === 'countdown' ? 'Drawing…' : 'Start Drawing'}
              </motion.button>
              <p className="text-xs text-muted text-center">
                {raffle.exhausted ? (prizes.length && !prize ? 'All prizes have been drawn.' : 'No eligible participants left.') : (
                  <>
                    <span className="pointer-coarse:hidden">Press Space or Enter to draw · </span>
                    <span className="hidden pointer-coarse:inline">Tap Start to draw · </span>
                    winners are chosen with the Web Crypto API before the animation starts
                  </>
                )}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Phones: keep a Start button in reach while scrolling the settings. */}
      <AnimatePresence>
        {!startVisible && !busy && !raffle.exhausted && (
          <motion.button
            key="fab"
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', damping: 24, stiffness: 320 }}
            whileTap={{ scale: 0.94 }}
            className="xl:hidden fixed left-1/2 -translate-x-1/2 z-30 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] lg:bottom-6 rr-btn rr-btn-primary !px-7 !py-3.5 shadow-[0_12px_30px_-8px_var(--rr-primary)]"
            onClick={() => {
              haptic(15)
              startEl?.scrollIntoView({ behavior: 'smooth', block: 'end' })
              raffle.begin()
            }}
          >
            <Play size={18} fill="currentColor" /> Start Drawing
          </motion.button>
        )}
      </AnimatePresence>

      <CountdownOverlay count={phase === 'countdown' ? raffle.count : null} />
      <WinnerModal open={phase === 'reveal'} draw={raffle.draw} onContinue={raffle.closeReveal} onRedraw={raffle.redraw} autoIn={raffle.autoIn} />
    </div>
  )
}
