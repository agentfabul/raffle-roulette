import { memo, useMemo } from 'react'
import { GraduationCap, BookOpen, PencilRuler, Award, Library } from 'lucide-react'
import ParticleCanvas from './ParticleCanvas.jsx'
import Fireworks from './Fireworks.jsx'
import { useMedia } from '../hooks/useMedia.js'

/** Which effect toggle controls which decoration. */
function enabledFor(id, effects) {
  if (!effects.decorations) return false
  if (id === 'snow') return effects.snow
  if (id === 'balloons') return effects.balloons
  if (id === 'sparkles' || id === 'stars') return effects.particles
  if (id === 'fireworks') return effects.fireworks
  return true
}

function Balloons({ colors }) {
  const list = useMemo(() => {
    const palette = [colors.primary, colors.secondary, colors.accent, '#f472b6', '#38bdf8', '#a78bfa', '#34d399']
    return Array.from({ length: 9 }, (_, i) => ({
      left: 4 + ((i * 11.3) % 92),
      size: 38 + ((i * 17) % 30),
      delay: -((i * 3.7) % 18),
      dur: 16 + ((i * 5) % 10),
      color: palette[i % palette.length],
    }))
  }, [colors.primary, colors.secondary, colors.accent])
  return list.map((b, i) => (
    <svg
      key={i}
      viewBox="0 0 40 60"
      className="absolute rr-balloon"
      style={{ left: `${b.left}%`, width: b.size, animationDuration: `${b.dur}s`, animationDelay: `${b.delay}s` }}
    >
      <defs>
        <radialGradient id={`bal${i}`} cx="35%" cy="30%" r="70%">
          <stop offset="0" stopColor="#fff" stopOpacity=".7" />
          <stop offset=".25" stopColor={b.color} />
          <stop offset="1" stopColor={b.color} stopOpacity=".85" />
        </radialGradient>
      </defs>
      <ellipse cx="20" cy="20" rx="16" ry="19" fill={`url(#bal${i})`} />
      <path d="M18 38 l2 3 l2 -3 z" fill={b.color} />
      <path d="M20 41 q-4 8 0 19" stroke="rgba(255,255,255,.5)" strokeWidth=".8" fill="none" />
    </svg>
  ))
}

function Tree({ side, colors }) {
  const flip = side === 'right' ? 'scale(-1,1) translate(-160,0)' : undefined
  return (
    <svg viewBox="0 0 160 220" className={`absolute bottom-0 ${side === 'left' ? 'left-0' : 'right-0'} w-28 sm:w-40 opacity-90`}>
      <g transform={flip}>
        <rect x="70" y="190" width="20" height="30" fill="#5b3a1e" />
        {[0, 1, 2, 3].map((k) => (
          <polygon key={k} points={`80,${10 + k * 40} ${20 - k * 6},${90 + k * 35} ${140 + k * 6},${90 + k * 35}`} fill={k % 2 ? '#14532d' : '#166534'} />
        ))}
        <polygon points="80,0 85,12 98,12 88,20 92,33 80,25 68,33 72,20 62,12 75,12" fill={colors.primary} />
        {[[60, 80], [100, 95], [50, 130], [110, 140], [80, 120], [40, 175], [120, 180], [85, 165]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="5" fill={i % 3 === 0 ? colors.primary : i % 3 === 1 ? '#dc2626' : '#e5e7eb'} className="rr-twinkle" style={{ animationDelay: `${i * 0.3}s` }} />
        ))}
      </g>
    </svg>
  )
}

function Lights({ colors }) {
  const bulbs = 22
  const palette = ['#ef4444', colors.primary, '#22c55e', '#3b82f6', '#f472b6']
  return (
    <svg viewBox="0 0 1000 60" preserveAspectRatio="none" className="absolute top-0 left-0 w-full h-12 sm:h-14">
      <path d="M0 8 Q 250 50 500 10 T 1000 8" stroke="rgba(255,255,255,.25)" strokeWidth="1.5" fill="none" />
      {Array.from({ length: bulbs }, (_, i) => {
        const t = i / (bulbs - 1)
        const x = t * 1000
        const y = t < 0.5 ? 8 + Math.sin(t * 2 * Math.PI) * 22 + 6 : 10 + Math.sin((t - 0.5) * 2 * Math.PI) * 18 + 4
        return (
          <g key={i}>
            <rect x={x - 2} y={y - 2} width="4" height="5" fill="#444" />
            <ellipse cx={x} cy={y + 9} rx="5" ry="8" fill={palette[i % palette.length]} className="rr-twinkle" style={{ animationDelay: `${(i % 5) * 0.35}s` }} />
          </g>
        )
      })}
    </svg>
  )
}

function Geometric() {
  return (
    <svg className="absolute inset-0 w-full h-full opacity-[0.18]" aria-hidden="true">
      <defs>
        <pattern id="rr-grid" width="56" height="56" patternUnits="userSpaceOnUse">
          <path d="M56 0H0V56" fill="none" stroke="var(--rr-primary)" strokeWidth=".6" />
        </pattern>
        <radialGradient id="rr-fade" cx="80%" cy="10%" r="80%">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="rr-mask">
          <rect width="100%" height="100%" fill="url(#rr-fade)" />
        </mask>
      </defs>
      <rect width="100%" height="100%" fill="url(#rr-grid)" mask="url(#rr-mask)" />
      <line x1="60%" y1="0" x2="100%" y2="60%" stroke="var(--rr-secondary)" strokeWidth="1.2" />
      <line x1="70%" y1="0" x2="100%" y2="45%" stroke="var(--rr-primary)" strokeWidth=".8" />
    </svg>
  )
}

function Academic() {
  const icons = [GraduationCap, BookOpen, PencilRuler, Award, Library, GraduationCap]
  return icons.map((Icon, i) => (
    <Icon
      key={i}
      className="absolute text-primary rr-drift"
      size={36 + (i % 3) * 12}
      strokeWidth={1.2}
      style={{ left: `${8 + i * 15}%`, top: `${12 + ((i * 29) % 70)}%`, opacity: 0.13, animationDelay: `${-i * 2.5}s` }}
    />
  ))
}

/** Full-page background: optional custom image + theme decorations + effects. */
function ThemeDecorations({ theme, effects, stage = false }) {
  const bg = useMedia(theme.backgroundId)
  const decos = (theme.decorations || []).filter((d) => enabledFor(d, effects))
  const particleKinds = decos.filter((d) => ['snow', 'petals', 'confetti', 'sparkles', 'stars'].includes(d))
  const has = (d) => decos.includes(d)
  return (
    <>
      <div className="rr-app-bg" aria-hidden="true" />
      {bg && (
        <div aria-hidden="true" className="fixed inset-0 -z-[1]">
          <img src={bg} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-[color-mix(in_oklab,var(--rr-bg)_68%,transparent)]" />
        </div>
      )}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        {has('geometric') && <Geometric />}
        {has('academic') && <Academic />}
        {has('fireworks') && <Fireworks intensity={stage ? 0.5 : 0.22} colors={[theme.colors.primary, theme.colors.accent, '#ffffff', theme.colors.secondary]} className="absolute inset-0" />}
        {has('balloons') && <Balloons colors={theme.colors} />}
        {has('lights') && <Lights colors={theme.colors} />}
        {has('trees') && (
          <>
            <Tree side="left" colors={theme.colors} />
            <Tree side="right" colors={theme.colors} />
          </>
        )}
      </div>
      <ParticleCanvas kinds={particleKinds} colors={theme.colors} />
    </>
  )
}

export default memo(ThemeDecorations)
