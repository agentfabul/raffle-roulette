import { motion } from 'framer-motion'

/** Friendly empty state with a decorative illustrated icon. */
export default function EmptyState({ icon: Icon, title, text, action, compact = false }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex flex-col items-center text-center ${compact ? 'py-8' : 'py-14'} px-6`}
    >
      <div className="relative mb-5">
        <div className="absolute inset-0 rounded-full blur-2xl bg-primary/30" />
        <div className="relative grid place-items-center w-20 h-20 rounded-full border border-primary/40 bg-[radial-gradient(circle_at_30%_30%,color-mix(in_oklab,var(--rr-primary)_35%,transparent),transparent_70%)]">
          {Icon && <Icon size={34} className="text-primary" strokeWidth={1.6} />}
          <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-accent/80" />
          <span className="absolute bottom-1 -left-2 w-2 h-2 rounded-full bg-secondary/80" />
        </div>
      </div>
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      {text && <p className="text-muted mt-1.5 max-w-md text-sm">{text}</p>}
      {action && <div className="mt-5 flex flex-wrap gap-2 justify-center">{action}</div>}
    </motion.div>
  )
}
