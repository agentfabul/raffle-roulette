import { useEffect, useRef } from 'react'

/**
 * One canvas that renders ambient particle decorations:
 * snow, petals, confetti, sparkles (golden particles) and stars.
 */
export default function ParticleCanvas({ kinds = [], colors }) {
  const ref = useRef(null)
  const key = kinds.join(',')
  const colorKey = Object.values(colors || {}).join(',')

  useEffect(() => {
    if (!kinds.length) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w = 0
    let h = 0
    let particles = []
    const c = colors || {}
    const confettiColors = [c.primary, c.secondary, c.accent, '#ffffff', '#f472b6', '#38bdf8'].filter(Boolean)
    const petalColors = ['#fdf2f8', '#fbcfe8', '#fff7ed', '#fde68a']

    const make = (kind, init) => {
      const base = { kind, x: Math.random() * w, y: init ? Math.random() * h : -20, t: Math.random() * 1000 }
      switch (kind) {
        case 'snow':
          return { ...base, r: 1 + Math.random() * 2.8, vy: 18 + Math.random() * 40, vx: (Math.random() - 0.5) * 15, a: 0.4 + Math.random() * 0.5 }
        case 'petals':
          return { ...base, r: 4 + Math.random() * 5, vy: 18 + Math.random() * 25, vx: 10 + Math.random() * 15, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 2, color: petalColors[(Math.random() * petalColors.length) | 0] }
        case 'confetti':
          return { ...base, r: 3 + Math.random() * 4, vy: 30 + Math.random() * 40, vx: (Math.random() - 0.5) * 20, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 6, color: confettiColors[(Math.random() * confettiColors.length) | 0] }
        case 'sparkles':
          return { ...base, y: init ? Math.random() * h : h + 10, r: 0.8 + Math.random() * 1.8, vy: -(8 + Math.random() * 20), vx: (Math.random() - 0.5) * 8, a: Math.random() }
        case 'stars':
          return { ...base, r: 0.5 + Math.random() * 1.3, vy: 0, vx: 0, a: Math.random(), speed: 0.5 + Math.random() * 2 }
        default:
          return base
      }
    }
    const counts = { snow: 90, petals: 22, confetti: 40, sparkles: 45, stars: 70 }
    const populate = () => {
      const scale = Math.min(1.4, (w * h) / (1440 * 900))
      particles = kinds.flatMap((k) => Array.from({ length: Math.round((counts[k] || 0) * Math.max(0.35, scale)) }, () => make(k, true)))
    }
    const resize = () => {
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      populate()
    }
    resize()
    window.addEventListener('resize', resize)
    const gold = c.primary || '#ffd700'

    let raf
    let last = performance.now()
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      ctx.clearRect(0, 0, w, h)
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        p.t += dt
        p.x += (p.vx + (p.kind === 'snow' ? Math.sin(p.t) * 12 : 0)) * dt
        p.y += p.vy * dt
        if (p.rot !== undefined) p.rot += p.vr * dt
        const out = p.kind === 'sparkles' ? p.y < -10 : p.y > h + 20 || p.x > w + 30
        if (out && p.kind !== 'stars') {
          particles[i] = make(p.kind, false)
          continue
        }
        switch (p.kind) {
          case 'snow':
            ctx.globalAlpha = p.a
            ctx.fillStyle = '#ffffff'
            ctx.beginPath()
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
            ctx.fill()
            break
          case 'petals':
            ctx.save()
            ctx.translate(p.x, p.y)
            ctx.rotate(p.rot)
            ctx.globalAlpha = 0.8
            ctx.fillStyle = p.color
            ctx.beginPath()
            ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2)
            ctx.fill()
            ctx.restore()
            break
          case 'confetti':
            ctx.save()
            ctx.translate(p.x, p.y)
            ctx.rotate(p.rot)
            ctx.globalAlpha = 0.75
            ctx.fillStyle = p.color
            ctx.fillRect(-p.r / 2, -p.r, p.r, p.r * 2 * Math.abs(Math.cos(p.t * 3)))
            ctx.restore()
            break
          case 'sparkles': {
            const a = 0.35 + 0.65 * Math.abs(Math.sin(p.t * 2 + p.a * 6))
            ctx.globalAlpha = a
            const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4)
            g.addColorStop(0, '#fff8dc')
            g.addColorStop(0.35, gold)
            g.addColorStop(1, 'transparent')
            ctx.fillStyle = g
            ctx.beginPath()
            ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2)
            ctx.fill()
            break
          }
          case 'stars':
            ctx.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(p.t * p.speed + p.a * 6))
            ctx.fillStyle = '#ffffff'
            ctx.fillRect(p.x, p.y, p.r * 1.4, p.r * 1.4)
            break
        }
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, colorKey])

  if (!kinds.length) return null
  return <canvas ref={ref} aria-hidden="true" className="fixed inset-0 pointer-events-none z-0" />
}
