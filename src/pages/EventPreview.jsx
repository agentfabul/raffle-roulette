import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Maximize } from 'lucide-react'
import WelcomeScreen from '../components/WelcomeScreen.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import { useStore } from '../store/StoreContext.jsx'
import { useTheme } from '../theme/ThemeContext.jsx'

/** Full-screen preview of an event's theme and welcome screen. */
export default function EventPreview() {
  const { eventId } = useParams()
  const { state, actions } = useStore()
  const { setPreview, theme } = useTheme()
  const navigate = useNavigate()
  const event = state.events.find((e) => e.id === eventId)

  useEffect(() => {
    setPreview(event || null)
    return () => setPreview(null)
  }, [event, setPreview])

  if (!event) {
    return (
      <div className="min-h-screen grid place-items-center">
        <EmptyState title="Event not found" action={<button className="rr-btn" onClick={() => navigate('/events')}>Back to events</button>} />
      </div>
    )
  }
  return (
    <div className="relative">
      <div className="fixed top-4 left-4 right-4 z-20 flex justify-between gap-2">
        <button className="rr-btn" onClick={() => navigate('/events')}>
          <ArrowLeft size={16} /> Back to events
        </button>
        <span className="rr-chip !py-1.5 !px-3 self-center">Preview</span>
        <button
          className="rr-btn rr-btn-primary"
          onClick={() => {
            actions.setActiveEvent(event.id)
            navigate('/present')
          }}
        >
          <Maximize size={16} /> Present this event
        </button>
      </div>
      <WelcomeScreen event={event} theme={theme} />
    </div>
  )
}
