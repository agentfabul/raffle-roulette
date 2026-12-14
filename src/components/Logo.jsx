/** Raffle Roulette wordmark with a gold roulette emblem. */
export default function Logo({ compact = false, size = 40 }) {
  return (
    <div className="flex items-center gap-3 select-none">
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0 drop-shadow-[0_0_12px_var(--rr-glow)]" style={{ animation: 'rr-spin-slow 24s linear infinite' }}>
        <defs>
          <linearGradient id="lg-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff3c4" />
            <stop offset=".45" stopColor="#e3b23c" />
            <stop offset="1" stopColor="#7a5608" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="29" fill="#14111f" stroke="url(#lg-gold)" strokeWidth="5" />
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            d="M32 32 L32 7 A25 25 0 0 1 44.5 10.35 Z"
            transform={`rotate(${i * 30} 32 32)`}
            fill={i % 2 ? 'var(--rr-primary)' : 'var(--rr-secondary)'}
            opacity=".85"
          />
        ))}
        <circle cx="32" cy="32" r="9" fill="url(#lg-gold)" />
        <circle cx="32" cy="32" r="3" fill="#14111f" />
      </svg>
      {!compact && (
        <div className="leading-none">
          <div className="font-display font-bold text-lg tracking-[0.12em] gold-text">RAFFLE</div>
          <div className="font-display font-bold text-lg tracking-[0.12em] gold-text -mt-0.5">ROULETTE</div>
          <div className="text-[10px] tracking-[0.3em] text-muted mt-1 uppercase">Spin • Draw • Win</div>
        </div>
      )}
    </div>
  )
}
