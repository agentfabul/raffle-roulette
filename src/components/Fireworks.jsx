import { useEffect, useRef } from 'react'

/**
 * Lightweight canvas fireworks.
 * intensity: average rockets per second. onBurst fires on each explosion (for sound).
 */
export default function Fireworks({ active = true, intensity = 0.6, colors, className = '', style, onBurst }) {
  const ref = useRef(null)
  const burstRef = useRef(onBurst)
  burstRef.current = onBurst
  const colorKey = (colors || []).join(',')

  useEffect(() => {
    if (!active) return
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const palette = colorKey ? colorKey.split(',') : ['#ffd700', '#ff4d6d', '#4dd2ff', '#9b5de5', '#00f5d4', '#ffffff']
    let w = 0
    let h = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const resize = () => {
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const rockets = []
    const sparks = []
    let raf
    let last = performance.now()
    let acc = 0

    const launch = () => {
      const x = w * (0.15 + Math.random() * 0.7)
      rockets.push({ x, y: h, vx: (Math.random() - 0.5) * 60, vy: -(h * 0.75 + Math.random() * h * 0.35), targetY: h * (0.12 + Math.random() * 0.35), color: palette[(Math.random() * palette.length) | 0] })
    }
    const explode = (r) => {
      const n = 60 + ((Math.random() * 50) | 0)
      const speed = 80 + Math.random() * 140
      const alt = palette[(Math.random() * palette.length) | 0]
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2
        const s = speed * (0.6 + Math.random() * 0.5)
        sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, decay: 0.55 + Math.random() * 0.5, color: Math.random() < 0.3 ? alt : r.color })
      }
      burstRef.current?.()
    }

    const frame = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000)
      last = t
      acc += dt * intensity
      if (acc >= 1 || (Math.random() < dt * intensity && rockets.length < 6)) {
        acc = Math.max(0, acc - 1)
        launch()
      }
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = 'rgba(0,0,0,0.22)'
      ctx.fillRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]
        r.x += r.vx * dt
        r.y += r.vy * dt
        r.vy += 260 * dt
        ctx.fillStyle = r.color
        ctx.beginPath()
        ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2)
        ctx.fill()
        if (r.y <= r.targetY || r.vy >= 0) {
          explode(r)
          rockets.splice(i, 1)
        }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]
        s.x += s.vx * dt
        s.y += s.vy * dt
        s.vx *= 0.985
        s.vy = s.vy * 0.985 + 70 * dt
        s.life -= s.decay * dt
        if (s.life <= 0) {
          sparks.splice(i, 1)
          continue
        }
        ctx.globalAlpha = Math.max(0, s.life)
        ctx.fillStyle = s.color
        ctx.beginPath()
        ctx.arc(s.x, s.y, 1.8, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      ctx.clearRect(0, 0, w, h)
    }
  }, [active, intensity, colorKey])

  if (!active) return null
  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none ${className}`} style={{ width: '100%', height: '100%', ...style }} />
}
