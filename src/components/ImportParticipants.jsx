import { useMemo, useRef, useState } from 'react'
import { ClipboardPaste, FileSpreadsheet, ListPlus, Upload, AlertTriangle } from 'lucide-react'
import Modal from './ui/Modal.jsx'
import { parsePastedText, normalizeName } from '../utils/participants.js'
import { importSpreadsheet } from '../utils/importCSV.js'
import { toastError } from '../utils/notify.js'

const TABS = [
  { id: 'paste', label: 'Paste from Excel', icon: ClipboardPaste },
  { id: 'list', label: 'Multiple names', icon: ListPlus },
  { id: 'file', label: 'CSV / Excel file', icon: FileSpreadsheet },
]

/** Bulk add: paste, type a list, or import CSV / .xlsx — with a preview before importing. */
export default function ImportParticipants({ open, onClose, existing, categories, onImport }) {
  const [tab, setTab] = useState('paste')
  const [text, setText] = useState('')
  const [fileDrafts, setFileDrafts] = useState(null)
  const [fileName, setFileName] = useState('')
  const [busy, setBusy] = useState(false)
  const [category, setCategory] = useState('')
  const [skipDupTickets, setSkipDupTickets] = useState(true)
  const fileRef = useRef(null)

  const drafts = useMemo(() => {
    if (tab === 'file') return fileDrafts || []
    if (tab === 'list') return parsePastedText(text.split(/\r?\n/).map((l) => l.replace(/\t/g, ' ')).join('\n'))
    return parsePastedText(text)
  }, [tab, text, fileDrafts])

  const existingTickets = useMemo(() => new Set(existing.map((p) => String(p.ticket))), [existing])
  const existingNames = useMemo(() => new Set(existing.map((p) => normalizeName(`${p.firstName} ${p.lastName}`))), [existing])
  const analysis = useMemo(() => {
    const seen = new Set()
    let dupTickets = 0
    let dupNames = 0
    drafts.forEach((d) => {
      const t = String(d.ticket || '')
      if (t && (existingTickets.has(t) || seen.has(t))) dupTickets++
      if (t) seen.add(t)
      if (existingNames.has(normalizeName(`${d.firstName} ${d.lastName}`))) dupNames++
    })
    return { dupTickets, dupNames }
  }, [drafts, existingTickets, existingNames])

  async function handleFile(file) {
    if (!file) return
    setBusy(true)
    try {
      const rows = await importSpreadsheet(file)
      setFileDrafts(rows)
      setFileName(file.name)
      if (!rows.length) toastError('No participant rows found in that file.')
    } catch (e) {
      toastError(e.message || 'Could not read that file.')
    } finally {
      setBusy(false)
    }
  }

  function submit() {
    const seen = new Set(existingTickets)
    const out = []
    for (const d of drafts) {
      let ticket = String(d.ticket || '').trim()
      if (ticket && seen.has(ticket)) {
        if (skipDupTickets) continue
        ticket = '' // auto-generate a fresh number instead
      }
      if (ticket) seen.add(ticket)
      out.push({ ...d, ticket, category: category || d.category })
    }
    onImport(out, drafts.length - out.length)
    setText('')
    setFileDrafts(null)
    setFileName('')
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Multiple Participants"
      size="lg"
      footer={
        <>
          <span className="mr-auto text-sm text-muted self-center">{drafts.length} participant(s) ready</span>
          <button className="rr-btn rr-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="rr-btn rr-btn-primary" disabled={!drafts.length} onClick={submit}>
            <Upload size={16} /> Import {drafts.length || ''}
          </button>
        </>
      }
    >
      <div className="flex flex-wrap gap-2 mb-4" role="tablist">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`rr-btn rr-btn-sm ${tab === id ? '!bg-primary/25 !border-primary/60' : ''}`}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {tab === 'paste' && (
        <div>
          <p className="text-sm text-muted mb-2">
            Copy cells from Excel or Google Sheets and paste below. A header row like <code className="rr-chip">First Name · Last Name · Ticket · Category · Department</code> is detected automatically.
          </p>
          <textarea className="rr-input font-mono text-xs" rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={'First Name\tLast Name\tTicket\nAna\tReyes\t0001'} aria-label="Pasted spreadsheet data" />
        </div>
      )}
      {tab === 'list' && (
        <div>
          <p className="text-sm text-muted mb-2">One full name per line. Ticket numbers are generated automatically.</p>
          <textarea className="rr-input" rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={'Ana Reyes\nBen Lim\nCamille Cruz'} aria-label="List of names" />
        </div>
      )}
      {tab === 'file' && (
        <div
          className="rounded-2xl border-2 border-dashed border-line p-8 text-center"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            handleFile(e.dataTransfer.files?.[0])
          }}
        >
          <FileSpreadsheet className="mx-auto text-primary mb-2" size={32} />
          <p className="text-sm">{fileName ? `Loaded ${fileName}` : 'Drop a .csv or .xlsx file here'}</p>
          <p className="text-xs text-muted mt-1">Max 5 MB · first sheet is used · processed entirely in your browser</p>
          <button className="rr-btn rr-btn-sm mt-4" disabled={busy} onClick={() => fileRef.current?.click()}>
            {busy ? 'Reading…' : 'Choose file'}
          </button>
          <input ref={fileRef} type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="hidden" onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = '' }} />
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4 mt-5">
        <div>
          <label className="rr-label" htmlFor="imp-cat">
            Assign category to all (optional)
          </label>
          <select id="imp-cat" className="rr-input" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Keep category from data</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 text-sm mt-6">
          <input type="checkbox" checked={skipDupTickets} onChange={(e) => setSkipDupTickets(e.target.checked)} className="accent-[var(--rr-primary)] w-4 h-4" />
          Skip rows whose ticket number already exists (otherwise assign a new number)
        </label>
      </div>

      {(analysis.dupTickets > 0 || analysis.dupNames > 0) && (
        <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm flex gap-2">
          <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
          <span>
            {analysis.dupTickets > 0 && <>{analysis.dupTickets} duplicate ticket number(s). </>}
            {analysis.dupNames > 0 && <>{analysis.dupNames} name(s) already exist in this event.</>}
          </span>
        </div>
      )}

      {drafts.length > 0 && (
        <div className="mt-4 max-h-64 overflow-auto rounded-xl border border-line">
          <table className="rr-table text-xs">
            <thead>
              <tr>
                <th>#</th>
                <th>First</th>
                <th>Last</th>
                <th>Ticket</th>
                <th>Category</th>
                <th>Department</th>
              </tr>
            </thead>
            <tbody>
              {drafts.slice(0, 100).map((d, i) => (
                <tr key={i}>
                  <td className="text-muted">{i + 1}</td>
                  <td>{d.firstName}</td>
                  <td>{d.lastName}</td>
                  <td>{d.ticket || <span className="text-muted">auto</span>}</td>
                  <td>{category || d.category}</td>
                  <td>{d.department}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {drafts.length > 100 && <p className="text-xs text-muted p-2">…and {drafts.length - 100} more</p>}
        </div>
      )}
    </Modal>
  )
}
