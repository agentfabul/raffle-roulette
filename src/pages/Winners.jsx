import { useMemo, useState } from 'react'
import { Trophy, Search, Download, Printer, Trash2, RotateCcw, CheckCircle2, Circle } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import Avatar from '../components/ui/Avatar.jsx'
import Toggle from '../components/ui/Toggle.jsx'
import { useStore } from '../store/StoreContext.jsx'
import { eligibleParticipants, modeLabel, eventStats } from '../utils/raffleLogic.js'
import { pickWinners } from '../utils/randomPicker.js'
import { fullName } from '../utils/participants.js'
import { formatDate, formatTime } from '../utils/format.js'
import { exportCSV } from '../utils/exportCSV.js'
import { printReport } from '../utils/print.js'
import { slugify, stamp } from '../utils/download.js'
import { confirmDialog, toastSuccess, Swal } from '../utils/notify.js'
import { requirePin } from '../utils/admin.js'
import { escapeHtml } from '../utils/escape.js'

export default function Winners() {
  const store = useStore()
  const { state, actions } = store
  const [q, setQ] = useState('')
  const [scope, setScope] = useState('active') // active | all
  const [claim, setClaim] = useState('') // '' | claimed | unclaimed

  const eventName = (id) => state.events.find((e) => e.id === id)?.name || 'Deleted event'
  const rows = useMemo(() => {
    const needle = q.toLowerCase().trim()
    return state.winners
      .filter((w) => scope === 'all' || w.eventId === state.activeEventId)
      .filter((w) => (claim === 'claimed' ? w.claimed : claim === 'unclaimed' ? !w.claimed : true))
      .filter((w) => !needle || `${w.name} ${w.ticket} ${w.prizeName} ${eventName(w.eventId)}`.toLowerCase().includes(needle))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.winners, state.events, q, scope, claim, state.activeEventId])

  const columns = [
    { label: 'Winner Name', value: (w) => w.name },
    { label: 'Ticket Number', value: (w) => w.ticket },
    { label: 'Prize', value: (w) => w.prizeName || '—' },
    { label: 'Event', value: (w) => eventName(w.eventId) },
    { label: 'Date', value: (w) => formatDate(w.createdAt) },
    { label: 'Time', value: (w) => formatTime(w.createdAt) },
    { label: 'Claimed', value: (w) => (w.claimed ? 'Yes' : 'No') },
  ]

  async function remove(w) {
    if (!(await confirmDialog({ title: `Delete winner record for ${w.name}?`, text: 'The prize becomes available again. History keeps a “removed” entry.', danger: true, confirmText: 'Delete record' }))) return
    actions.deleteWinner(w.id, 'removed')
    toastSuccess('Winner record deleted')
  }

  async function redraw(w) {
    if (!(await requirePin(store, 'Redrawing a winner is protected.'))) return
    const ok = await confirmDialog({ title: `Redraw ${w.name}’s prize?`, text: `Their record is voided and a new winner is drawn for “${w.prizeName || 'this slot'}” using the current eligibility rules.`, confirmText: 'Redraw', icon: 'question' })
    if (!ok) return
    const remainingWinners = state.winners.filter((x) => x.id !== w.id)
    const pool = eligibleParticipants({ participants: state.participants, winners: remainingWinners, eventId: w.eventId, settings: state.settings.raffle }).filter((p) => p.id !== w.participantId)
    if (!pool.length) {
      await Swal.fire({ icon: 'warning', title: 'Nobody eligible', text: 'There are no other eligible participants to redraw from.' })
      return
    }
    const [pick] = pickWinners(pool, 1)
    const prize = state.prizes.find((p) => p.id === w.prizeId) || null
    actions.deleteWinner(w.id, 'redrawn')
    actions.recordWinners(w.eventId, [{ participant: pick, name: fullName(pick), ticket: pick.ticket, prize, mode: 'redraw' }])
    await Swal.fire({ icon: 'success', title: fullName(pick), html: `Ticket <b>#${escapeHtml(pick.ticket)}</b> wins <b>${escapeHtml(w.prizeName || 'the redraw')}</b>`, confirmButtonText: 'Great!' })
  }

  const active = state.events.find((e) => e.id === state.activeEventId)
  const stats = active ? eventStats({ eventId: active.id, ...state }) : null

  return (
    <div>
      <PageHeader
        title="Winners"
        subtitle="Every winner, their prize and claim status."
        icon={Trophy}
        actions={
          <>
            <button className="rr-btn" disabled={!rows.length} onClick={() => exportCSV(rows, columns, `winners-${slugify(scope === 'all' ? 'all-events' : active?.name)}-${stamp()}.csv`)}>
              <Download size={16} /> Export CSV
            </button>
            <button
              className="rr-btn"
              disabled={!rows.length}
              onClick={() =>
                printReport({
                  title: scope === 'all' ? 'Winners — All Events' : `Winners — ${active?.name}`,
                  subtitle: `${rows.length} winner(s)`,
                  columns,
                  rows,
                  stats: stats && scope === 'active' ? [
                    { label: 'Participants', value: stats.participants },
                    { label: 'Winners', value: stats.winners },
                    { label: 'Claimed', value: stats.claimed },
                    { label: 'Unclaimed', value: stats.unclaimed },
                  ] : [],
                })
              }
            >
              <Printer size={16} /> Print list
            </button>
          </>
        }
      />

      <div className="rr-card overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 p-4 border-b border-line">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="rr-input !pl-9" placeholder="Search winner, ticket, prize, event…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search winners" />
          </div>
          <select className="rr-input !w-auto" value={scope} onChange={(e) => setScope(e.target.value)} aria-label="Event scope">
            <option value="active">Active event</option>
            <option value="all">All events</option>
          </select>
          <select className="rr-input !w-auto" value={claim} onChange={(e) => setClaim(e.target.value)} aria-label="Claim status">
            <option value="">Any status</option>
            <option value="claimed">Claimed</option>
            <option value="unclaimed">Unclaimed</option>
          </select>
          <div className="min-w-[260px]">
            <Toggle label="Exclude previous winners from future draws" checked={state.settings.raffle.preventDuplicateWinners} onChange={(v) => actions.updateSettings('raffle', { preventDuplicateWinners: v })} />
          </div>
        </div>
        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="rr-table">
              <thead>
                <tr>
                  <th>Winner</th>
                  <th>Ticket</th>
                  <th>Prize</th>
                  <th className="hidden md:table-cell">Event</th>
                  <th className="hidden sm:table-cell">Date · Time</th>
                  <th className="hidden lg:table-cell">Mode</th>
                  <th>Claimed</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((w) => (
                  <tr key={w.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar person={{ firstName: w.name }} photoId={w.photoId} size={34} />
                        <span className="font-medium">{w.name}</span>
                      </div>
                    </td>
                    <td className="font-mono">#{w.ticket}</td>
                    <td>{w.prizeName || <span className="text-muted">—</span>}</td>
                    <td className="hidden md:table-cell text-muted">{eventName(w.eventId)}</td>
                    <td className="hidden sm:table-cell text-muted whitespace-nowrap">
                      {formatDate(w.createdAt)} · {formatTime(w.createdAt)}
                    </td>
                    <td className="hidden lg:table-cell text-muted">{w.mode === 'redraw' ? 'Redraw' : modeLabel(w.mode)}</td>
                    <td>
                      <button className={`rr-btn rr-btn-sm ${w.claimed ? '!text-emerald-400' : ''}`} onClick={() => actions.setClaimed(w.id, !w.claimed)} aria-pressed={w.claimed} aria-label={`${w.claimed ? 'Mark unclaimed' : 'Mark claimed'}: ${w.name}`}>
                        {w.claimed ? <CheckCircle2 size={14} /> : <Circle size={14} />} {w.claimed ? 'Claimed' : 'Unclaimed'}
                      </button>
                    </td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <button className="rr-btn rr-btn-ghost rr-btn-icon !p-1.5" onClick={() => redraw(w)} aria-label={`Redraw ${w.name}`} data-tip="Redraw">
                          <RotateCcw size={15} />
                        </button>
                        <button className="rr-btn rr-btn-ghost rr-btn-icon !p-1.5" onClick={() => remove(w)} aria-label={`Delete winner ${w.name}`} data-tip="Delete record">
                          <Trash2 size={15} className="text-red-400" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={Trophy} title={q || claim ? 'No winners match' : 'No winners yet'} text={q || claim ? 'Try a different search or filter.' : 'Run a drawing from the Raffle Machine and winners will appear here.'} />
        )}
      </div>
    </div>
  )
}
