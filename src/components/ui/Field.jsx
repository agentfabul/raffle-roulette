export default function Field({ label, error, children, className = '', htmlFor, hint }) {
  return (
    <div className={className}>
      {label && (
        <label className="rr-label" htmlFor={htmlFor}>
          {label}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-[11px] text-muted mt-1">{hint}</p>}
      {error && (
        <p className="text-xs text-red-400 mt-1" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
