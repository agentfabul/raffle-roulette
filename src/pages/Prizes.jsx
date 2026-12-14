import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Gift } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import PrizeManager from '../components/PrizeManager.jsx'
import { useStore } from '../store/StoreContext.jsx'
import { currentPrize, eventPrizes } from '../utils/raffleLogic.js'

export default function Prizes() {
  const { state, actions } = useStore()
  const event = state.events.find((e) => e.id === state.activeEventId)
  const location = useLocation()
  const navigate = useNavigate()
  const [addSignal, setAddSignal] = useState(0)

  useEffect(() => {
    if (location.state?.add) {
      setAddSignal(Date.now())
      navigate('.', { replace: true, state: null })
    }
  }, [location.state, navigate])

  if (!event) {
    return (
      <div>
        <PageHeader title="Prize Management" icon={Gift} />
        <div className="rr-card">
          <EmptyState icon={Gift} title="No active event" text="Select or create an event to manage its prizes." />
        </div>
      </div>
    )
  }
  const prizes = eventPrizes(state.prizes, event.id)
  const winners = state.winners.filter((w) => w.eventId === event.id)
  const cur = currentPrize(state.prizes, state.winners, event.id, state.settings.raffle.prizeOverrideId)
  return (
    <div>
      <PageHeader title="Prize Management" subtitle={`Prizes and drawing order for “${event.name}”`} icon={Gift} />
      <PrizeManager eventId={event.id} prizes={prizes} winners={winners} currentPrizeId={cur?.id} actions={actions} addSignal={addSignal} />
    </div>
  )
}
