import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Settings as SettingsIcon, Sun, Moon, Volume2, Upload, Trash2, Play, ShieldCheck, KeyRound, DatabaseBackup, Download, AlertTriangle, Sparkles, HardDrive, Sliders, BookOpen, SlidersHorizontal, Cookie, ScrollText } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader.jsx'
import Toggle from '../components/ui/Toggle.jsx'
import RaffleSettingsPanel from '../components/RaffleSettingsPanel.jsx'
import UserManual from '../components/UserManual.jsx'
import { gpcEnabled, setConsent, useConsent } from '../utils/consent.js'
import { formatDate } from '../utils/format.js'
import { useStore } from '../store/StoreContext.jsx'
import { SOUND_EFFECTS, sound } from '../utils/sound.js'
import { validateFile, readAsDataURL, formatBytes } from '../utils/image.js'
import { putMedia, deleteMedia, getAllMedia, clearMedia, estimateStorage } from '../utils/storage.js'
import { uid } from '../utils/randomPicker.js'
import { hashPin, requirePin } from '../utils/admin.js'
import { exportJSON, readJSONFile } from '../utils/exportJSON.js'
import { stamp } from '../utils/download.js'
import { isValidBackup } from '../store/defaults.js'
import { Swal, confirmDialog, toastError, toastSuccess } from '../utils/notify.js'

const SECTIONS = [
  ['appearance', 'Appearance', Sun],
  ['raffle', 'Raffle defaults', Sliders],
  ['effects', 'Visual effects', Sparkles],
  ['sound', 'Sound effects', Volume2],
  ['admin', 'Admin controls', ShieldCheck],
  ['privacy', 'Privacy & cookies', Cookie],
  ['backup', 'Backup & restore', DatabaseBackup],
]

function Card({ id, title, icon: Icon, children, desc }) {
  return (
    <section id={id} className="rr-card p-6 scroll-mt-24" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="font-display text-lg font-semibold flex items-center gap-2">
        <Icon size={18} className="text-primary" /> {title}
      </h2>
      {desc && <p className="text-sm text-muted mt-1">{desc}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

export default function Settings() {
  const store = useStore()
  const { state, actions } = store
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'manual' ? 'manual' : 'preferences'
  const setTab = (t) => setParams(t === 'manual' ? { tab: 'manual' } : {}, { replace: true })
  const s = state.settings
  const consent = useConsent()
  const fileRef = useRef(null)
  const soundRefs = useRef({})
  const [usage, setUsage] = useState(null)

  useEffect(() => {
    estimateStorage().then(setUsage).catch(() => {})
  }, [state])
  useEffect(() => {
    const sec = location.state?.section
    if (sec) setTimeout(() => document.getElementById(sec)?.scrollIntoView({ behavior: 'smooth' }), 150)
  }, [location.state])

  /* ------------------------------- sounds -------------------------------- */
  async function uploadSound(id, file) {
    const err = validateFile(file, 'audio')
    if (err) return toastError(err)
    try {
      const data = await readAsDataURL(file)
      const mid = uid('m_')
      await putMedia(mid, data)
      const old = s.sounds.custom?.[id]
      if (old) deleteMedia(old).catch(() => {})
      actions.updateSettings('sounds', (cur) => ({ ...cur, custom: { ...cur.custom, [id]: mid } }))
      toastSuccess('Custom sound saved')
    } catch (e) {
      toastError(e.message || 'Could not save sound')
    }
  }
  function removeSound(id) {
    const old = s.sounds.custom?.[id]
    if (old) deleteMedia(old).catch(() => {})
    actions.updateSettings('sounds', (cur) => {
      const custom = { ...cur.custom }
      delete custom[id]
      return { ...cur, custom }
    })
  }

  /* -------------------------------- admin -------------------------------- */
  async function setPin() {
    if (s.admin.pinHash && !(await requirePin(store, 'Enter the current PIN to change it.'))) return
    const res = await Swal.fire({
      title: s.admin.pinHash ? 'Change admin PIN' : 'Set admin PIN',
      html: '<p style="font-size:.85rem">4–12 digits. This is a local convenience lock, <b>not</b> secure authentication.</p>',
      input: 'password',
      inputAttributes: { inputmode: 'numeric', maxlength: '12', autocomplete: 'new-password', 'aria-label': 'New PIN' },
      showCancelButton: true,
      confirmButtonText: 'Continue',
      inputValidator: (v) => (!/^\d{4,12}$/.test(v || '') ? 'Use 4 to 12 digits' : null),
    })
    if (!res.isConfirmed) return
    const confirm = await Swal.fire({
      title: 'Confirm PIN',
      input: 'password',
      inputAttributes: { inputmode: 'numeric', maxlength: '12', 'aria-label': 'Confirm PIN' },
      showCancelButton: true,
      confirmButtonText: 'Save PIN',
      inputValidator: (v) => (v !== res.value ? 'PINs do not match' : null),
    })
    if (!confirm.isConfirmed) return
    actions.updateSettings('admin', { pinHash: await hashPin(res.value) })
    actions.unlockAdmin(5)
    toastSuccess('Admin PIN saved')
  }
  async function removePin() {
    if (!(await requirePin(store, 'Enter the PIN to remove it.'))) return
    actions.updateSettings('admin', { pinHash: null })
    actions.lockAdmin()
    toastSuccess('Admin PIN removed')
  }

  /* ------------------------------- backup -------------------------------- */
  async function exportBackup() {
    const media = await getAllMedia().catch(() => ({}))
    exportJSON({ app: 'raffle-roulette', version: state.version, exportedAt: new Date().toISOString(), state, media }, `raffle-roulette-backup-${stamp()}.json`)
    toastSuccess('Backup downloaded')
  }
  async function importBackup(file) {
    if (!file) return
    if (file.size > 60 * 1024 * 1024) return toastError('Backup file is larger than 60 MB.')
    try {
      const data = await readJSONFile(file)
      if (!isValidBackup(data)) throw new Error('This is not a Raffle Roulette backup file.')
      const next = data.state ?? data
      const ok = await confirmDialog({
        title: 'Restore this backup?',
        html: `It contains <b>${Number(next.events.length)}</b> event(s) and <b>${Number(next.participants.length)}</b> participant(s). <br/>All current data in this browser will be <b>replaced</b>. Export a backup first if unsure.`,
        danger: true,
        confirmText: 'Replace & restore',
      })
      if (!ok) return
      await clearMedia()
      const media = data.media && typeof data.media === 'object' ? data.media : {}
      for (const [id, url] of Object.entries(media)) {
        if (typeof id === 'string' && typeof url === 'string' && /^data:(image|audio)\//.test(url)) await putMedia(id, url)
      }
      actions.replaceAll(next)
      toastSuccess('Backup restored')
    } catch (e) {
      toastError(e.message || 'Could not restore backup')
    }
  }
  async function resetAll() {
    if (s.admin.protectReset && !(await requirePin(store, 'Resetting all data is protected.'))) return
    const res = await Swal.fire({
      title: 'Delete ALL data?',
      html: 'Every event, participant, prize, winner, history record, image and setting in this browser will be permanently deleted.<br/><br/>Type <b>RESET</b> to confirm.',
      input: 'text',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete everything',
      customClass: { popup: 'rr-swal', confirmButton: 'rr-btn rr-btn-danger', cancelButton: 'rr-btn rr-btn-ghost', input: 'rr-input' },
      inputValidator: (v) => (v !== 'RESET' ? 'Type RESET to confirm' : null),
    })
    if (!res.isConfirmed) return
    await actions.resetAll()
    toastSuccess('All data deleted')
  }

  const dark = s.ui.mode === 'dark'
  return (
    <div>
      <PageHeader title="Settings" subtitle="Appearance, raffle defaults, effects, sounds, admin, backups and the user manual." icon={SettingsIcon} />
      <div role="tablist" aria-label="Settings views" className="inline-flex p-1 mb-6 rounded-full border border-line bg-surface no-print">
        {[
          ['preferences', 'Preferences', SlidersHorizontal],
          ['manual', 'User Manual', BookOpen],
        ].map(([id, label, Icon]) => (
          <button
            key={id}
            role="tab"
            id={`settings-tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`settings-panel-${id}`}
            onClick={() => setTab(id)}
            className={`relative flex items-center gap-2 rounded-full px-4 sm:px-5 py-2 text-sm font-semibold transition-colors min-h-10 ${tab === id ? 'text-on-primary' : 'text-muted hover:text-fg'}`}
          >
            {tab === id && <motion.span layoutId="settings-tab" className="absolute inset-0 rounded-full bg-gradient-to-r from-primary to-secondary" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <Icon size={15} className="relative" />
            <span className="relative">{label}</span>
          </button>
        ))}
      </div>
      {tab === 'manual' ? (
        <div role="tabpanel" id="settings-panel-manual" aria-labelledby="settings-tab-manual" className="max-w-4xl">
          <UserManual />
        </div>
      ) : (
      <div role="tabpanel" id="settings-panel-preferences" aria-labelledby="settings-tab-preferences" className="grid lg:grid-cols-[220px_1fr] gap-6 items-start">
        <nav className="rr-card p-3 lg:sticky lg:top-20 hidden lg:block" aria-label="Settings sections">
          {SECTIONS.map(([id, label, Icon]) => (
            <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }) }} className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-muted hover:text-fg hover:bg-surface-2">
              <Icon size={15} /> {label}
            </a>
          ))}
          <button onClick={() => { setTab('manual'); window.scrollTo({ top: 0, behavior: 'smooth' }) }} className="w-full flex items-center gap-2 px-3 py-2 mt-1 rounded-xl text-sm text-primary hover:bg-surface-2 border-t border-line/60 pt-3">
            <BookOpen size={15} /> User manual
          </button>
        </nav>
        <div className="space-y-6">
          <Card id="appearance" title="Appearance" icon={Sun} desc="Colours follow the active event’s theme; choose light or dark surfaces.">
            <div className="flex gap-3">
              {[
                ['dark', 'Dark mode', Moon],
                ['light', 'Light mode', Sun],
              ].map(([mode, label, Icon]) => (
                <button key={mode} className={`rr-btn ${s.ui.mode === mode ? '!bg-primary/25 !border-primary/60' : ''}`} aria-pressed={s.ui.mode === mode} onClick={() => actions.updateSettings('ui', { mode })}>
                  <Icon size={16} /> {label}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted mt-3">Currently {dark ? 'dark' : 'light'}. Change event themes under My Events → Edit.</p>
          </Card>

          <Card id="raffle" title="Raffle defaults" icon={Sliders} desc="Also adjustable live from the Raffle Control Center.">
            <RaffleSettingsPanel sections={['draw', 'eligibility', 'animation']} />
          </Card>

          <Card id="effects" title="Visual effects" icon={Sparkles} desc="Enable or disable each effect individually.">
            <RaffleSettingsPanel sections={['effects']} />
          </Card>

          <Card id="sound" title="Sound effects" icon={Volume2} desc="Default sounds are synthesised in the browser. Upload your own to replace any of them (MP3, WAV, OGG · max 3 MB).">
            <div className="mb-4 max-w-md">
              <RaffleSettingsPanel sections={['sound']} />
            </div>
            <ul className="divide-y divide-line">
              {SOUND_EFFECTS.map(({ id, label }) => (
                <li key={id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="flex-1 min-w-[180px]">
                    <Toggle label={label} description={s.sounds.custom?.[id] ? 'Using your uploaded sound' : 'Built-in sound'} checked={s.sounds[id] !== false} onChange={(v) => actions.updateSettings('sounds', { [id]: v })} id={`snd-${id}`} />
                  </div>
                  <button className="rr-btn rr-btn-sm" onClick={() => sound.test(id)} aria-label={`Play ${label}`}>
                    <Play size={13} /> Test
                  </button>
                  <button className="rr-btn rr-btn-sm" onClick={() => soundRefs.current[id]?.click()} aria-label={`Upload custom ${label} sound`}>
                    <Upload size={13} /> Upload
                  </button>
                  {s.sounds.custom?.[id] && (
                    <button className="rr-btn rr-btn-sm" onClick={() => removeSound(id)} aria-label={`Remove custom ${label} sound`}>
                      <Trash2 size={13} className="text-red-400" /> Default
                    </button>
                  )}
                  <input ref={(el) => (soundRefs.current[id] = el)} type="file" accept="audio/*" className="hidden" onChange={(e) => { uploadSound(id, e.target.files?.[0]); e.target.value = '' }} />
                </li>
              ))}
            </ul>
          </Card>

          <Card id="admin" title="Admin controls" icon={ShieldCheck}>
            <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm flex gap-2 mb-4">
              <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
              <span>The admin PIN is a <b>local convenience lock</b> to stop accidental changes on a shared screen. It is not secure authentication: anyone with access to this browser can bypass it.</span>
            </div>
            <div className="flex flex-wrap gap-2 mb-4">
              <button className="rr-btn rr-btn-primary" onClick={setPin}>
                <KeyRound size={16} /> {s.admin.pinHash ? 'Change PIN' : 'Set admin PIN'}
              </button>
              {s.admin.pinHash && (
                <button className="rr-btn" onClick={removePin}>
                  Remove PIN
                </button>
              )}
            </div>
            <Toggle label="Protect participant deletion" disabled={!s.admin.pinHash} checked={s.admin.protectParticipantDelete} onChange={(v) => actions.updateSettings('admin', { protectParticipantDelete: v })} />
            <Toggle label="Protect event deletion" disabled={!s.admin.pinHash} checked={s.admin.protectEventDelete} onChange={(v) => actions.updateSettings('admin', { protectEventDelete: v })} />
            <Toggle label="Protect event / data reset" disabled={!s.admin.pinHash} checked={s.admin.protectReset} onChange={(v) => actions.updateSettings('admin', { protectReset: v })} />
            <Toggle label="Lock participant editing during a drawing" description="Unlocks automatically when the drawing finishes" checked={s.admin.lockDuringDraw} onChange={(v) => actions.updateSettings('admin', { lockDuringDraw: v })} />
            <p className="text-xs text-muted mt-2">After entering the PIN, protected actions stay unlocked for 5 minutes (or until you press Lock).</p>
          </Card>

          <Card id="privacy" title="Privacy & cookies" icon={Cookie} desc="This site sets no cookies. Your raffle data never leaves this browser.">
            <div className="max-w-xl space-y-3">
              <Toggle
                label="Anonymous usage statistics"
                description="Counts page visits, country and device type (Vercel Web Analytics, cookie-free). Never your raffle data."
                checked={consent.analytics}
                onChange={(v) => {
                  setConsent(v)
                  toastSuccess(v ? 'Thanks! Anonymous statistics are on' : 'Statistics are off')
                }}
              />
              <p className="text-xs text-muted">
                {consent.decided ? `Your choice was saved on ${formatDate(consent.decidedAt)}.` : 'You have not made a choice yet, so statistics are off.'}
                {gpcEnabled() && ' Your browser sends a Global Privacy Control signal.'}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link to="/privacy" className="rr-btn rr-btn-sm">
                  <ShieldCheck size={14} /> Privacy Policy
                </Link>
                <Link to="/terms" className="rr-btn rr-btn-sm">
                  <ScrollText size={14} /> Terms of Use
                </Link>
              </div>
            </div>
          </Card>

          <Card id="backup" title="Backup & restore" icon={DatabaseBackup}>
            <div className="rounded-2xl border border-line bg-surface-2 p-4 text-sm flex gap-3 mb-5">
              <HardDrive size={18} className="text-primary shrink-0 mt-0.5" />
              <div>
                <p>
                  All data is stored <b>only in this browser</b> (LocalStorage + IndexedDB). It does <b>not</b> sync across devices or browsers, and it can be lost if you clear browser data or use private browsing.
                </p>
                {usage && <p className="text-muted mt-1">Using about {formatBytes(usage.usage)} of {formatBytes(usage.quota)} available to this site.</p>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="rr-btn rr-btn-primary" onClick={exportBackup}>
                <Download size={16} /> Export full backup (JSON)
              </button>
              <button className="rr-btn" onClick={() => fileRef.current?.click()}>
                <Upload size={16} /> Restore from backup
              </button>
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { importBackup(e.target.files?.[0]); e.target.value = '' }} />
              <button className="rr-btn" onClick={() => { actions.loadDemo(); toastSuccess('Demo event added') }}>
                <Sparkles size={16} /> Add demo event
              </button>
            </div>
            <div className="mt-6 pt-5 border-t border-line">
              <h3 className="text-sm font-semibold text-red-400 mb-2">Danger zone</h3>
              <button className="rr-btn rr-btn-danger" onClick={resetAll}>
                <Trash2 size={16} /> Delete all data
              </button>
            </div>
          </Card>
        </div>
      </div>
      )}
    </div>
  )
}
