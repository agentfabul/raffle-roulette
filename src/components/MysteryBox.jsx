import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { HelpCircle } from 'lucide-react'
import { secureRandomInt } from '../utils/randomPicker.js'
import { sound } from '../utils/sound.js'

const BOXES = 9

function Box({ index, highlighted, opened, isWinner, label, shaking }) {
  return (
    <motion.div
      className="relative aspect-square"
      animate={shaking ? { rotate: [0, -4, 4, -3, 3, 0], y: [0, -4, 0] } : highlighted ? { scale: 1.08, y: -6 } : { scale: opened && !isWinner ? 0.92 : 1, y: 0, rotate: 0 }}
      transition={shaking ? { duration: 0.5, repeat: Infinity, delay: index * 0.05 } : { type: 'spring', stiffness: 300, damping: 18 }}
      style={{ opacity: opened && !isWinner ? 0.35 : 1 }}
    >
      {/* body */}
      <div
        className={`absolute inset-x-[6%] bottom-0 top-[26%] rounded-b-xl rounded-t-md border border-black/20 overflow-hidden ${highlighted || (opened && isWinner) ? 'shadow-[0_0_40px_var(--rr-glow)]' : 'shadow-lg'}`}
        style={{ background: index % 2 ? 'linear-gradient(160deg, var(--rr-secondary), color-mix(in oklab, var(--rr-secondary) 55%, black))' : 'linear-gradient(160deg, var(--rr-primary), color-mix(in oklab, var(--rr-primary) 55%, black))' }}
      >
        <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[16%] bg-white/80" />
        {!opened && <HelpCircle className="absolute right-2 bottom-2 text-white/70" size={18} />}
      </div>
      {/* lid */}
      <motion.div
        className="absolute inset-x-0 top-[14%] h-[16%] rounded-md border border-black/20 origin-left"
        style={{ background: index % 2 ? 'color-mix(in oklab, var(--rr-secondary) 80%, white)' : 'color-mix(in oklab, var(--rr-primary) 80%, white)' }}
        animate={opened && isWinner ? { rotate: -110, x: -10, y: -30, opacity: 0.9 } : { rotate: 0, x: 0, y: 0 }}
        transition={{ type: 'spring', stiffness: 120, damping: 12 }}
      >
        <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[16%] bg-white/90" />
        <div className="absolute left-1/2 -translate-x-1/2 -top-[70%] w-[46%] h-[80%] rounded-full border-[6px] border-white/90 border-b-transparent" />
      </motion.div>
      {/* reveal */}
      {opened && isWinner && (
        <motion.div initial={{ opacity: 0, y: 20, scale: 0.5 }} animate={{ opacity: 1, y: -10, scale: 1 }} transition={{ delay: 0.25, type: 'spring' }} className="absolute inset-x-[-20%] top-[-18%] z-10 text-center">
          <div className="inline-block rounded-xl px-3 py-2 bg-black/80 border border-primary shadow-[0_0_30px_var(--rr-glow)]">
            <div className="font-display font-bold text-sm sm:text-lg gold-text leading-tight">{label}</div>
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}

/** Mystery boxes: they shuffle and shake, the spotlight hops around, one opens to reveal the winner. */
export default function MysteryBox({ draw, spinning, onDone }) {
  const [hl, setHl] = useState(-1)
  const [opened, setOpened] = useState(false)
  const [chosen, setChosen] = useState(-1)
  const [shaking, setShaking] = useState(false)
  const timers = useRef([])

  useEffect(() => {
    if (!draw) {
      setOpened(false)
      setChosen(-1)
      setHl(-1)
    }
  }, [draw])

  useEffect(() => {
    if (!spinning || !draw) return
    timers.current = []
    const pick = secureRandomInt(BOXES) // cosmetic: which box visually holds the (already chosen) winner
    setOpened(false)
    setChosen(pick)
    setShaking(true)
    const total = draw.duration * 1000
    const clear = () => timers.current.forEach(clearTimeout)
    const shakeEnd = total * 0.3
    timers.current.push(setTimeout(() => setShaking(false), shakeEnd))
    // Spotlight hops, slowing down, ending on `pick`.
    const hops = 16
    let t = shakeEnd
    for (let i = 0; i < hops; i++) {
      const gap = 80 + (i / hops) ** 2 * 420
      t += gap
      const idx = i === hops - 1 ? pick : (pick + 1 + secureRandomInt(BOXES - 1)) % BOXES
      timers.current.push(
        setTimeout(() => {
          setHl(idx)
          sound.tick()
        }, Math.min(t, total * 0.85)),
      )
    }
    timers.current.push(
      setTimeout(() => {
        setOpened(true)
        sound.countdownBeep(true)
      }, total * 0.88),
    )
    timers.current.push(setTimeout(() => onDone?.(), total + 900))
    return clear
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinning, draw?.id])

  return (
    <div className="w-full h-full grid place-items-center p-6">
      <div className="grid grid-cols-3 gap-5 sm:gap-8 w-full max-w-[min(100%,46vh)] pt-10">
        {Array.from({ length: BOXES }, (_, i) => (
          <Box key={i} index={i} highlighted={hl === i && !opened} opened={opened} isWinner={i === chosen} label={draw?.targets?.[0]?.name} shaking={shaking} />
        ))}
      </div>
    </div>
  )
}
