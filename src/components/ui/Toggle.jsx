/** Accessible switch. */
export default function Toggle({ checked, onChange, label, description, disabled = false, id }) {
  const inputId = id || `t-${label?.replace(/\W+/g, '-').toLowerCase()}`
  return (
    <div className={`flex items-center justify-between gap-4 py-2 ${disabled ? 'opacity-50' : ''}`}>
      <label htmlFor={inputId} className="min-w-0">
        <span className="block text-sm font-medium">{label}</span>
        {description && <span className="block text-xs text-muted mt-0.5">{description}</span>}
      </label>
      <button
        id={inputId}
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={!!checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative shrink-0 w-11 h-6 rounded-full border transition-colors ${checked ? 'bg-primary border-primary' : 'bg-surface-2 border-line'}`}
      >
        <span className={`absolute top-0.5 left-0.5 w-[18px] h-[18px] rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </button>
    </div>
  )
}
