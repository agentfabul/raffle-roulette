import { useEffect, useState } from 'react'
import { Save, Palette, BookmarkPlus } from 'lucide-react'
import Modal from './ui/Modal.jsx'
import Field from './ui/Field.jsx'
import ImageUpload from './ui/ImageUpload.jsx'
import ThemeSelector from './ThemeSelector.jsx'
import { DECORATIONS, getPreset } from '../theme/themes.js'
import { useTheme } from '../theme/ThemeContext.jsx'
import { useStore } from '../store/StoreContext.jsx'
import { promptDialog, toastSuccess, confirmDialog } from '../utils/notify.js'
import { useMediaSession } from '../hooks/useMediaSession.js'

const COLOR_FIELDS = [
  ['primary', 'Primary'],
  ['secondary', 'Secondary'],
  ['accent', 'Accent'],
  ['background', 'Background'],
]

/** Create / edit an event. The whole app live-previews the theme while editing. */
export default function EventForm({ open, event, onClose, onSave }) {
  const { state, actions } = useStore()
  const { setPreview } = useTheme()
  const [draft, setDraft] = useState(null)
  const [errors, setErrors] = useState({})
  const media = useMediaSession()

  useEffect(() => {
    if (open) {
      setDraft(
        event
          ? structuredClone(event)
          : {
              name: '',
              description: '',
              date: new Date().toISOString().slice(0, 10),
              time: '18:00',
              location: '',
              logoId: null,
              backgroundId: null,
              themeId: 'gold',
              colors: { ...getPreset('gold').colors },
              decorations: [...getPreset('gold').decorations],
              welcomeMessage: 'Welcome! Get your tickets ready — the draw is about to begin.',
            },
      )
      setErrors({})
    }
  }, [open, event])

  // Live theme preview while the form is open.
  useEffect(() => {
    if (open && draft) setPreview(draft)
  }, [open, draft, setPreview])
  useEffect(() => {
    if (!open) setPreview(null)
    return () => setPreview(null)
  }, [open, setPreview])

  function cancel() {
    media.discard()
    onClose()
  }

  if (!draft) return null
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }))

  function selectTheme(t) {
    set({ themeId: t.id, colors: { ...t.colors }, decorations: [...(t.decorations || [])], ...(t.backgroundId ? { backgroundId: t.backgroundId } : {}) })
  }

  function toggleDeco(id) {
    set({ decorations: draft.decorations.includes(id) ? draft.decorations.filter((d) => d !== id) : [...draft.decorations, id] })
  }

  async function savePreset() {
    const name = await promptDialog({ title: 'Save theme preset', text: 'Reuse these colours and decorations for future events.', placeholder: 'Preset name', validator: (v) => (!v?.trim() ? 'Enter a name' : null) })
    if (!name) return
    const t = actions.saveCustomTheme({ name: name.trim(), description: 'Custom preset', colors: { ...draft.colors }, decorations: [...draft.decorations], backgroundId: null })
    set({ themeId: t.id })
    toastSuccess('Theme preset saved')
  }

  async function deletePreset(t) {
    if (!(await confirmDialog({ title: `Delete preset “${t.name}”?`, text: 'Events using it keep their current colours.', danger: true, confirmText: 'Delete' }))) return
    actions.deleteCustomTheme(t.id)
  }

  function submit(e) {
    e?.preventDefault()
    const errs = {}
    if (!draft.name.trim()) errs.name = 'Event name is required.'
    if (draft.name.length > 80) errs.name = 'Keep the name under 80 characters.'
    if (!draft.date) errs.date = 'Choose a date.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    media.commit([event?.logoId, event?.backgroundId], [draft.logoId, draft.backgroundId])
    onSave({ ...draft, name: draft.name.trim() })
  }

  return (
    <Modal
      open={open}
      onClose={cancel}
      title={event ? 'Edit Event' : 'Create Event'}
      size="lg"
      footer={
        <>
          <button className="rr-btn rr-btn-ghost" onClick={cancel}>
            Cancel
          </button>
          <button className="rr-btn rr-btn-primary" onClick={submit}>
            <Save size={16} /> {event ? 'Save changes' : 'Create event'}
          </button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-6" noValidate>
        <section className="grid sm:grid-cols-2 gap-4">
          <Field label="Event name *" error={errors.name} htmlFor="ev-name" className="sm:col-span-2">
            <input id="ev-name" className="rr-input" value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Christmas Party 2026" maxLength={80} />
          </Field>
          <Field label="Description" htmlFor="ev-desc" className="sm:col-span-2">
            <textarea id="ev-desc" rows={2} className="rr-input" value={draft.description} onChange={(e) => set({ description: e.target.value })} placeholder="Short description shown on the stage" />
          </Field>
          <Field label="Date *" error={errors.date} htmlFor="ev-date">
            <input id="ev-date" type="date" className="rr-input" value={draft.date} onChange={(e) => set({ date: e.target.value })} />
          </Field>
          <Field label="Start time" htmlFor="ev-time" hint="Used for the welcome-screen countdown">
            <input id="ev-time" type="time" className="rr-input" value={draft.time || ''} onChange={(e) => set({ time: e.target.value })} />
          </Field>
          <Field label="Location" htmlFor="ev-loc" className="sm:col-span-2">
            <input id="ev-loc" className="rr-input" value={draft.location} onChange={(e) => set({ location: e.target.value })} placeholder="Venue" />
          </Field>
          <Field label="Welcome message" htmlFor="ev-welcome" className="sm:col-span-2">
            <textarea id="ev-welcome" rows={2} className="rr-input" value={draft.welcomeMessage} onChange={(e) => set({ welcomeMessage: e.target.value })} />
          </Field>
        </section>

        <section className="grid sm:grid-cols-2 gap-4">
          <ImageUpload autoDelete={false} label="Event logo" value={draft.logoId} onChange={(id) => set({ logoId: media.track(id) })} maxSize={512} aspect="aspect-square max-w-[180px]" />
          <ImageUpload autoDelete={false} label="Event background" value={draft.backgroundId} onChange={(id) => set({ backgroundId: media.track(id) })} maxSize={1920} />
        </section>

        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-semibold flex items-center gap-2">
              <Palette size={18} className="text-primary" /> Theme
            </h3>
            <button type="button" className="rr-btn rr-btn-sm" onClick={savePreset}>
              <BookmarkPlus size={14} /> Save as preset
            </button>
          </div>
          <p className="text-xs text-muted mb-3">The whole app previews the theme while you edit.</p>
          <ThemeSelector value={draft.themeId} customThemes={state.customThemes} onSelect={selectTheme} onDeleteCustom={deletePreset} />
        </section>

        <section>
          <span className="rr-label">Custom colours</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {COLOR_FIELDS.map(([key, label]) => (
              <label key={key} className="flex items-center gap-3 rounded-2xl border border-line p-2.5 bg-surface">
                <input type="color" value={draft.colors[key]} onChange={(e) => set({ colors: { ...draft.colors, [key]: e.target.value } })} className="w-10 h-10 shrink-0" aria-label={`${label} colour`} />
                <span className="text-sm">
                  {label}
                  <span className="block text-[11px] text-muted uppercase">{draft.colors[key]}</span>
                </span>
              </label>
            ))}
          </div>
        </section>

        <section>
          <span className="rr-label">Decorations</span>
          <div className="flex flex-wrap gap-2">
            {DECORATIONS.map((d) => {
              const on = draft.decorations.includes(d.id)
              return (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleDeco(d.id)}
                  className={`rr-btn rr-btn-sm ${on ? '!bg-primary/25 !border-primary/60' : ''}`}
                >
                  {d.label}
                </button>
              )
            })}
          </div>
        </section>
      </form>
    </Modal>
  )
}
