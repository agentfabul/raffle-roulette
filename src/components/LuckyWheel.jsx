import { useEffect, useMemo, useRef, useState } from 'react'
import { animate } from 'framer-motion'
import { useTheme } from '../theme/ThemeContext.jsx'
import { sampleIncluding, secureRandomInt, secureRandom } from '../utils/randomPicker.js'
import { fullName } from '../utils/participants.js'
import { sound } from '../utils/sound.js'

const MAX_SEGMENTS = 32

function polar(cx, cy, r, deg) {
  const a = ((deg - 90) * Math.PI) / 180
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
}

/**
 * Lucky wheel. The winner is chosen before spinning; the wheel is laid out so
 * the winner's segment is under the pointer when it stops.
 */
export default function LuckyWheel({ draw, pool, spinning, onDone }) {
  const { theme } = useTheme()
  const [rotation, setRotation] = useState(0)
  const rotRef = useRef(0)
  const lastTick = useRef(0)
  const winner = draw?.targets?.[0]?.participant

  const segments = useMemo(() => {
    const source = draw ? draw.pool : pool
    if (!source?.length) return []
    if (source.length <= MAX_SEGMENTS) {
      return draw ? sampleIncluding(source, winner ? [winner] : [], source.length) : source
    }
    return sampleIncluding(source, winner ? [winner] : [], MAX_SEGMENTS)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draw ? draw.id : `idle-${pool.length}`])

  const palette = useMemo(() => {
    const c = theme.colors
    return [c.primary, c.secondary, c.accent, '#ef4444', '#22c55e', '#3b82f6', '#f472b6', '#a855f7']
  }, [theme.colors])

  useEffect(() => {
    if (!spinning || !draw || !segments.length) return
    const n = segments.length
    const seg = 360 / n
    const idx = Math.max(0, segments.findIndex((s) => s.id === winner?.id))
    const center = idx * seg + seg / 2
    const jitter = (secureRandom() - 0.5) * seg * 0.6
    const spins = 5 + secureRandomInt(3)
    const current = rotRef.current
    const targetMod = (((-(center + jitter)) % 360) + 360) % 360
    const currentMod = ((current % 360) + 360) % 360
    let delta = targetMod - currentMod
    if (delta < 0) delta += 360
    const target = current + spins * 360 + delta
    const controls = animate(current, target, {
      duration: draw.duration * 0.92,
      ease: [0.12, 0.6, 0.12, 1],
      onUpdate: (v) => {
        rotRef.current = v
        setRotation(v)
        const passed = Math.floor(v / seg)
        if (passed !== lastTick.current) {
          lastTick.current = passed
          sound.tick()
        }
      },
      onComplete: () => setTimeout(() => onDone?.(), 500),
    })
    return () => controls.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinning, draw?.id])

  const n = segments.length || 1
  const seg = 360 / n
  const size = 500
  const R = 230
  const fontSize = n > 24 ? 10 : n > 16 ? 12 : n > 10 ? 14 : 16

  return (
    <div className="relative w-full h-full grid place-items-center p-4">
      <div className="relative h-full max-h-[70vh] max-w-full aspect-square">
        {/* pointer */}
        <svg viewBox="0 0 40 50" className="absolute left-1/2 -translate-x-1/2 -top-1 w-10 z-10 drop-shadow-[0_4px_8px_rgba(0,0,0,.5)]" aria-hidden="true">
          <defs>
            <linearGradient id="ptr" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff3c4" />
              <stop offset="1" stopColor="#a6740a" />
            </linearGradient>
          </defs>
          <path d="M20 48 L4 10 A16 16 0 1 1 36 10 Z" fill="url(#ptr)" stroke="#5b3d00" strokeWidth="2" />
          <circle cx="20" cy="14" r="5" fill="#5b3d00" />
        </svg>
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full" role="img" aria-label={`Lucky wheel with ${segments.length} names`}>
          <defs>
            <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff3c4" />
              <stop offset=".4" stopColor="#d9a62e" />
              <stop offset="1" stopColor="#6e4f06" />
            </linearGradient>
            <radialGradient id="shine" cx="40%" cy="35%" r="70%">
              <stop offset="0" stopColor="#fff" stopOpacity=".25" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx={size / 2} cy={size / 2} r={R + 18} fill="url(#rim)" />
          <circle cx={size / 2} cy={size / 2} r={R + 6} fill="#1a1408" />
          <g transform={`rotate(${rotation} ${size / 2} ${size / 2})`}>
            {segments.length ? (
              segments.map((p, i) => {
                const a0 = i * seg
                const a1 = (i + 1) * seg
                const [x0, y0] = polar(size / 2, size / 2, R, a0)
                const [x1, y1] = polar(size / 2, size / 2, R, a1)
                const large = seg > 180 ? 1 : 0
                const color = palette[i % palette.length]
                const label = fullName(p)
                const short = label.length > 16 ? `${label.slice(0, 15)}…` : label
                const mid = a0 + seg / 2
                return (
                  <g key={p.id || i}>
                    <path d={n === 1 ? `M${size / 2} ${size / 2 - R} A${R} ${R} 0 1 1 ${size / 2 - 0.01} ${size / 2 - R} Z` : `M${size / 2} ${size / 2} L${x0} ${y0} A${R} ${R} 0 ${large} 1 ${x1} ${y1} Z`} fill={color} stroke="rgba(0,0,0,.25)" strokeWidth="1" />
                    <text
                      x={size / 2}
                      y={size / 2 - R + 18}
                      transform={`rotate(${mid} ${size / 2} ${size / 2}) rotate(90 ${size / 2} ${size / 2 - R + 18})`}
                      textAnchor="start"
                      dominantBaseline="middle"
                      fontSize={fontSize}
                      fontWeight="700"
                      fill="#fff"
                      style={{ paintOrder: 'stroke', stroke: 'rgba(0,0,0,.45)', strokeWidth: 3 }}
                    >
                      {short}
                    </text>
                  </g>
                )
              })
            ) : (
              <circle cx={size / 2} cy={size / 2} r={R} fill="var(--rr-surface-2)" />
            )}
            {Array.from({ length: Math.min(n, 48) }, (_, i) => {
              const [x, y] = polar(size / 2, size / 2, R + 11, i * (360 / Math.min(n, 48)))
              return <circle key={i} cx={x} cy={y} r="4" fill="#fff8dc" className="rr-twinkle" style={{ animationDelay: `${(i % 6) * 0.2}s` }} />
            })}
          </g>
          <circle cx={size / 2} cy={size / 2} r={R} fill="url(#shine)" pointerEvents="none" />
          <circle cx={size / 2} cy={size / 2} r="46" fill="url(#rim)" stroke="#5b3d00" strokeWidth="3" />
          <text x={size / 2} y={size / 2 + 6} textAnchor="middle" fontSize="18" fontWeight="800" fill="#3a2600" fontFamily="Cinzel Variable, serif">
            SPIN
          </text>
        </svg>
      </div>
      {!segments.length && <p className="absolute bottom-6 text-sm text-muted">Add participants to fill the wheel</p>}
    </div>
  )
}
