import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Trophy, ChevronRight, RotateCcw, Gift, Ticket } from 'lucide-react'
import Avatar from './ui/Avatar.jsx'
import MediaImage from './ui/MediaImage.jsx'
import Fireworks from './Fireworks.jsx'
import { fireConfetti } from './ConfettiEffect.jsx'
import { useTheme } from '../theme/ThemeContext.jsx'
import { useStore } from '../store/StoreContext.jsx'
import { sound } from '../utils/sound.js'
import { prizeLabel } from '../utils/raffleLogic.js'

/**
 * Winner announcement: golden spotlight, confetti, fireworks, sound,
 * photo and a large name. Styles: spotlight (instant), mystery (suspense
 * blur → reveal) and lucky-ticket (ticket number first, then the name).
 */
export default function WinnerModal({ open, draw, onContinue, onRedraw, autoIn, presentation = false }) {
  const { theme } = useTheme()
  const { state } = useStore()
  const { effects, raffle } = state.settings
  const style = raffle.announceStyle
  const [stage, setStage] = useState(null) // null | suspense | ticket | reveal
  const celebrated = useRef(null)
  const btnRef = useRef(null)
  const targets = draw?.targets || []
  const records = draw?.records || []
  const main = targets[0]

  useEffect(() => {
    if (!open || !draw) return
    celebrated.current = null
    if (style === 'mystery') setStage('suspense')
    else if (style === 'lucky-ticket') setStage('ticket')
    else setStage('reveal')
    const t = setTimeout(() => setStage('reveal'), style === 'spotlight' ? 0 : style === 'mystery' ? 2600 : 2400)
    let stopRoll = () => {}
    if (style === 'mystery') stopRoll = sound.startDrum()
    return () => {
      clearTimeout(t)
      stopRoll()
      setStage(null)
    }
  }, [open, draw?.id, style]) // eslint-disable-line react-hooks/exhaustive-deps

  // Celebrate once per draw when the name is revealed.
  useEffect(() => {
    if (!open || stage !== 'reveal' || !draw || celebrated.current === draw.id) return
    celebrated.current = draw.id
    sound.winner()
    setTimeout(() => sound.applause(3.5), 600)
    if (effects.confetti) fireConfetti([theme.colors.primary, theme.colors.accent, theme.colors.secondary, '#ffffff'])
    setTimeout(() => btnRef.current?.focus(), 400)
  }, [open, stage, draw, effects.confetti, theme.colors])

  // Keyboard: Enter / Space = continue, R = redraw.
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (stage !== 'reveal') return
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onContinue()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, stage, onContinue])

  const many = targets.length > 1
  return createPortal(
    <AnimatePresence>
      {open && draw && (
        <motion.div
          className="fixed inset-0 z-[950] grid place-items-center overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="winner-title"
        >
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md" />
          {effects.spotlight && (
            <>
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_45%_60%_at_50%_45%,color-mix(in_oklab,var(--rr-primary)_45%,transparent),transparent_70%)]" />
              <motion.div
                aria-hidden="true"
                className="absolute w-[160vmax] h-[160vmax] opacity-25"
                style={{ background: 'repeating-conic-gradient(from 0deg, var(--rr-primary) 0deg 6deg, transparent 6deg 18deg)', maskImage: 'radial-gradient(circle, black 0%, transparent 55%)', WebkitMaskImage: 'radial-gradient(circle, black 0%, transparent 55%)' }}
                animate={{ rotate: 360 }}
                transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
              />
            </>
          )}
          {effects.fireworks && stage === 'reveal' && (
            <div className="absolute inset-0">
              <Fireworks intensity={1.4} colors={[theme.colors.primary, theme.colors.accent, '#ffffff', theme.colors.secondary, '#ff4d6d']} onBurst={() => Math.random() < 0.5 && sound.firework()} />
            </div>
          )}

          <div className="relative z-10 w-full max-w-4xl px-6 text-center">
            <AnimatePresence mode="wait">
              {stage === 'suspense' && (
                <motion.div key="suspense" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.2 }}>
                  <div className="text-sm uppercase tracking-[0.5em] text-white/70 mb-6">And the winner is…</div>
                  <motion.div animate={{ filter: ['blur(22px)', 'blur(10px)', 'blur(16px)', 'blur(6px)'] }} transition={{ duration: 2.4 }} className="font-display font-black text-5xl sm:text-7xl text-white select-none" aria-hidden="true">
                    {main?.name}
                  </motion.div>
                </motion.div>
              )}
              {stage === 'ticket' && (
                <motion.div key="ticket" initial={{ rotateX: 90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} exit={{ rotateY: 90, opacity: 0 }} transition={{ type: 'spring', stiffness: 120 }}>
                  <div className="text-sm uppercase tracking-[0.5em] text-white/70 mb-6">Lucky ticket</div>
                  <div className="inline-flex items-center gap-4 rounded-3xl px-10 py-8 bg-gradient-to-br from-[#fff3c4] via-[#e3b23c] to-[#8a6508] text-[#3a2600] shadow-[0_0_80px_var(--rr-glow)] border-4 border-dashed border-[#5b3d00]/50">
                    <Ticket size={56} />
                    <span className="font-mono font-black text-7xl sm:text-8xl">#{many ? targets.map((t) => t.ticket).join(' · #') : main?.ticket}</span>
                  </div>
                </motion.div>
              )}
              {stage === 'reveal' && (
                <motion.div key="reveal" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 14 }}>
                  <motion.div initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 }} className="inline-flex items-center gap-2 rr-chip !text-sm !px-4 !py-1.5 !bg-primary !text-on-primary !border-transparent mb-5">
                    <Trophy size={16} /> {many ? `${targets.length} WINNERS` : 'WINNER'}
                  </motion.div>
                  <h2 id="winner-title" className="sr-only">
                    Winner: {targets.map((t) => t.name).join(', ')}
                  </h2>
                  {!many ? (
                    <>
                      <div className="relative inline-block mb-5">
                        <div className="absolute inset-0 rounded-full blur-2xl bg-primary/60 scale-125" />
                        <Avatar person={main.participant || { firstName: main.name }} size={presentation ? 180 : 140} className="relative border-4 !border-[color:var(--rr-primary)] shadow-[0_0_60px_var(--rr-glow)]" />
                      </div>
                      <div className={`font-display font-black leading-[1.05] gold-text drop-shadow-[0_4px_30px_rgba(0,0,0,.6)] ${presentation ? 'text-6xl sm:text-8xl' : 'text-5xl sm:text-7xl'}`}>{main.name}</div>
                      <div className="mt-3 text-white/80 text-lg sm:text-xl flex items-center justify-center gap-3 flex-wrap">
                        <span className="rr-chip !text-base !px-3 !bg-white/10 !text-white">#{main.ticket}</span>
                        {main.participant?.category && <span>{main.participant.category}</span>}
                        {main.participant?.department && <span className="text-white/60">· {main.participant.department}</span>}
                      </div>
                      {main.prize && (
                        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }} className="mt-7 inline-flex items-center gap-4 rounded-2xl px-5 py-3 bg-white/10 border border-white/20 text-white text-left">
                          <MediaImage id={main.prize.imageId} className="w-16 h-16 rounded-xl object-cover" fallback={<Gift size={36} className="text-primary" />} />
                          <div>
                            <div className="text-xs uppercase tracking-widest text-white/60">Wins</div>
                            <div className="font-display text-2xl font-bold">{prizeLabel(main.prize)}</div>
                          </div>
                        </motion.div>
                      )}
                    </>
                  ) : (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-left max-h-[55vh] overflow-y-auto p-1">
                      {targets.map((t, i) => (
                        <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.12 }} className="rounded-2xl p-4 bg-white/10 border border-white/20 flex items-center gap-3">
                          <Avatar person={t.participant || { firstName: t.name }} size={52} />
                          <div className="min-w-0">
                            <div className="font-display font-bold text-xl gold-text truncate">{t.name}</div>
                            <div className="text-white/70 text-sm truncate">
                              #{t.ticket}
                              {t.prize ? ` · ${prizeLabel(t.prize)}` : ''}
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}

                  <div className="mt-9 flex flex-wrap justify-center gap-3">
                    <button ref={btnRef} className="rr-btn rr-btn-primary rr-btn-xl !text-base" onClick={onContinue}>
                      {autoIn !== undefined && raffle.autoDraw ? 'Continue (auto next draw)' : 'Continue'} <ChevronRight size={18} />
                    </button>
                    {onRedraw && records.length === 1 && (
                      <button className="rr-btn !bg-white/10 !text-white !border-white/25" onClick={() => onRedraw(records[0])}>
                        <RotateCcw size={16} /> Winner absent — redraw
                      </button>
                    )}
                  </div>
                  <p className="text-white/50 text-xs mt-3">Press Enter to continue</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
