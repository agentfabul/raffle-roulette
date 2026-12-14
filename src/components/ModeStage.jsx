import { lazy, Suspense } from 'react'
import LuckyWheel from './LuckyWheel.jsx'
import SlotMachine from './SlotMachine.jsx'
import MysteryBox from './MysteryBox.jsx'
import RandomNumber from './RandomNumber.jsx'
import Elimination from './Elimination.jsx'
import Loader from './ui/Loader.jsx'

const RaffleMachine3D = lazy(() => import('./RaffleMachine3D.jsx'))

/** Renders the active drawing mode. Every mode receives the same pre-decided draw. */
export default function ModeStage({ raffle, compact = false }) {
  const { draw, phase, pool, settings, complete } = raffle
  const mode = draw?.mode || settings.mode
  const spinning = phase === 'spinning'
  const props = { draw, pool, spinning, onDone: complete }
  switch (mode) {
    case 'wheel':
      return <LuckyWheel {...props} />
    case 'slot':
      return <SlotMachine {...props} />
    case 'mystery':
      return <MysteryBox {...props} />
    case 'number':
      return <RandomNumber {...props} range={settings.numberRange} />
    case 'elimination':
      return <Elimination {...props} />
    case 'drum':
    default:
      return (
        <Suspense fallback={<Loader label="Loading 3D raffle drum…" />}>
          <RaffleMachine3D spinning={spinning} duration={draw?.duration || 6} targets={draw?.targets} onDone={complete} compact={compact} />
        </Suspense>
      )
  }
}
