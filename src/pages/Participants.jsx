import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Users, UserPlus, ListPlus, Download, Search, Trash2, Shuffle, Lock, AlertTriangle, Tags, X, Plus, ChevronLeft, ChevronRight, Wand2 } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import ParticipantTable from '../components/ParticipantTable.jsx'
import ParticipantForm from '../components/ParticipantForm.jsx'
import ImportParticipants from '../components/ImportParticipants.jsx'
import TeamPicker from '../components/TeamPicker.jsx'
import Modal from '../components/ui/Modal.jsx'
import { useStore } from '../store/StoreContext.jsx'
import { useParticipants } from '../hooks/useParticipants.js'
import { fullName, generateTickets } from '../utils/participants.js'
import { exportCSV } from '../utils/exportCSV.js'
import { exportJSON } from '../utils/exportJSON.js'
import { slugify, stamp } from '../utils/download.js'
import { confirmDialog, toastSuccess, Swal } from '../utils/notify.js'
import { requirePin } from '../utils/admin.js'
import { escapeHtml } from '../utils/escape.js'

const PAGE = 50
const COLUMNS = [
  { key: 'firstName', label: 'First Name' },
  { key: 'lastName', label: 'Last Name' },
  { label: 'Full Name', value: (p) => fullName(p) },
  { key: 'ticket', label: 'Ticket Number' },
  { key: 'category', label: 'Category' },
  { key: 'department', label: 'Department' },
]

export default function Participants() {
  const store = useStore()
  const { state } = store
  const event = state.events.find((e) => e.id === state.activeEventId)
  const P = useParticipants()
  const location = useLocation()
  const navigate = useNavigate()

  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [sort, setSort] = useState('name-asc')
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState(new Set())
  const [editing, setEditing] = useState(null) // null | 'new' | participant
  const [importing, setImporting] = useState(false)
  const [teams, setTeams] = useState(false)
  const [catsOpen, setCatsOpen] = useState(false)
  const [newCat, setNewCat] = useState('')

  useEffect(() => {
    if (location.state?.add) {
      setEditing('new')
      navigate('.', { replace: true, state: null })
    }
  }, [location.state, navigate])

  // Drop selections that no longer exist (e.g. deleted).
  useEffect(() => {
    setSelected((s) => {
      const ids = new Set(P.participants.map((p) => p.id))
      const next = new Set([...s].filter((id) => ids.has(id)))
      return next.size === s.size ? s : next
    })
  }, [P.participants])

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const list = P.participants.filter((p) => {
      if (cat && (p.category || '') !== cat) return false
      if (!needle) return true
      return `${fullName(p)} ${p.ticket} ${p.department} ${p.category}`.toLowerCase().includes(needle)
    })
    const byName = (a, b) => fullName(a).localeCompare(fullName(b), undefined, { sensitivity: 'base' })
    const byTicket = (a, b) => String(a.ticket).localeCompare(String(b.ticket), undefined, { numeric: true })
    const sorters = {
      'name-asc': byName,
      'name-desc': (a, b) => byName(b, a),
      'last-asc': (a, b) => (a.lastName || '').localeCompare(b.lastName || '') || byName(a, b),
      ticket: byTicket,
      newest: (a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''),
    }
    return [...list].sort(sorters[sort])
  }, [P.participants, q, cat, sort])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE))
  const current = Math.min(page, pages - 1)
  const rows = filtered.slice(current * PAGE, current * PAGE + PAGE)
  const usedCats = useMemo(() => [...new Set([...P.categories, ...P.participants.map((p) => p.category).filter(Boolean)])], [P.categories, P.participants])

  if (!event) {
    return (
      <div>
        <PageHeader title="Participants" icon={Users} />
        <div className="rr-card">
          <EmptyState icon={Users} title="No active event" text="Create or select an event first, then add participants to it." action={<button className="rr-btn rr-btn-primary" onClick={() => navigate('/events', { state: { create: true } })}>Create Event</button>} />
        </div>
      </div>
    )
  }

  async function guardDelete(reason) {
    if (P.locked) return false
    if (state.settings.admin.protectParticipantDelete) return requirePin(store, reason)
    return true
  }

  async function deleteOne(p) {
    if (!(await guardDelete('Deleting participants is protected.'))) return
    if (!(await confirmDialog({ title: `Delete ${fullName(p)}?`, text: 'They will be removed from the eligible raffle pool. Past winner records are kept.', danger: true, confirmText: 'Delete' }))) return
    P.deleteParticipants([p.id])
    toastSuccess('Participant deleted')
  }

  async function deleteSelected() {
    if (!(await guardDelete('Deleting participants is protected.'))) return
    if (!(await confirmDialog({ title: `Delete ${selected.size} participant(s)?`, text: 'They will be removed from the eligible raffle pool.', danger: true, confirmText: 'Delete selected' }))) return
    P.deleteParticipants([...selected])
    setSelected(new Set())
    toastSuccess('Selected participants deleted')
  }

  async function clearAll() {
    if (!(await guardDelete('Clearing participants is protected.'))) return
    if (!(await confirmDialog({ title: 'Clear all participants?', html: `This removes <b>all ${P.participants.length}</b> participants from “${escapeHtml(event.name)}”. Winner records are kept. This cannot be undone.`, danger: true, confirmText: 'Clear all' }))) return
    P.clearParticipants()
    toastSuccess('All participants cleared')
  }

  async function assignCategory() {
    const res = await Swal.fire({
      title: `Assign category to ${selected.size} participant(s)`,
      input: 'select',
      inputOptions: Object.fromEntries(usedCats.map((c) => [c, c])),
      showCancelButton: true,
      confirmButtonText: 'Assign',
    })
    if (!res.isConfirmed) return
    selected.forEach((id) => P.updateParticipant(id, { category: res.value }))
    toastSuccess('Category assigned')
  }

  function fixDuplicateTickets() {
    const all = P.participants
    const seen = new Set()
    const toFix = []
    for (const p of [...all].sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''))) {
      const t = String(p.ticket).trim()
      if (seen.has(t)) toFix.push(p)
      else seen.add(t)
    }
    const fresh = generateTickets(all, toFix.length)
    toFix.forEach((p, i) => P.updateParticipant(p.id, { ticket: fresh[i] }))
    toastSuccess(`Reassigned ${toFix.length} duplicate ticket(s)`)
  }

  function exportList(kind) {
    const name = `${slugify(event.name)}-participants-${stamp()}`
    if (kind === 'csv') exportCSV(filtered, COLUMNS, `${name}.csv`)
    else exportJSON(filtered.map(({ id, firstName, lastName, ticket, category, department }) => ({ id, firstName, lastName, fullName: fullName({ firstName, lastName }), ticket, category, department })), `${name}.json`)
  }

  const toggle = (id) => setSelected((s) => {
    const n = new Set(s)
    n.has(id) ? n.delete(id) : n.add(id)
    return n
  })
  const toggleAll = (on) => setSelected((s) => {
    const n = new Set(s)
    rows.forEach((r) => (on ? n.add(r.id) : n.delete(r.id)))
    return n
  })

  return (
    <div>
      <PageHeader
        title="Participants"
        subtitle={`${P.participants.length} participant(s) in “${event.name}”`}
        icon={Users}
        actions={
          <>
            <button className="rr-btn rr-btn-primary" onClick={() => setEditing('new')} disabled={P.locked}>
              <UserPlus size={16} /> Add
            </button>
            <button className="rr-btn" onClick={() => setImporting(true)} disabled={P.locked}>
              <ListPlus size={16} /> Bulk add / Import
            </button>
            <button className="rr-btn" onClick={() => setTeams(true)} disabled={P.participants.length < 2}>
              <Shuffle size={16} /> Team Picker
            </button>
          </>
        }
      />

      {P.locked && (
        <div className="rr-card !rounded-2xl p-3 mb-4 flex items-center gap-2 text-sm border-primary/40" role="status">
          <Lock size={16} className="text-primary" /> A drawing is in progress — participant editing is locked until it finishes.
        </div>
      )}

      {(P.duplicateTickets.size > 0 || P.duplicateNames.size > 0) && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 mb-4 text-sm flex flex-wrap items-center gap-3" role="alert">
          <AlertTriangle size={16} className="text-amber-400" />
          <span className="flex-1 min-w-[200px]">
            {P.duplicateTickets.size > 0 && <>Duplicate ticket numbers: <b>{[...P.duplicateTickets.keys()].slice(0, 6).map((t) => `#${t}`).join(', ')}</b>. </>}
            {P.duplicateNames.size > 0 && <>Possible duplicate names: <b>{[...P.duplicateNames.values()].slice(0, 4).map((l) => fullName(l[0])).join(', ')}</b>.</>}
          </span>
          {P.duplicateTickets.size > 0 && (
            <button className="rr-btn rr-btn-sm" onClick={fixDuplicateTickets} disabled={P.locked}>
              <Wand2 size={14} /> Reassign duplicate tickets
            </button>
          )}
        </div>
      )}

      <div className="rr-card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 p-4 border-b border-line">
          <div className="relative flex-1 min-w-[180px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="rr-input !pl-9" placeholder="Search name, ticket, department…" value={q} onChange={(e) => { setQ(e.target.value); setPage(0) }} aria-label="Search participants" />
          </div>
          <select className="rr-input !w-auto" value={cat} onChange={(e) => { setCat(e.target.value); setPage(0) }} aria-label="Filter by category">
            <option value="">All categories</option>
            {usedCats.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select className="rr-input !w-auto" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort participants">
            <option value="name-asc">Name A → Z</option>
            <option value="name-desc">Name Z → A</option>
            <option value="last-asc">Last name A → Z</option>
            <option value="ticket">Ticket number</option>
            <option value="newest">Newest first</option>
          </select>
          <button className="rr-btn rr-btn-sm" onClick={() => setCatsOpen(true)}>
            <Tags size={14} /> Categories
          </button>
          <button className="rr-btn rr-btn-sm" onClick={() => exportList('csv')} disabled={!filtered.length}>
            <Download size={14} /> CSV
          </button>
          <button className="rr-btn rr-btn-sm" onClick={() => exportList('json')} disabled={!filtered.length}>
            <Download size={14} /> JSON
          </button>
          <button className="rr-btn rr-btn-sm hover:!bg-red-500/20" onClick={clearAll} disabled={!P.participants.length || P.locked}>
            <Trash2 size={14} className="text-red-400" /> Clear all
          </button>
        </div>

        {selected.size > 0 && (
          <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 bg-primary/10 border-b border-line text-sm">
            <b>{selected.size} selected</b>
            <button className="rr-btn rr-btn-sm" onClick={assignCategory} disabled={P.locked}>
              <Tags size={14} /> Assign category
            </button>
            <button className="rr-btn rr-btn-sm rr-btn-danger" onClick={deleteSelected} disabled={P.locked}>
              <Trash2 size={14} /> Delete selected
            </button>
            <button className="rr-btn rr-btn-sm rr-btn-ghost" onClick={() => setSelected(new Set())}>
              Clear selection
            </button>
          </div>
        )}

        {P.participants.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No participants yet"
            text="Add people one by one, paste a list from Excel, or import a CSV / Excel file."
            action={
              <>
                <button className="rr-btn rr-btn-primary" onClick={() => setEditing('new')}>
                  <UserPlus size={16} /> Add participant
                </button>
                <button className="rr-btn" onClick={() => setImporting(true)}>
                  <ListPlus size={16} /> Import list
                </button>
              </>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState compact icon={Search} title="No matches" text="No participants match your search or filter." />
        ) : (
          <ParticipantTable rows={rows} selected={selected} onToggle={toggle} onToggleAll={toggleAll} onEdit={(p) => setEditing(p)} onDelete={deleteOne} winnerIds={P.winnerIds} dupTickets={P.duplicateTickets} locked={P.locked} />
        )}

        {filtered.length > PAGE && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-line text-sm">
            <span className="text-muted">
              {current * PAGE + 1}–{Math.min(filtered.length, (current + 1) * PAGE)} of {filtered.length}
            </span>
            <div className="flex gap-1">
              <button className="rr-btn rr-btn-sm rr-btn-icon" disabled={current === 0} onClick={() => setPage(current - 1)} aria-label="Previous page">
                <ChevronLeft size={16} />
              </button>
              <button className="rr-btn rr-btn-sm rr-btn-icon" disabled={current >= pages - 1} onClick={() => setPage(current + 1)} aria-label="Next page">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      <ParticipantForm
        open={!!editing}
        participant={editing === 'new' ? null : editing}
        participants={P.participants}
        categories={usedCats}
        onClose={() => setEditing(null)}
        onSave={(data) => {
          if (editing === 'new') {
            P.addParticipants([data])
            toastSuccess('Participant added')
          } else {
            P.updateParticipant(editing.id, data)
            toastSuccess('Participant updated')
          }
          setEditing(null)
        }}
      />
      <ImportParticipants
        open={importing}
        onClose={() => setImporting(false)}
        existing={P.participants}
        categories={usedCats}
        onImport={(drafts, skipped) => {
          P.addParticipants(drafts)
          setImporting(false)
          toastSuccess(`Imported ${drafts.length} participant(s)${skipped ? ` · skipped ${skipped} duplicate(s)` : ''}`)
        }}
      />
      <TeamPicker open={teams} onClose={() => setTeams(false)} participants={P.participants} eventName={event.name} />

      <Modal open={catsOpen} onClose={() => setCatsOpen(false)} title="Participant Categories" size="sm">
        <form
          className="flex gap-2 mb-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (newCat.trim()) {
              P.addCategory(newCat)
              setNewCat('')
            }
          }}
        >
          <input className="rr-input" placeholder="New category (e.g. Alumni)" value={newCat} onChange={(e) => setNewCat(e.target.value)} aria-label="New category name" maxLength={40} />
          <button className="rr-btn rr-btn-primary" type="submit">
            <Plus size={16} />
          </button>
        </form>
        <ul className="space-y-2">
          {P.categories.map((c) => {
            const n = P.participants.filter((p) => p.category === c).length
            return (
              <li key={c} className="flex items-center justify-between rounded-xl bg-surface-2 px-3 py-2 text-sm">
                <span>
                  {c} <span className="text-muted">· {n}</span>
                </span>
                <button className="rr-btn rr-btn-ghost rr-btn-icon !p-1" onClick={() => P.removeCategory(c)} aria-label={`Remove category ${c}`} data-tip="Remove from list (participants keep it)">
                  <X size={14} />
                </button>
              </li>
            )
          })}
        </ul>
      </Modal>
    </div>
  )
}
