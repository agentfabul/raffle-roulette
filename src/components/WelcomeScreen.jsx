import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { CalendarDays, MapPin, Play } from 'lucide-react'
import MediaImage from './ui/MediaImage.jsx'
import { formatDate } from '../utils/format.js'

function useCountdown(target) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  if (!target) return null
  const diff = target - now
  if (diff <= 0 || diff > 1000 * 60 * 60 * 24 * 60) return null
  const s = Math.floor(diff / 1000)
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 }
}

/** Customised event welcome screen shown before the raffle begins. */
export default function WelcomeScreen({ event, theme, onBegin, beginLabel = 'Begin the Raffle' }) {
  const start = event?.date ? new Date(`${event.date}T${event.time || '00:00'}:00`).getTime() : null
  const cd = useCountdown(start)
  if (!event) return null
  return (
    <div className="relative z-10 min-h-screen flex flex-col items-center justify-center text-center px-6 py-12">
      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 14 }}>
        <MediaImage
          id={event.logoId}
          alt={`${event.name} logo`}
          className="w-32 h-32 sm:w-40 sm:h-40 rounded-3xl object-cover mx-auto border-2 border-primary/60 shadow-[0_0_60px_var(--rr-glow)]"
          fallback={<div className="w-32 h-32 sm:w-40 sm:h-40 rounded-3xl mx-auto grid place-items-center font-display text-6xl font-black text-white bg-gradient-to-br from-primary to-secondary shadow-[0_0_60px_var(--rr-glow)]">{event.name[0]}</div>}
        />
      </motion.div>
      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="mt-8 text-sm sm:text-base uppercase tracking-[0.5em] text-muted">
        Welcome to
      </motion.div>
      <motion.h1 initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.35 }} className="font-display font-black text-5xl sm:text-7xl lg:text-8xl leading-tight theme-text mt-2 max-w-6xl">
        {event.name}
      </motion.h1>
      {event.description && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-4 text-lg sm:text-2xl text-muted max-w-3xl">
          {event.description}
        </motion.p>
      )}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-5 flex flex-wrap justify-center gap-5 text-muted">
        <span className="flex items-center gap-2">
          <CalendarDays size={18} className="text-primary" /> {formatDate(event.date, { dateStyle: 'full' })}
        </span>
        {event.location && (
          <span className="flex items-center gap-2">
            <MapPin size={18} className="text-primary" /> {event.location}
          </span>
        )}
      </motion.div>
      {event.welcomeMessage && (
        <motion.blockquote initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} className="rr-card rr-card-gold mt-8 px-8 py-5 text-xl sm:text-2xl max-w-3xl">
          {event.welcomeMessage}
        </motion.blockquote>
      )}
      {cd && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="mt-8" aria-live="off">
          <div className="text-xs uppercase tracking-[0.4em] text-muted mb-3">{theme?.countdown ? 'Countdown to celebration' : 'Starts in'}</div>
          <div className="flex gap-3 justify-center">
            {[
              ['d', 'Days'],
              ['h', 'Hours'],
              ['m', 'Min'],
              ['s', 'Sec'],
            ].map(([k, l]) => (
              <div key={k} className="rr-card w-20 sm:w-24 py-3">
                <motion.div key={cd[k]} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-display font-black text-3xl sm:text-4xl theme-text">
                  {String(cd[k]).padStart(2, '0')}
                </motion.div>
                <div className="text-[10px] uppercase tracking-widest text-muted">{l}</div>
              </div>
            ))}
          </div>
        </motion.div>
      )}
      {onBegin && (
        <motion.button initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.1 }} className="rr-btn rr-btn-primary rr-btn-xl mt-10 rr-pulse" onClick={onBegin} autoFocus>
          <Play size={20} fill="currentColor" /> {beginLabel}
        </motion.button>
      )}
    </div>
  )
}
