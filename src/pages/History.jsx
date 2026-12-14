import { useMemo, useState } from 'react'
import { History as HistoryIcon, Search, Download, Printer, Trash2, FileJson } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import { useStore } from '../store/StoreContext.jsx'
import { DRAW_MODES, eventStats, modeLabel } from '../utils/raffleLogic.js'
import { formatDate, formatTime } from '../utils/format.js'
import { exportCSV } from '../utils/exportCSV.js'
import { exportJSON } from '../utils/exportJSON.js'
import { printReport } from '../utils/print.js'
import { stamp } from '../utils/download.js'
import { confirmDialog, toastSuccess } from '../utils/notify.js'

const STATUS = { valid: 'Valid', redrawn: 'Redrawn', removed: 'Removed' }

export default function History() {
  const { state, actions } = useStore()
  const [q, setQ] = useState('')
  const [eventId, setEventId] = useState(state.activeEventId || '')
  const [mode, setMode] = useState('')
  const [status, setStatus] = useState('')
  const [selected, setSelected] = useState(new Set())

  const rows = useMemo(() => {
    const n = q.toLowerCase().trim()
    return state.history
      .filter((h) => !eventId || h.eventId === eventId)
      .filter((h) => !mode || h.mode === mode)
      .filter((h) => !status || h.status === status)
      .filter((h) => !n || `${h.winnerName} ${h.ticket} ${h.prizeName} ${h.eventName} ${h.drawNumber}`.toLowerCase().includes(n))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.drawNumber - a.drawNumber)
  }, [state.history, q, eventId, mode, status])

  const ev = state.events.find((e) => e.id === eventId)
  const stats = ev ? eventStats({ eventId: ev.id, ...state }) : null
  const statList = stats
    ? [
        ['Total Participants', stats.participants],
        ['Total Drawings', stats.drawings],
        ['Total Winners', stats.winners],
        ['Total Prizes', stats.prizeUnits],
        ['Claimed Prizes', stats.claimed],
        ['Unclaimed Prizes', stats.unclaimed],
      ]
    : [
        ['Events', state.events.length],
        ['Total Drawings', state.history.length],
        ['Total Winners', state.winners.length],
        ['Total Prizes', state.prizes.reduce((s, p) => s + Number(p.quantity || 0), 0)],
        ['Claimed Prizes', state.winners.filter((w) => w.claimed).length],
        ['Unclaimed Prizes', state.winners.filter((w) => w.prizeId && !w.claimed).length],
      ]

  const columns = [
    { label: 'Drawing #', value: (h) => h.drawNumber },
    { label: 'Event Name', value: (h) => h.eventName },
    { label: 'Winner', value: (h) => h.winnerName },
    { label: 'Ticket', value: (h) => h.ticket },
    { label: 'Prize', value: (h) => h.prizeName || '—' },
    { label: 'Date', value: (h) => formatDate(h.createdAt) },
    { label: 'Time', value: (h) => formatTime(h.createdAt) },
    { label: 'Drawing Mode', value: (h) => (h.mode === 'redraw' ? 'Redraw' : modeLabel(h.mode)) },
    { label: 'Status', value: (h) => STATUS[h.status] || h.status },
  ]

  async function deleteSel() {
    if (!(await confirmDialog({ title: `Delete ${selected.size} history record(s)?`, text: 'Winner records are not affected.', danger: true, confirmText: 'Delete' }))) return
    actions.deleteHistory([...selected])
    setSelected(new Set())
    toastSuccess('History records deleted')
  }

  const allOn = rows.length > 0 && rows.every((r) => selected.has(r.id))
  return (
    <div>
      <PageHeader
        title="Raffle History"
        subtitle="Every completed drawing, kept locally in this browser."
        icon={HistoryIcon}
        actions={
          <>
            <button className="rr-btn" disabled={!rows.length} onClick={() => exportCSV(rows, columns, `raffle-history-${stamp()}.csv`)}>
              <Download size={16} /> CSV
            </button>
            <button className="rr-btn" disabled={!rows.length} onClick={() => exportJSON(rows, `raffle-history-${stamp()}.json`)}>
              <FileJson size={16} /> JSON
            </button>
            <button className="rr-btn" onClick={() => printReport({ title: ev ? `Raffle Report — ${ev.name}` : 'Raffle Report — All Events', subtitle: ev ? `${formatDate(ev.date, { dateStyle: 'full' })}${ev.location ? ` · ${ev.location}` : ''}` : '', columns, rows, stats: statList.map(([label, value]) => ({ label, value })) })}>
              <Printer size={16} /> Print report
            </button>
          </>
        }
      />

      <section className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 mb-6" aria-label="Event statistics">
        {statList.map(([l, v]) => (
          <div key={l} className="rr-card p-4">
            <div className="text-2xl font-display font-bold theme-text">{v}</div>
            <div className="text-[11px] uppercase tracking-widest text-muted">{l}</div>
          </div>
        ))}
      </section>

      <div className="rr-card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 p-4 border-b border-line">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="rr-input !pl-9" placeholder="Search history…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search history" />
          </div>
          <select className="rr-input !w-auto" value={eventId} onChange={(e) => setEventId(e.target.value)} aria-label="Filter by event">
            <option value="">All events</option>
            {state.events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
          <select className="rr-input !w-auto" value={mode} onChange={(e) => setMode(e.target.value)} aria-label="Filter by mode">
            <option value="">All modes</option>
            {DRAW_MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
            <option value="redraw">Redraw</option>
          </select>
          <select className="rr-input !w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="">Any status</option>
            {Object.entries(STATUS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          {selected.size > 0 && (
            <button className="rr-btn rr-btn-sm rr-btn-danger" onClick={deleteSel}>
              <Trash2 size={14} /> Delete {selected.size}
            </button>
          )}
        </div>
        {rows.length ? (
          <div className="overflow-x-auto max-h-[65vh]">
            <table className="rr-table">
              <thead>
                <tr>
                  <th className="w-10">
                    <input type="checkbox" aria-label="Select all" checked={allOn} onChange={() => setSelected(allOn ? new Set() : new Set(rows.map((r) => r.id)))} className="accent-[var(--rr-primary)] w-4 h-4" />
                  </th>
                  <th>#</th>
                  <th>Winner</th>
                  <th>Prize</th>
                  <th className="hidden md:table-cell">Event</th>
                  <th className="hidden sm:table-cell">Date · Time</th>
                  <th className="hidden lg:table-cell">Mode</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((h) => (
                  <tr key={h.id} className={h.status !== 'valid' ? 'opacity-60' : ''}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Select drawing ${h.drawNumber}`}
                        checked={selected.has(h.id)}
                        onChange={() => setSelected((s) => { const n = new Set(s); n.has(h.id) ? n.delete(h.id) : n.add(h.id); return n })}
                        className="accent-[var(--rr-primary)] w-4 h-4"
                      />
                    </td>
                    <td className="font-mono font-semibold">{h.drawNumber}</td>
                    <td>
                      <div className="font-medium">{h.winnerName}</div>
                      <div className="text-xs text-muted">#{h.ticket}</div>
                    </td>
                    <td>{h.prizeName || <span className="text-muted">—</span>}</td>
                    <td className="hidden md:table-cell text-muted">{h.eventName}</td>
                    <td className="hidden sm:table-cell text-muted whitespace-nowrap">
                      {formatDate(h.createdAt)} · {formatTime(h.createdAt)}
                    </td>
                    <td className="hidden lg:table-cell text-muted">{h.mode === 'redraw' ? 'Redraw' : modeLabel(h.mode)}</td>
                    <td>
                      <span className={`rr-chip ${h.status === 'valid' ? '!text-emerald-400' : '!text-amber-400'}`}>{STATUS[h.status] || h.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={HistoryIcon} title="No drawings recorded" text="Completed drawings are logged here automatically." />
        )}
      </div>
    </div>
  )
}
