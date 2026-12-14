import { motion } from 'framer-motion'
import { CalendarDays, MapPin, Pencil, Copy, Archive, ArchiveRestore, Trash2, Eye, QrCode, CheckCircle2, Users, Trophy, Gift } from 'lucide-react'
import MediaImage from './ui/MediaImage.jsx'
import { getPreset } from '../theme/themes.js'
import { formatDate } from '../utils/format.js'

export default function EventCard({ event, stats, active, customThemes, onActivate, onEdit, onDuplicate, onArchive, onRestore, onDelete, onPreview, onQR }) {
  const preset = getPreset(event.themeId, customThemes)
  const { primary, secondary, background } = event.colors || preset.colors
  return (
    <motion.article layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} className={`rr-card overflow-hidden flex flex-col ${active ? 'ring-2 ring-primary/60' : ''}`}>
      <div className="relative h-32" style={{ background: `radial-gradient(circle at 20% 20%, ${primary}66, transparent 60%), radial-gradient(circle at 90% 30%, ${secondary}66, transparent 60%), ${background}` }}>
        <MediaImage id={event.backgroundId} className="absolute inset-0 w-full h-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        <div className="absolute left-4 bottom-3 right-4 flex items-end gap-3">
          <MediaImage
            id={event.logoId}
            className="w-14 h-14 rounded-2xl object-cover border-2 border-white/30 shadow-lg"
            fallback={
              <div className="w-14 h-14 rounded-2xl grid place-items-center font-display text-2xl font-bold text-white border-2 border-white/30" style={{ background: `linear-gradient(135deg, ${primary}, ${secondary})` }}>
                {event.name[0]?.toUpperCase()}
              </div>
            }
          />
          <div className="min-w-0 text-white">
            <span className="text-[10px] uppercase tracking-widest text-white/70">{preset.name}</span>
            <h3 className="font-display font-bold text-lg leading-tight truncate">{event.name}</h3>
          </div>
        </div>
        <div className="absolute top-3 right-3 flex gap-1.5">
          {active && <span className="rr-chip !bg-primary !text-on-primary !border-transparent">Active</span>}
          {event.archived && <span className="rr-chip !bg-black/50 !text-white">Archived</span>}
        </div>
      </div>
      <div className="p-4 flex flex-col gap-3 grow">
        {event.description && <p className="text-sm text-muted line-clamp-2">{event.description}</p>}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          <span className="flex items-center gap-1">
            <CalendarDays size={13} /> {formatDate(event.date)}
          </span>
          {event.location && (
            <span className="flex items-center gap-1">
              <MapPin size={13} /> {event.location}
            </span>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            [Users, stats.participants, 'People'],
            [Gift, stats.prizeUnits, 'Prizes'],
            [Trophy, stats.winners, 'Winners'],
          ].map(([Icon, n, l]) => (
            <div key={l} className="rounded-xl bg-surface-2 py-2">
              <Icon size={14} className="mx-auto text-primary" />
              <div className="font-bold">{n}</div>
              <div className="text-[10px] text-muted uppercase tracking-wide">{l}</div>
            </div>
          ))}
        </div>
        <div className="mt-auto pt-2 flex flex-wrap items-center gap-1.5">
          {!event.archived && !active && (
            <button className="rr-btn rr-btn-primary rr-btn-sm" onClick={onActivate}>
              <CheckCircle2 size={14} /> Set active
            </button>
          )}
          <button className="rr-btn rr-btn-sm rr-btn-icon" onClick={onEdit} aria-label={`Edit ${event.name}`} data-tip="Edit">
            <Pencil size={14} />
          </button>
          <button className="rr-btn rr-btn-sm rr-btn-icon" onClick={onPreview} aria-label={`Preview ${event.name}`} data-tip="Preview">
            <Eye size={14} />
          </button>
          <button className="rr-btn rr-btn-sm rr-btn-icon" onClick={onDuplicate} aria-label={`Duplicate ${event.name}`} data-tip="Duplicate">
            <Copy size={14} />
          </button>
          <button className="rr-btn rr-btn-sm rr-btn-icon" onClick={onQR} aria-label={`QR code for ${event.name}`} data-tip="QR code">
            <QrCode size={14} />
          </button>
          {event.archived ? (
            <button className="rr-btn rr-btn-sm rr-btn-icon" onClick={onRestore} aria-label={`Restore ${event.name}`} data-tip="Restore">
              <ArchiveRestore size={14} />
            </button>
          ) : (
            <button className="rr-btn rr-btn-sm rr-btn-icon" onClick={onArchive} aria-label={`Archive ${event.name}`} data-tip="Archive">
              <Archive size={14} />
            </button>
          )}
          <button className="rr-btn rr-btn-sm rr-btn-icon ml-auto hover:!bg-red-500/20" onClick={onDelete} aria-label={`Delete ${event.name}`} data-tip="Delete">
            <Trash2 size={14} className="text-red-400" />
          </button>
        </div>
      </div>
    </motion.article>
  )
}
