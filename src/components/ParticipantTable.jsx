import { Pencil, Trash2, Trophy, AlertTriangle } from 'lucide-react'
import { motion } from 'framer-motion'
import Avatar from './ui/Avatar.jsx'
import { fullName } from '../utils/participants.js'

/** Selectable participant table. Pure presentational: all actions come from props. */
export default function ParticipantTable({ rows, selected, onToggle, onToggleAll, onEdit, onDelete, winnerIds, dupTickets, locked }) {
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id))
  return (
    <>
      <MobileList {...{ rows, selected, onToggle, onToggleAll, onEdit, onDelete, winnerIds, dupTickets, locked, allSelected }} />
      <div className="hidden sm:block overflow-x-auto max-h-[65vh]">
      <table className="rr-table">
        <thead>
          <tr>
            <th className="w-10">
              <input type="checkbox" aria-label="Select all on this page" checked={allSelected} onChange={() => onToggleAll(!allSelected)} className="accent-[var(--rr-primary)] w-4 h-4" />
            </th>
            <th>Participant</th>
            <th>Ticket</th>
            <th className="hidden md:table-cell">Category</th>
            <th className="hidden lg:table-cell">Department</th>
            <th className="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => {
            const dup = dupTickets.has(String(p.ticket).trim())
            return (
              <tr key={p.id} className={selected.has(p.id) ? 'bg-primary/10' : ''}>
                <td>
                  <input type="checkbox" aria-label={`Select ${fullName(p)}`} checked={selected.has(p.id)} onChange={() => onToggle(p.id)} className="accent-[var(--rr-primary)] w-4 h-4" />
                </td>
                <td>
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar person={p} size={34} />
                    <div className="min-w-0">
                      <div className="font-medium truncate flex items-center gap-1.5">
                        {fullName(p)}
                        {winnerIds.has(p.id) && (
                          <span className="rr-chip !text-primary !border-primary/40 !py-0" title="Already won in this event">
                            <Trophy size={11} /> Winner
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted md:hidden">{p.category}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <span className={`font-mono text-sm ${dup ? 'text-amber-400' : ''}`}>
                    #{p.ticket}
                    {dup && <AlertTriangle size={12} className="inline ml-1" aria-label="Duplicate ticket" />}
                  </span>
                </td>
                <td className="hidden md:table-cell">{p.category ? <span className="rr-chip">{p.category}</span> : <span className="text-muted">—</span>}</td>
                <td className="hidden lg:table-cell text-muted">{p.department || '—'}</td>
                <td>
                  <div className="flex justify-end gap-1">
                    <button className="rr-btn rr-btn-ghost rr-btn-icon !p-1.5" onClick={() => onEdit(p)} disabled={locked} aria-label={`Edit ${fullName(p)}`} data-tip="Edit">
                      <Pencil size={15} />
                    </button>
                    <button className="rr-btn rr-btn-ghost rr-btn-icon !p-1.5" onClick={() => onDelete(p)} disabled={locked} aria-label={`Delete ${fullName(p)}`} data-tip="Delete">
                      <Trash2 size={15} className="text-red-400" />
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      </div>
    </>
  )
}

/** Phone layout: one tappable card per person. Tap the card to select; big edit/delete targets. */
function MobileList({ rows, selected, onToggle, onToggleAll, onEdit, onDelete, winnerIds, dupTickets, locked, allSelected }) {
  return (
    <div className="sm:hidden">
      <label className="flex items-center gap-3 px-4 py-3 text-sm text-muted border-b border-line min-h-11">
        <input type="checkbox" checked={allSelected} onChange={() => onToggleAll(!allSelected)} className="accent-[var(--rr-primary)] w-5 h-5" />
        Select all on this page
      </label>
      <ul className="divide-y divide-line/60">
        {rows.map((p) => {
          const isSel = selected.has(p.id)
          const dup = dupTickets.has(String(p.ticket).trim())
          return (
            <motion.li key={p.id} layout="position" whileTap={{ scale: 0.985 }} className={`flex items-center gap-3 pl-4 pr-2 py-2.5 transition-colors ${isSel ? 'bg-primary/10' : ''}`}>
              <label className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer min-h-11">
                <input type="checkbox" aria-label={`Select ${fullName(p)}`} checked={isSel} onChange={() => onToggle(p.id)} className="accent-[var(--rr-primary)] w-5 h-5 shrink-0" />
                <Avatar person={p} size={40} />
                <span className="min-w-0">
                  <span className="font-medium truncate flex items-center gap-1.5">
                    <span className="truncate">{fullName(p)}</span>
                    {winnerIds.has(p.id) && <Trophy size={13} className="text-primary shrink-0" aria-label="Already won" />}
                  </span>
                  <span className="text-xs text-muted flex items-center gap-2 truncate">
                    <span className={`font-mono ${dup ? 'text-amber-400' : 'text-fg/80'}`}>
                      #{p.ticket}
                      {dup && <AlertTriangle size={11} className="inline ml-0.5" aria-label="Duplicate ticket" />}
                    </span>
                    {p.category && <span className="truncate">· {p.category}</span>}
                  </span>
                </span>
              </label>
              <button className="rr-btn rr-btn-ghost rr-btn-icon" onClick={() => onEdit(p)} disabled={locked} aria-label={`Edit ${fullName(p)}`}>
                <Pencil size={17} />
              </button>
              <button className="rr-btn rr-btn-ghost rr-btn-icon" onClick={() => onDelete(p)} disabled={locked} aria-label={`Delete ${fullName(p)}`}>
                <Trash2 size={17} className="text-red-400" />
              </button>
            </motion.li>
          )
        })}
      </ul>
    </div>
  )
}
