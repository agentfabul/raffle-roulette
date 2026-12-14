import { useEffect } from 'react'
import confetti from 'canvas-confetti'

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Big celebratory confetti burst in theme colours. */
export function fireConfetti(colors = ['#ffd700', '#ffffff', '#ff4d6d', '#4dd2ff']) {
  if (reduced()) return
  const opts = { zIndex: 2000, colors, disableForReducedMotion: true }
  confetti({ ...opts, particleCount: 140, spread: 90, startVelocity: 55, origin: { y: 0.6 } })
  const end = Date.now() + 1800
  ;(function frame() {
    confetti({ ...opts, particleCount: 5, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } })
    confetti({ ...opts, particleCount: 5, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } })
    if (Date.now() < end) requestAnimationFrame(frame)
  })()
}

/** Declarative wrapper: fires whenever `trigger` changes to a truthy value. */
export default function ConfettiEffect({ trigger, colors }) {
  useEffect(() => {
    if (trigger) fireConfetti(colors)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger])
  return null
}
