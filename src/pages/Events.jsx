import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { CalendarDays, Plus, Search, Archive } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import EventCard from '../components/EventCard.jsx'
import EventForm from '../components/EventForm.jsx'
import QRCodeModal from '../components/QRCodeModal.jsx'
import { useStore } from '../store/StoreContext.jsx'
import { eventStats } from '../utils/raffleLogic.js'
import { Swal, confirmDialog, toastSuccess } from '../utils/notify.js'
import { requirePin } from '../utils/admin.js'

export default function Events() {
  const store = useStore()
  const { state, actions } = store
  const location = useLocation()
  const navigate = useNavigate()
  const [tab, setTab] = useState('active')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null) // null | 'new' | event
  const [qrEvent, setQrEvent] = useState(null)

  useEffect(() => {
    if (location.state?.create) {
      setEditing('new')
      navigate('.', { replace: true, state: null })
    }
  }, [location.state, navigate])

  const list = useMemo(
    () =>
      state.events
        .filter((e) => (tab === 'archived' ? e.archived : !e.archived))
        .filter((e) => `${e.name} ${e.location} ${e.description}`.toLowerCase().includes(q.toLowerCase())),
    [state.events, tab, q],
  )

  function save(data) {
    if (editing === 'new') {
      const ev = actions.createEvent(data)
      actions.setActiveEvent(ev.id)
      toastSuccess('Event created and set as active')
    } else {
      actions.updateEvent(editing.id, data)
      toastSuccess('Event saved')
    }
    setEditing(null)
  }

  async function duplicate(ev) {
    const res = await Swal.fire({
      title: `Duplicate “${ev.name}”?`,
      text: 'Theme, images and prizes are copied. Winners and history are not.',
      input: 'checkbox',
      inputValue: 0,
      inputPlaceholder: 'Also copy participants',
      showCancelButton: true,
      confirmButtonText: 'Duplicate',
    })
    if (!res.isConfirmed) return
    actions.duplicateEvent(ev.id, { includeParticipants: !!res.value })
    toastSuccess('Event duplicated')
  }

  async function remove(ev) {
    if (state.settings.admin.protectEventDelete && !(await requirePin(store, 'Deleting an event is protected.'))) return
    const ok = await confirmDialog({
      title: `Delete “${ev.name}”?`,
      html: 'This permanently deletes the event with <b>all its participants, prizes, winners and history</b> from this browser. This cannot be undone. Consider archiving instead.',
      danger: true,
      confirmText: 'Delete permanently',
    })
    if (!ok) return
    actions.deleteEvent(ev.id)
    toastSuccess('Event deleted')
  }

  const archivedCount = state.events.filter((e) => e.archived).length

  return (
    <div>
      <PageHeader
        title="My Events"
        subtitle="Create, customise and manage every event you run."
        icon={CalendarDays}
        actions={
          <button className="rr-btn rr-btn-primary" onClick={() => setEditing('new')}>
            <Plus size={16} /> Create Event
          </button>
        }
      />
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="flex rounded-full border border-line p-1 bg-surface" role="tablist" aria-label="Event status">
          {[
            ['active', 'Active'],
            ['archived', `Archived (${archivedCount})`],
          ].map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${tab === id ? 'bg-primary text-on-primary' : 'text-muted hover:text-fg'}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="rr-input !pl-9 !rounded-full" placeholder="Search events…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search events" />
        </div>
      </div>

      {list.length ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          <AnimatePresence>
            {list.map((ev) => (
              <EventCard
                key={ev.id}
                event={ev}
                stats={eventStats({ eventId: ev.id, ...state })}
                active={ev.id === state.activeEventId}
                customThemes={state.customThemes}
                onActivate={() => {
                  actions.setActiveEvent(ev.id)
                  toastSuccess(`“${ev.name}” is now active`)
                }}
                onEdit={() => setEditing(ev)}
                onDuplicate={() => duplicate(ev)}
                onArchive={() => {
                  actions.archiveEvent(ev.id)
                  toastSuccess('Event archived')
                }}
                onRestore={() => {
                  actions.restoreEvent(ev.id)
                  toastSuccess('Event restored')
                }}
                onDelete={() => remove(ev)}
                onPreview={() => navigate(`/preview/${ev.id}`)}
                onQR={() => setQrEvent(ev)}
              />
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="rr-card">
          {tab === 'archived' ? (
            <EmptyState icon={Archive} title="No archived events" text="Archived events are hidden from the event switcher but keep all their data." />
          ) : (
            <EmptyState
              icon={CalendarDays}
              title={q ? 'No events match your search' : 'No events yet'}
              text={q ? 'Try a different search term.' : 'Create an event for a Christmas party, wedding, birthday or any occasion.'}
              action={
                !q && (
                  <button className="rr-btn rr-btn-primary" onClick={() => setEditing('new')}>
                    <Plus size={16} /> Create Event
                  </button>
                )
              }
            />
          )}
        </div>
      )}

      <EventForm open={!!editing} event={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSave={save} />
      <QRCodeModal open={!!qrEvent} event={qrEvent} onClose={() => setQrEvent(null)} />
    </div>
  )
}
