import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { secureRandomInt } from '../utils/randomPicker.js'
import { sound } from '../utils/sound.js'

/** Digital number roller: digits flicker then lock left-to-right on the drawn ticket. */
export default function RandomNumber({ draw, spinning, onDone, range, pool }) {
  const target = String(draw?.targets?.[0]?.ticket ?? '')
  const maxLen = Math.max(target.length, String(range?.max ?? '').length, ...(pool || []).slice(0, 200).map((p) => String(p.ticket).length), 3)
  const len = Math.min(10, maxLen)
  const padded = target.padStart(len, '0')
  const [digits, setDigits] = useState(() => Array(len).fill('–'))
  const [locked, setLocked] = useState(0)
  const timer = useRef()

  useEffect(() => {
    if (!draw) {
      setDigits(Array(len).fill('–'))
      setLocked(0)
    }
  }, [draw, len])

  useEffect(() => {
    if (!spinning || !draw) return
    const total = draw.duration * 1000
    const start = performance.now()
    let lockedCount = 0
    setLocked(0)
    const step = () => {
      const t = performance.now() - start
      const shouldLock = Math.floor(Math.max(0, (t - total * 0.35) / ((total * 0.55) / len)))
      if (shouldLock > lockedCount && lockedCount < len) {
        lockedCount = Math.min(len, shouldLock)
        setLocked(lockedCount)
        sound.countdownBeep(lockedCount === len)
      }
      setDigits(padded.split('').map((d, i) => (i < lockedCount ? d : String(secureRandomInt(10)))))
      if (lockedCount >= len) {
        timer.current = setTimeout(() => onDone?.(), 900)
        return
      }
      if (Math.random() < 0.3) sound.tick()
      timer.current = setTimeout(step, 55)
    }
    step()
    return () => clearTimeout(timer.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinning, draw?.id])

  return (
    <div className="w-full h-full grid place-items-center p-4">
      <div className="text-center">
        <div className="text-xs uppercase tracking-[0.35em] text-muted mb-4">Lucky ticket number</div>
        <div className="flex gap-2 sm:gap-3 justify-center flex-wrap" aria-live="polite" aria-label={locked === len && draw ? `Ticket ${target}` : 'Rolling numbers'}>
          {digits.map((d, i) => (
            <motion.div
              key={i}
              animate={i < locked ? { scale: [1.25, 1], boxShadow: '0 0 40px var(--rr-glow)' } : { scale: 1 }}
              className={`w-14 h-20 sm:w-20 sm:h-28 rounded-2xl grid place-items-center font-mono text-5xl sm:text-7xl font-black border-2 ${i < locked ? 'border-primary bg-black/70 text-primary' : 'border-line bg-black/50 text-white/80'}`}
            >
              {d}
            </motion.div>
          ))}
        </div>
        <div className="mt-5 text-sm text-muted">
          {range?.useParticipants === false ? `Range ${range.min} – ${range.max}` : 'Drawn from eligible participants’ tickets'}
        </div>
      </div>
    </div>
  )
}
