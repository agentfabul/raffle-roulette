import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { X, Crown } from 'lucide-react'
import { sampleIncluding, secureShuffle } from '../utils/randomPicker.js'
import { fullName } from '../utils/participants.js'
import { sound } from '../utils/sound.js'

const MAX = 48

/** Last Person Standing: everyone else is eliminated until only the (pre-drawn) winner remains. */
export default function Elimination({ draw, pool, spinning, onDone }) {
  const winner = draw?.targets?.[0]?.participant
  const people = useMemo(() => {
    const src = draw ? draw.pool : pool
    if (!src?.length) return []
    return src.length <= MAX && !draw ? src : sampleIncluding(src, winner ? [winner] : [], Math.min(MAX, src.length))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draw ? draw.id : `idle-${pool.length}`])
  const [out, setOut] = useState(new Set())
  const timers = useRef([])

  useEffect(() => {
    if (!draw) setOut(new Set())
  }, [draw])

  useEffect(() => {
    if (!spinning || !draw) return
    timers.current = []
    setOut(new Set())
    const order = secureShuffle(people.filter((p) => p.id !== winner?.id))
    const total = draw.duration * 1000 * 0.9
    // Eliminate quickly at first, slower near the end for suspense.
    order.forEach((p, i) => {
      const k = (i + 1) / order.length
      const at = total * (1 - (1 - k) ** 0.55)
      timers.current.push(
        setTimeout(() => {
          setOut((s) => new Set(s).add(p.id))
          sound.tick()
        }, at),
      )
    })
    timers.current.push(setTimeout(() => onDone?.(), total + 1000))
    return () => timers.current.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinning, draw?.id])

  const remaining = people.length - out.size
  const cols = people.length > 30 ? 'grid-cols-4 sm:grid-cols-6 lg:grid-cols-8' : people.length > 12 ? 'grid-cols-3 sm:grid-cols-4 lg:grid-cols-6' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
  return (
    <div className="w-full h-full flex flex-col p-4 sm:p-6 overflow-hidden">
      <div className="text-center mb-4">
        <span className="rr-chip !text-sm !px-4 !py-1">{draw ? `${remaining} remaining` : `${people.length} contenders`}</span>
      </div>
      <div className={`grid ${cols} gap-2 sm:gap-3 content-center grow`}>
        {people.map((p) => {
          const isOut = out.has(p.id)
          const last = draw && remaining === 1 && !isOut
          return (
            <motion.div
              key={p.id}
              layout
              animate={isOut ? { opacity: 0.18, scale: 0.9 } : last ? { scale: 1.12 } : { opacity: 1, scale: 1 }}
              className={`relative rounded-xl px-2 py-2.5 text-center text-xs sm:text-sm font-semibold border truncate ${last ? 'border-primary bg-primary/25 shadow-[0_0_30px_var(--rr-glow)] z-10' : 'border-line bg-surface-2'}`}
            >
              {last && <Crown size={14} className="inline mr-1 text-primary" />}
              {fullName(p)}
              {isOut && <X className="absolute inset-0 m-auto text-red-500" size={26} strokeWidth={3} />}
            </motion.div>
          )
        })}
      </div>
      {!people.length && <p className="text-center text-muted text-sm">Add participants to play Last Person Standing.</p>}
    </div>
  )
}
