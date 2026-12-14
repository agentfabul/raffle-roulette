import { Disc3, FerrisWheel, Gem, Box, Hash, Swords } from 'lucide-react'
import Toggle from './ui/Toggle.jsx'
import { DRAW_MODES, ANNOUNCE_STYLES } from '../utils/raffleLogic.js'
import { useStore } from '../store/StoreContext.jsx'

export const MODE_ICONS = { drum: Disc3, wheel: FerrisWheel, slot: Gem, mystery: Box, number: Hash, elimination: Swords }

export function ModePicker({ value, onChange, disabled }) {
  return (
    <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Drawing mode">
      {DRAW_MODES.map((m) => {
        const Icon = MODE_ICONS[m.id]
        const on = value === m.id
        return (
          <button
            key={m.id}
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(m.id)}
            className={`rounded-2xl border p-2.5 flex flex-col items-center gap-1.5 text-[11px] font-semibold transition disabled:opacity-50 ${on ? 'border-primary bg-primary/20 text-fg shadow-[0_0_20px_-6px_var(--rr-glow)]' : 'border-line bg-surface hover:bg-surface-2 text-muted'}`}
            data-tip={m.label}
          >
            <Icon size={20} className={on ? 'text-primary' : ''} />
            {m.short}
          </button>
        )
      })}
    </div>
  )
}

function Range({ id, label, value, min, max, step = 1, unit = '', onChange, disabled }) {
  return (
    <div>
      <label htmlFor={id} className="flex justify-between text-sm mb-1.5">
        <span>{label}</span>
        <span className="font-semibold text-primary">
          {value}
          {unit}
        </span>
      </label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[var(--rr-primary)]" />
    </div>
  )
}

/**
 * Raffle configuration shared by the Control Center and Settings page.
 * sections: which groups to show.
 */
export default function RaffleSettingsPanel({ sections = ['draw', 'eligibility', 'animation', 'effects', 'sound'], disabled = false, categories = [] }) {
  const { state, actions } = useStore()
  const r = state.settings.raffle
  const fx = state.settings.effects
  const snd = state.settings.sounds
  const setR = (patch) => actions.updateSettings('raffle', patch)
  const setFx = (patch) => actions.updateSettings('effects', patch)
  const setS = (patch) => actions.updateSettings('sounds', patch)

  return (
    <div className="space-y-6">
      {sections.includes('draw') && (
        <section className="space-y-4">
          <div>
            <label className="rr-label" htmlFor="rs-count">
              Number of winners per draw
            </label>
            <input id="rs-count" type="number" min={1} max={50} className="rr-input" value={r.winnersPerDraw} disabled={disabled} onChange={(e) => setR({ winnersPerDraw: Math.max(1, Math.min(50, Number(e.target.value) || 1)) })} />
          </div>
          {r.mode === 'number' && (
            <div className="rounded-2xl border border-line p-3 space-y-3">
              <Toggle label="Draw from participants’ tickets" description="Off = pure number draw for paper tickets" checked={r.numberRange.useParticipants} disabled={disabled} onChange={(v) => setR({ numberRange: { ...r.numberRange, useParticipants: v } })} />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="rr-label" htmlFor="rs-min">
                    From
                  </label>
                  <input id="rs-min" type="number" className="rr-input" value={r.numberRange.min} disabled={disabled} onChange={(e) => setR({ numberRange: { ...r.numberRange, min: Number(e.target.value) || 0 } })} />
                </div>
                <div>
                  <label className="rr-label" htmlFor="rs-max">
                    To
                  </label>
                  <input id="rs-max" type="number" className="rr-input" value={r.numberRange.max} disabled={disabled} onChange={(e) => setR({ numberRange: { ...r.numberRange, max: Number(e.target.value) || 0 } })} />
                </div>
              </div>
            </div>
          )}
          <Toggle label="Automatic drawing" description="Start the next draw automatically after each reveal" checked={r.autoDraw} disabled={disabled} onChange={(v) => setR({ autoDraw: v })} />
          {r.autoDraw && <Range id="rs-auto" label="Delay between draws" value={r.autoDelay} min={2} max={30} unit="s" disabled={disabled} onChange={(v) => setR({ autoDelay: v })} />}
        </section>
      )}

      {sections.includes('eligibility') && (
        <section className="space-y-2">
          <div className="rr-label">Previous winners</div>
          <Toggle label="Prevent duplicate winners" description="Someone who already won in this event cannot win again" checked={r.preventDuplicateWinners} disabled={disabled} onChange={(v) => setR({ preventDuplicateWinners: v })} />
          <Toggle label="Exclude winners of other events" description="Matched by full name" checked={r.excludePreviousEventWinners} disabled={disabled} onChange={(v) => setR({ excludePreviousEventWinners: v })} />
          {categories.length > 0 && (
            <div className="pt-2">
              <div className="rr-label">Draw from categories</div>
              <div className="flex flex-wrap gap-1.5">
                <button className={`rr-btn rr-btn-sm ${!r.categories.length ? '!bg-primary/25 !border-primary/60' : ''}`} disabled={disabled} onClick={() => setR({ categories: [] })} aria-pressed={!r.categories.length}>
                  All participants
                </button>
                {categories.map((c) => {
                  const on = r.categories.includes(c)
                  return (
                    <button key={c} className={`rr-btn rr-btn-sm ${on ? '!bg-primary/25 !border-primary/60' : ''}`} disabled={disabled} aria-pressed={on} onClick={() => setR({ categories: on ? r.categories.filter((x) => x !== c) : [...r.categories, c] })}>
                      {c}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {sections.includes('animation') && (
        <section className="space-y-4">
          <div className="rr-label">Animation</div>
          <Range id="rs-dur" label="Drawing duration" value={r.duration} min={2} max={20} unit="s" disabled={disabled} onChange={(v) => setR({ duration: v })} />
          <Range id="rs-cd" label="Countdown before draw" value={r.countdown} min={0} max={10} unit="s" disabled={disabled} onChange={(v) => setR({ countdown: v })} />
          <div>
            <label className="rr-label" htmlFor="rs-style">
              Winner announcement style
            </label>
            <select id="rs-style" className="rr-input" value={r.announceStyle} disabled={disabled} onChange={(e) => setR({ announceStyle: e.target.value })}>
              {ANNOUNCE_STYLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <Toggle label="Show welcome screen in presentation mode" checked={r.showWelcome} onChange={(v) => setR({ showWelcome: v })} />
        </section>
      )}

      {sections.includes('effects') && (
        <section className="space-y-1">
          <div className="rr-label">Visual effects</div>
          <Toggle label="Confetti" checked={fx.confetti} onChange={(v) => setFx({ confetti: v })} />
          <Toggle label="Fireworks" checked={fx.fireworks} onChange={(v) => setFx({ fireworks: v })} />
          <Toggle label="Golden spotlight" checked={fx.spotlight} onChange={(v) => setFx({ spotlight: v })} />
          <Toggle label="Falling snow" checked={fx.snow} onChange={(v) => setFx({ snow: v })} />
          <Toggle label="Floating balloons" checked={fx.balloons} onChange={(v) => setFx({ balloons: v })} />
          <Toggle label="Golden particles & stars" checked={fx.particles} onChange={(v) => setFx({ particles: v })} />
          <Toggle label="Theme decorations" description="Master switch for all background decorations" checked={fx.decorations} onChange={(v) => setFx({ decorations: v })} />
        </section>
      )}

      {sections.includes('sound') && (
        <section className="space-y-1">
          <div className="rr-label">Sound</div>
          <Toggle label="Mute all sounds" checked={snd.muted} onChange={(v) => setS({ muted: v })} />
          <Range id="rs-vol" label="Volume" value={Math.round(snd.volume * 100)} min={0} max={100} unit="%" onChange={(v) => setS({ volume: v / 100 })} />
          <Toggle label="Background music" checked={snd.music} onChange={(v) => setS({ music: v })} />
        </section>
      )}
    </div>
  )
}
