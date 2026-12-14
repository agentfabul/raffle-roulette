import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Gift, Plus, Pencil, Trash2, ArrowUp, ArrowDown, ChevronDown, CheckCircle2, Circle, UserPlus, Save, Crown } from 'lucide-react'
import Modal from './ui/Modal.jsx'
import Field from './ui/Field.jsx'
import ImageUpload from './ui/ImageUpload.jsx'
import MediaImage from './ui/MediaImage.jsx'
import EmptyState from './ui/EmptyState.jsx'
import { useMediaSession } from '../hooks/useMediaSession.js'
import { prizeRemaining, prizeLabel } from '../utils/raffleLogic.js'
import { confirmDialog, toastSuccess, Swal } from '../utils/notify.js'

const TIERS = ['Grand Prize', 'First Prize', 'Second Prize', 'Third Prize', 'Special Prize', 'Consolation Prize']

function PrizeForm({ open, prize, onClose, onSave }) {
  const [d, setD] = useState(null)
  const [err, setErr] = useState({})
  const media = useMediaSession()
  const [lastOpen, setLastOpen] = useState(false)
  if (open !== lastOpen) {
    setLastOpen(open)
    if (open) {
      setD(prize ? { ...prize } : { tier: '', name: '', description: '', quantity: 1, imageId: null })
      setErr({})
    }
  }
  if (!d) return null
  const set = (p) => setD((x) => ({ ...x, ...p }))
  const cancel = () => {
    media.discard()
    onClose()
  }
  function submit(e) {
    e?.preventDefault()
    const errors = {}
    if (!d.name.trim()) errors.name = 'Prize name is required.'
    const q = Number(d.quantity)
    if (!Number.isInteger(q) || q < 1 || q > 10000) errors.quantity = 'Quantity must be a whole number from 1 to 10,000.'
    setErr(errors)
    if (Object.keys(errors).length) return
    media.commit([prize?.imageId], [d.imageId])
    onSave({ ...d, name: d.name.trim(), tier: d.tier.trim(), quantity: q })
  }
  return (
    <Modal
      open={open}
      onClose={cancel}
      title={prize ? 'Edit Prize' : 'Add Prize'}
      footer={
        <>
          <button className="rr-btn rr-btn-ghost" onClick={cancel}>
            Cancel
          </button>
          <button className="rr-btn rr-btn-primary" onClick={submit}>
            <Save size={16} /> Save prize
          </button>
        </>
      }
    >
      <form onSubmit={submit} className="grid sm:grid-cols-[220px_1fr] gap-5" noValidate>
        <ImageUpload autoDelete={false} label="Prize image" value={d.imageId} onChange={(id) => set({ imageId: media.track(id) })} aspect="aspect-square" maxSize={720} />
        <div className="space-y-4">
          <Field label="Tier / title" htmlFor="pz-tier" hint="e.g. Grand Prize, Consolation Prize">
            <input id="pz-tier" className="rr-input" list="pz-tiers" value={d.tier} onChange={(e) => set({ tier: e.target.value })} maxLength={40} />
            <datalist id="pz-tiers">
              {TIERS.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </Field>
          <Field label="Prize name *" error={err.name} htmlFor="pz-name">
            <input id="pz-name" className="rr-input" value={d.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Smart TV" maxLength={80} />
          </Field>
          <Field label="Quantity *" error={err.quantity} htmlFor="pz-qty">
            <input id="pz-qty" type="number" min={1} max={10000} className="rr-input" value={d.quantity} onChange={(e) => set({ quantity: e.target.value })} />
          </Field>
          <Field label="Description" htmlFor="pz-desc">
            <textarea id="pz-desc" rows={2} className="rr-input" value={d.description} onChange={(e) => set({ description: e.target.value })} maxLength={240} />
          </Field>
        </div>
      </form>
    </Modal>
  )
}

/** Full prize management for one event: sequence, stock, claims, assignment. */
export default function PrizeManager({ eventId, prizes, winners, currentPrizeId, actions, addSignal }) {
  const [editing, setEditing] = useState(null)
  const [expanded, setExpanded] = useState(null)
  const [lastSignal, setLastSignal] = useState(addSignal)
  if (addSignal !== lastSignal) {
    setLastSignal(addSignal)
    if (addSignal) setEditing('new')
  }

  const totalUnits = prizes.reduce((s, p) => s + Number(p.quantity || 0), 0)
  const awarded = winners.filter((w) => w.prizeId).length
  const claimed = winners.filter((w) => w.prizeId && w.claimed).length

  async function remove(p) {
    const n = winners.filter((w) => w.prizeId === p.id).length
    const ok = await confirmDialog({
      title: `Delete “${prizeLabel(p)}”?`,
      text: n ? `${n} winner record(s) will keep their name but lose this prize link.` : 'This cannot be undone.',
      danger: true,
      confirmText: 'Delete prize',
    })
    if (!ok) return
    actions.deletePrize(p.id)
    toastSuccess('Prize deleted')
  }

  async function assign(p) {
    if (prizeRemaining(p, winners) <= 0) {
      await Swal.fire({ icon: 'info', title: 'No stock left', text: 'Increase the quantity to assign this prize to another winner.' })
      return
    }
    const candidates = winners.filter((w) => w.prizeId !== p.id)
    if (!candidates.length) {
      await Swal.fire({ icon: 'info', title: 'No winners to assign', text: 'Draw winners first, then you can reassign prizes here.' })
      return
    }
    const res = await Swal.fire({
      title: `Assign ${prizeLabel(p)}`,
      text: 'Choose a winner. Their current prize (if any) is replaced.',
      input: 'select',
      inputOptions: Object.fromEntries(candidates.map((w) => [w.id, `${w.name} (#${w.ticket})${w.prizeName ? ` — currently: ${w.prizeName}` : ''}`])),
      showCancelButton: true,
      confirmButtonText: 'Assign',
    })
    if (!res.isConfirmed) return
    actions.assignPrize(res.value, p)
    toastSuccess('Prize assigned')
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          ['Prize types', prizes.length],
          ['Total units', totalUnits],
          ['Remaining', totalUnits - awarded < 0 ? 0 : prizes.reduce((s, p) => s + prizeRemaining(p, winners), 0)],
          ['Claimed', claimed],
          ['Unclaimed', awarded - claimed],
        ].map(([l, v]) => (
          <div key={l} className="rr-card p-4 text-center">
            <div className="text-2xl font-display font-bold theme-text">{v}</div>
            <div className="text-[11px] uppercase tracking-widest text-muted">{l}</div>
          </div>
        ))}
      </div>

      <div className="rr-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-line">
          <div>
            <h2 className="font-display font-semibold">Drawing sequence</h2>
            <p className="text-xs text-muted">Prizes are drawn top to bottom. After a prize runs out, the next one is drawn automatically.</p>
          </div>
          <button className="rr-btn rr-btn-primary" onClick={() => setEditing('new')}>
            <Plus size={16} /> Add Prize
          </button>
        </div>
        {prizes.length === 0 ? (
          <EmptyState icon={Gift} title="No prizes yet" text="Add prizes like a Grand Prize Smart TV or Consolation Gift Certificates. Drawing without prizes is also possible." action={<button className="rr-btn rr-btn-primary" onClick={() => setEditing('new')}><Plus size={16} /> Add first prize</button>} />
        ) : (
          <ol className="divide-y divide-line">
            <AnimatePresence initial={false}>
              {prizes.map((p, i) => {
                const pw = winners.filter((w) => w.prizeId === p.id)
                const rem = prizeRemaining(p, winners)
                const pct = p.quantity ? (pw.length / p.quantity) * 100 : 0
                const isCurrent = p.id === currentPrizeId
                const open = expanded === p.id
                return (
                  <motion.li key={p.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={isCurrent ? 'bg-primary/[0.07]' : ''}>
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 sm:gap-4 p-4">
                      <span className="grid place-items-center w-8 h-8 rounded-full bg-surface-2 font-bold text-sm shrink-0">{i + 1}</span>
                      <MediaImage id={p.imageId} className="w-14 h-14 rounded-xl object-cover border border-line shrink-0" fallback={<div className="w-14 h-14 rounded-xl grid place-items-center bg-gradient-to-br from-primary/40 to-secondary/40 shrink-0"><Gift size={22} /></div>} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {p.tier && <span className="text-xs uppercase tracking-wider text-primary font-semibold">{p.tier}</span>}
                          {isCurrent && (
                            <span className="rr-chip !bg-primary !text-on-primary !border-transparent">
                              <Crown size={11} /> Drawing next
                            </span>
                          )}
                          {rem === 0 && <span className="rr-chip">Completed</span>}
                        </div>
                        <div className="font-semibold truncate">{p.name}</div>
                        <div className="flex items-center gap-2 mt-1.5">
                          <div className="h-1.5 w-32 rounded-full bg-surface-2 overflow-hidden">
                            <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-xs text-muted">
                            {pw.length}/{p.quantity} awarded · {rem} left
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 ml-auto">
                        <button className="rr-btn rr-btn-ghost rr-btn-icon !p-1.5" disabled={i === 0} onClick={() => actions.movePrize(p.id, -1)} aria-label={`Move ${p.name} up`} data-tip="Move up">
                          <ArrowUp size={15} />
                        </button>
                        <button className="rr-btn rr-btn-ghost rr-btn-icon !p-1.5" disabled={i === prizes.length - 1} onClick={() => actions.movePrize(p.id, 1)} aria-label={`Move ${p.name} down`} data-tip="Move down">
                          <ArrowDown size={15} />
                        </button>
                        <button className="rr-btn rr-btn-ghost rr-btn-icon !p-1.5" onClick={() => assign(p)} aria-label={`Assign ${p.name} to a winner`} data-tip="Assign to winner">
                          <UserPlus size={15} />
                        </button>
                        <button className="rr-btn rr-btn-ghost rr-btn-icon !p-1.5" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`} data-tip="Edit">
                          <Pencil size={15} />
                        </button>
                        <button className="rr-btn rr-btn-ghost rr-btn-icon !p-1.5" onClick={() => remove(p)} aria-label={`Delete ${p.name}`} data-tip="Delete">
                          <Trash2 size={15} className="text-red-400" />
                        </button>
                        <button className="rr-btn rr-btn-ghost rr-btn-icon !p-1.5" onClick={() => setExpanded(open ? null : p.id)} aria-expanded={open} aria-label={`Show winners of ${p.name}`} data-tip="Winners">
                          <ChevronDown size={15} className={`transition ${open ? 'rotate-180' : ''}`} />
                        </button>
                      </div>
                    </div>
                    <AnimatePresence>
                      {open && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <div className="px-4 pb-4 sm:pl-[7.5rem]">
                            {p.description && <p className="text-sm text-muted mb-2">{p.description}</p>}
                            {pw.length ? (
                              <ul className="space-y-1.5">
                                {pw.map((w) => (
                                  <li key={w.id} className="flex items-center justify-between gap-3 rounded-xl bg-surface-2 px-3 py-2 text-sm">
                                    <span className="truncate">
                                      {w.name} <span className="text-muted">#{w.ticket}</span>
                                    </span>
                                    <button className={`rr-btn rr-btn-sm ${w.claimed ? '!text-emerald-400' : ''}`} onClick={() => actions.setClaimed(w.id, !w.claimed)} aria-pressed={w.claimed}>
                                      {w.claimed ? <CheckCircle2 size={14} /> : <Circle size={14} />} {w.claimed ? 'Claimed' : 'Mark claimed'}
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-sm text-muted">No winners for this prize yet.</p>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ol>
        )}
      </div>

      <PrizeForm
        open={!!editing}
        prize={editing === 'new' ? null : editing}
        onClose={() => setEditing(null)}
        onSave={(data) => {
          if (editing === 'new') {
            actions.addPrize(eventId, data)
            toastSuccess('Prize added')
          } else {
            actions.updatePrize(editing.id, data)
            toastSuccess('Prize updated')
          }
          setEditing(null)
        }}
      />
    </div>
  )
}
