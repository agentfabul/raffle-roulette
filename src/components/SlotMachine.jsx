import { useEffect, useMemo, useRef } from 'react'
import { animate, motion, useMotionValue } from 'framer-motion'
import { sampleIncluding } from '../utils/randomPicker.js'
import { sound } from '../utils/sound.js'

const ITEM_H = 96
const STRIP = 34

function Reel({ items, spinning, stopAt, drawId, label, onStop }) {
  const y = useMotionValue(0)
  const lastIdx = useRef(0)
  useEffect(() => {
    if (!spinning || !items.length) return
    y.set(0)
    const end = -(items.length - 1) * ITEM_H
    const c = animate(y, end, {
      duration: stopAt,
      ease: [0.15, 0.55, 0.1, 1],
      onUpdate: (v) => {
        const i = Math.floor(-v / ITEM_H)
        if (i !== lastIdx.current) {
          lastIdx.current = i
          if (i % 2 === 0) sound.tick()
        }
      },
      onComplete: onStop,
    })
    return () => c.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinning, drawId])

  return (
    <div className="flex-1 min-w-0">
      <div className="text-[10px] uppercase tracking-[0.25em] text-center text-muted mb-2">{label}</div>
      <div className="relative h-[288px] overflow-hidden rounded-2xl border-2 border-[#b8860b] bg-gradient-to-b from-[#120d05] via-[#2b2110] to-[#120d05] shadow-[inset_0_0_30px_rgba(0,0,0,.9)]">
        <motion.div style={{ y }} className="absolute inset-x-0 top-[96px]">
          {items.map((v, i) => (
            <div key={i} className="h-[96px] grid place-items-center px-2">
              <span className="font-display font-bold text-2xl sm:text-3xl text-center leading-tight gold-text truncate max-w-full">{v}</span>
            </div>
          ))}
        </motion.div>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[96px] bg-gradient-to-b from-black/90 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[96px] bg-gradient-to-t from-black/90 to-transparent" />
        <div className="pointer-events-none absolute inset-x-1 top-[96px] h-[96px] rounded-xl border-2 border-primary/80 shadow-[0_0_20px_var(--rr-glow)]" />
      </div>
    </div>
  )
}

/** Three-reel slot machine: ticket · first name · last name, stopping one by one. */
export default function SlotMachine({ draw, pool, spinning, onDone }) {
  const target = draw?.targets?.[0]
  const done = useRef(0)
  const reels = useMemo(() => {
    const src = draw?.pool?.length ? draw.pool : pool
    const filler = src.length ? sampleIncluding(src, [], STRIP) : []
    const pick = (fn, fallback) => {
      if (!draw) return ['?']
      const vals = filler.map(fn).filter(Boolean)
      while (vals.length < STRIP - 1) vals.push(...(vals.length ? vals : ['★']))
      return [...vals.slice(0, STRIP - 1), fallback]
    }
    return [
      pick((p) => `#${p.ticket}`, `#${target?.ticket ?? '?'}`),
      pick((p) => p.firstName, target?.participant?.firstName || target?.name || '★'),
      pick((p) => p.lastName || '★', target?.participant?.lastName || (target?.participant ? '★' : '')),
    ]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draw ? draw.id : `idle-${pool.length}`])

  useEffect(() => {
    done.current = 0
  }, [draw?.id])
  const stop = () => {
    sound.countdownBeep(false)
    done.current += 1
    if (done.current === 3) setTimeout(() => onDone?.(), 600)
  }
  const d = draw?.duration || 6
  return (
    <div className="w-full h-full grid place-items-center p-4">
      <div className="w-full max-w-3xl rounded-[2rem] p-5 sm:p-7 bg-gradient-to-b from-[#3a2a08] via-[#1d1505] to-[#0f0b03] border-4 border-[#d4a017] shadow-[0_20px_60px_-10px_rgba(0,0,0,.8),inset_0_2px_0_rgba(255,255,255,.2)]">
        <div className="flex justify-center gap-2 mb-4" aria-hidden="true">
          {Array.from({ length: 11 }, (_, i) => (
            <span key={i} className={`w-2.5 h-2.5 rounded-full ${spinning ? 'rr-twinkle' : ''}`} style={{ background: i % 2 ? 'var(--rr-primary)' : 'var(--rr-secondary)', animationDelay: `${i * 0.12}s` }} />
          ))}
        </div>
        <div className="text-center font-display font-black tracking-[0.3em] text-xl mb-4 gold-text">JACKPOT</div>
        <div className="flex gap-3 sm:gap-4">
          <Reel items={reels[0]} spinning={spinning} stopAt={d * 0.55} drawId={draw?.id} label="Ticket" onStop={stop} />
          <Reel items={reels[1]} spinning={spinning} stopAt={d * 0.75} drawId={draw?.id} label="First name" onStop={stop} />
          <Reel items={reels[2]} spinning={spinning} stopAt={d * 0.92} drawId={draw?.id} label="Last name" onStop={stop} />
        </div>
      </div>
    </div>
  )
}
