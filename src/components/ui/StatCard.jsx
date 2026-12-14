import { motion } from 'framer-motion'

export default function StatCard({ icon: Icon, label, value, hint, delay = 0, onClick }) {
  const Tag = onClick ? motion.button : motion.div
  return (
    <Tag
      onClick={onClick}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="rr-card rr-card-gold p-5 text-left overflow-hidden group w-full"
    >
      <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-primary/10 blur-xl group-hover:bg-primary/20 transition" />
      <div className="flex items-center justify-between relative">
        <span className="text-xs uppercase tracking-widest text-muted font-semibold">{label}</span>
        {Icon && (
          <span className="grid place-items-center w-9 h-9 rounded-xl bg-primary/15 text-primary">
            <Icon size={18} />
          </span>
        )}
      </div>
      <div className="mt-3 text-4xl font-bold font-display theme-text relative">{value}</div>
      {hint && <div className="text-xs text-muted mt-1 relative">{hint}</div>}
    </Tag>
  )
}
