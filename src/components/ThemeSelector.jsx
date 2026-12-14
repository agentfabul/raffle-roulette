import { Check, Trash2 } from 'lucide-react'
import { THEME_PRESETS } from '../theme/themes.js'

function Swatch({ theme, selected, onSelect, onDelete }) {
  const { primary, secondary, accent, background } = theme.colors
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => onSelect(theme)}
        aria-pressed={selected}
        className={`w-full text-left rounded-2xl border p-3 transition hover:-translate-y-0.5 ${selected ? 'border-primary ring-2 ring-primary/40' : 'border-line'}`}
        style={{ background: `linear-gradient(135deg, ${background}, ${background} 55%, ${primary}33)` }}
      >
        <div className="flex gap-1.5 mb-2">
          {[primary, secondary, accent].map((c, i) => (
            <span key={i} className="w-5 h-5 rounded-full border border-white/30" style={{ background: c }} />
          ))}
        </div>
        <div className="text-sm font-semibold text-white truncate">{theme.name}</div>
        <div className="text-[11px] text-white/60 line-clamp-2 min-h-[2rem]">{theme.description || 'Saved custom preset'}</div>
        {selected && (
          <span className="absolute top-2 right-2 grid place-items-center w-5 h-5 rounded-full bg-primary text-on-primary">
            <Check size={12} />
          </span>
        )}
      </button>
      {onDelete && (
        <button type="button" onClick={() => onDelete(theme)} className="absolute bottom-2 right-2 rr-btn rr-btn-icon !p-1 rr-btn-ghost text-white/70" aria-label={`Delete preset ${theme.name}`} data-tip="Delete preset">
          <Trash2 size={13} />
        </button>
      )}
    </div>
  )
}

/** Pick a built-in or saved theme preset. Selecting one copies its colours and decorations. */
export default function ThemeSelector({ value, customThemes = [], onSelect, onDeleteCustom }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {THEME_PRESETS.map((t) => (
          <Swatch key={t.id} theme={t} selected={value === t.id} onSelect={onSelect} />
        ))}
      </div>
      {customThemes.length > 0 && (
        <>
          <div className="rr-label !mt-4">Your saved presets</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {customThemes.map((t) => (
              <Swatch key={t.id} theme={t} selected={value === t.id} onSelect={onSelect} onDelete={onDeleteCustom} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
