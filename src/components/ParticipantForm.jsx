import { useEffect, useState } from 'react'
import { Save, Wand2 } from 'lucide-react'
import Modal from './ui/Modal.jsx'
import Field from './ui/Field.jsx'
import ImageUpload from './ui/ImageUpload.jsx'
import { nextTicketNumber, normalizeName } from '../utils/participants.js'
import { confirmDialog } from '../utils/notify.js'
import { useMediaSession } from '../hooks/useMediaSession.js'

/** Add or edit a single participant with validation and duplicate checks. */
export default function ParticipantForm({ open, participant, participants, categories, onClose, onSave }) {
  const [d, setD] = useState(null)
  const [errors, setErrors] = useState({})
  const media = useMediaSession()

  useEffect(() => {
    if (!open) return
    setD(
      participant
        ? { ...participant }
        : { firstName: '', lastName: '', ticket: nextTicketNumber(participants), category: categories[0] || '', department: '', photoId: null },
    )
    setErrors({})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, participant])

  if (!d) return null
  const set = (patch) => setD((x) => ({ ...x, ...patch }))
  const others = participants.filter((p) => p.id !== participant?.id)

  async function submit(e) {
    e?.preventDefault()
    const errs = {}
    if (!d.firstName.trim() && !d.lastName.trim()) errs.firstName = 'Enter a first or last name.'
    const ticket = String(d.ticket || '').trim()
    if (!ticket) errs.ticket = 'Ticket number is required.'
    else if (others.some((p) => String(p.ticket).trim() === ticket)) errs.ticket = `Ticket ${ticket} is already used by another participant.`
    setErrors(errs)
    if (Object.keys(errs).length) return
    const name = normalizeName(`${d.firstName} ${d.lastName}`)
    const dup = others.find((p) => normalizeName(`${p.firstName} ${p.lastName}`) === name)
    if (dup && !(await confirmDialog({ title: 'Possible duplicate', text: `“${d.firstName} ${d.lastName}” already exists with ticket #${dup.ticket}. Save anyway?`, confirmText: 'Save anyway' }))) return
    media.commit([participant?.photoId], [d.photoId])
    onSave({ ...d, ticket, firstName: d.firstName.trim(), lastName: d.lastName.trim(), category: d.category.trim(), department: d.department.trim() })
  }

  function cancel() {
    media.discard()
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={cancel}
      title={participant ? 'Edit Participant' : 'Add Participant'}
      footer={
        <>
          <button className="rr-btn rr-btn-ghost" onClick={cancel}>
            Cancel
          </button>
          <button className="rr-btn rr-btn-primary" onClick={submit}>
            <Save size={16} /> Save
          </button>
        </>
      }
    >
      <form onSubmit={submit} className="grid sm:grid-cols-[auto_1fr] gap-6" noValidate>
        <ImageUpload autoDelete={false} label="Photo (optional)" round value={d.photoId} onChange={(id) => set({ photoId: media.track(id) })} maxSize={320} hint="Optional · stored locally" />
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="First name" error={errors.firstName} htmlFor="pf-first">
            <input id="pf-first" className="rr-input" value={d.firstName} onChange={(e) => set({ firstName: e.target.value })} maxLength={60} />
          </Field>
          <Field label="Last name" htmlFor="pf-last">
            <input id="pf-last" className="rr-input" value={d.lastName} onChange={(e) => set({ lastName: e.target.value })} maxLength={60} />
          </Field>
          <Field label="Ticket number" error={errors.ticket} htmlFor="pf-ticket">
            <div className="flex gap-2">
              <input id="pf-ticket" className="rr-input" value={d.ticket} onChange={(e) => set({ ticket: e.target.value })} maxLength={20} />
              <button type="button" className="rr-btn rr-btn-icon" onClick={() => set({ ticket: nextTicketNumber(others) })} aria-label="Generate next ticket number" data-tip="Auto number">
                <Wand2 size={16} />
              </button>
            </div>
          </Field>
          <Field label="Category" htmlFor="pf-cat" hint="Pick or type a new category">
            <input id="pf-cat" className="rr-input" list="pf-cats" value={d.category} onChange={(e) => set({ category: e.target.value })} maxLength={40} />
            <datalist id="pf-cats">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <Field label="Department" htmlFor="pf-dept" className="sm:col-span-2">
            <input id="pf-dept" className="rr-input" value={d.department} onChange={(e) => set({ department: e.target.value })} maxLength={60} />
          </Field>
        </div>
      </form>
    </Modal>
  )
}
