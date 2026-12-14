import { useState } from 'react'
import { motion } from 'framer-motion'
import { Shuffle, Download, Printer } from 'lucide-react'
import Modal from './ui/Modal.jsx'
import { makeTeams } from '../utils/randomPicker.js'
import { fullName } from '../utils/participants.js'
import { exportCSV } from '../utils/exportCSV.js'
import { printReport } from '../utils/print.js'

/** Randomly split participants into N balanced teams (Web Crypto shuffle). */
export default function TeamPicker({ open, onClose, participants, eventName }) {
  const [count, setCount] = useState(4)
  const [teams, setTeams] = useState(null)
  const max = Math.max(1, participants.length)

  const rows = teams ? teams.flatMap((t, i) => t.map((p) => ({ team: `Team ${i + 1}`, name: fullName(p), ticket: p.ticket, category: p.category }))) : []

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Team Picker"
      size="lg"
      footer={
        teams && (
          <>
            <button className="rr-btn" onClick={() => exportCSV(rows, [{ key: 'team', label: 'Team' }, { key: 'name', label: 'Name' }, { key: 'ticket', label: 'Ticket' }, { key: 'category', label: 'Category' }], 'teams.csv')}>
              <Download size={16} /> Export CSV
            </button>
            <button className="rr-btn" onClick={() => printReport({ title: `${eventName} — Teams`, columns: [{ label: 'Team', value: (r) => r.team }, { label: 'Name', value: (r) => r.name }, { label: 'Ticket', value: (r) => r.ticket }], rows })}>
              <Printer size={16} /> Print
            </button>
          </>
        )
      }
    >
      <div className="flex flex-wrap items-end gap-3 mb-5">
        <div>
          <label className="rr-label" htmlFor="team-count">
            Number of teams
          </label>
          <input id="team-count" type="number" min={2} max={max} className="rr-input w-32" value={count} onChange={(e) => setCount(Math.max(1, Math.min(max, Number(e.target.value) || 1)))} />
        </div>
        <button className="rr-btn rr-btn-primary" disabled={participants.length < 2} onClick={() => setTeams(makeTeams(participants, count))}>
          <Shuffle size={16} /> {teams ? 'Shuffle again' : 'Make teams'}
        </button>
        <span className="text-sm text-muted">{participants.length} participants</span>
      </div>
      {teams ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {teams.map((t, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: i * 0.06 }} className="rounded-2xl border border-line bg-surface p-4">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-display font-bold theme-text">Team {i + 1}</h3>
                <span className="rr-chip">{t.length}</span>
              </div>
              <ul className="text-sm space-y-1">
                {t.map((p) => (
                  <li key={p.id} className="flex justify-between gap-2">
                    <span className="truncate">{fullName(p)}</span>
                    <span className="text-muted text-xs">#{p.ticket}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted">Choose how many teams you need and press “Make teams”. Teams are balanced and shuffled with a cryptographically secure random generator.</p>
      )}
    </Modal>
  )
}
