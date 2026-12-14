import { lazy, Suspense, useMemo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  CalendarDays, Users, Trophy, Gift, Play, Maximize, Plus, UserPlus, PackagePlus, DatabaseBackup, MapPin, Clock, ArrowRight, Sparkles, LayoutDashboard,
} from 'lucide-react'
import StatCard from '../components/ui/StatCard.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import Avatar from '../components/ui/Avatar.jsx'
import MediaImage from '../components/ui/MediaImage.jsx'
import { useStore } from '../store/StoreContext.jsx'
import { eventStats, modeLabel } from '../utils/raffleLogic.js'
import { formatDate, formatDateTime } from '../utils/format.js'

const RaffleMachine3D = lazy(() => import('../components/RaffleMachine3D.jsx'))

function Progress({ label, value, total, tone = 'bg-primary' }) {
  const pct = total ? Math.round((value / total) * 100) : 0
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5">
        <span className="text-muted">{label}</span>
        <span className="font-semibold">
          {value} / {total}
        </span>
      </div>
      <div className="h-2 rounded-full bg-surface-2 overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <motion.div className={`h-full rounded-full ${tone}`} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8 }} />
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { state, actions } = useStore()
  const navigate = useNavigate()
  const active = state.events.find((e) => e.id === state.activeEventId)
  const stats = active ? eventStats({ eventId: active.id, ...state }) : null

  const totals = {
    events: state.events.length,
    participants: state.participants.length,
    winners: state.winners.length,
    prizes: state.prizes.reduce((s, p) => s + (Number(p.quantity) || 0), 0),
  }
  const recentEvents = useMemo(() => [...state.events].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')).slice(0, 4), [state.events])
  const recentWinners = useMemo(() => [...state.winners].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6), [state.winners])
  const eventName = (id) => state.events.find((e) => e.id === id)?.name || 'Deleted event'

  const byCategory = useMemo(() => {
    if (!active) return []
    const m = new Map()
    state.participants.filter((p) => p.eventId === active.id).forEach((p) => m.set(p.category || 'Uncategorised', (m.get(p.category || 'Uncategorised') || 0) + 1))
    return [...m].sort((a, b) => b[1] - a[1]).slice(0, 5)
  }, [state.participants, active])

  const quick = [
    { label: 'New Event', icon: Plus, onClick: () => navigate('/events', { state: { create: true } }) },
    { label: 'Add Participants', icon: UserPlus, onClick: () => navigate('/participants', { state: { add: true } }), disabled: !active },
    { label: 'Add Prize', icon: PackagePlus, onClick: () => navigate('/prizes', { state: { add: true } }), disabled: !active },
    { label: 'Start Drawing', icon: Play, onClick: () => navigate('/raffle'), disabled: !active },
    { label: 'Presentation', icon: Maximize, onClick: () => navigate('/present'), disabled: !active },
    { label: 'Backup Data', icon: DatabaseBackup, onClick: () => navigate('/settings', { state: { section: 'backup' } }) },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" subtitle="Everything about your raffles at a glance." icon={LayoutDashboard} />

      {/* Hero */}
      {active ? (
        <section className="rr-card rr-card-gold overflow-hidden grid lg:grid-cols-[1.1fr_1fr] min-h-[340px]">
          <div className="p-6 sm:p-8 flex flex-col justify-center relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <MediaImage id={active.logoId} className="w-14 h-14 rounded-2xl object-cover border border-line" />
              <span className="rr-chip !bg-primary/15 !border-primary/40 text-primary">
                <Sparkles size={12} /> Active event
              </span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight theme-text">{active.name}</h2>
            {active.description && <p className="text-muted mt-2 max-w-lg">{active.description}</p>}
            <div className="flex flex-wrap gap-4 mt-4 text-sm text-muted">
              <span className="flex items-center gap-1.5">
                <CalendarDays size={15} className="text-primary" /> {formatDate(active.date, { dateStyle: 'full' })}
              </span>
              {active.time && (
                <span className="flex items-center gap-1.5">
                  <Clock size={15} className="text-primary" /> {active.time}
                </span>
              )}
              {active.location && (
                <span className="flex items-center gap-1.5">
                  <MapPin size={15} className="text-primary" /> {active.location}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-3 mt-6">
              <button className="rr-btn rr-btn-primary rr-btn-xl !text-base rr-pulse" onClick={() => navigate('/raffle')}>
                <Play size={18} fill="currentColor" /> Start Drawing
              </button>
              <button className="rr-btn" onClick={() => navigate('/present')}>
                <Maximize size={16} /> Presentation Mode
              </button>
            </div>
          </div>
          <div className="relative min-h-[280px]">
            <Suspense fallback={<div className="absolute inset-0 grid place-items-center text-muted text-sm">Loading 3D machine…</div>}>
              <RaffleMachine3D idle compact />
            </Suspense>
          </div>
        </section>
      ) : (
        <section className="rr-card">
          <EmptyState
            icon={CalendarDays}
            title="Create your first event"
            text="Set up an event with its theme, logo and prizes, then add participants and start drawing."
            action={
              <>
                <button className="rr-btn rr-btn-primary" onClick={() => navigate('/events', { state: { create: true } })}>
                  <Plus size={16} /> Create Event
                </button>
                <button className="rr-btn" onClick={actions.loadDemo}>
                  <Sparkles size={16} /> Load demo event
                </button>
              </>
            }
          />
        </section>
      )}

      {/* Stats */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-4" aria-label="Totals">
        <StatCard icon={CalendarDays} label="Total Events" value={totals.events} hint={`${state.events.filter((e) => e.archived).length} archived`} onClick={() => navigate('/events')} />
        <StatCard icon={Users} label="Total Participants" value={totals.participants} hint={stats ? `${stats.participants} in active event` : 'Across all events'} delay={0.05} onClick={() => navigate('/participants')} />
        <StatCard icon={Trophy} label="Total Winners" value={totals.winners} hint={stats ? `${stats.winners} in active event` : 'Across all events'} delay={0.1} onClick={() => navigate('/winners')} />
        <StatCard icon={Gift} label="Total Prizes" value={totals.prizes} hint={stats ? `${stats.remainingUnits} left in active event` : 'Prize units'} delay={0.15} onClick={() => navigate('/prizes')} />
      </section>

      <div className="grid xl:grid-cols-3 gap-6">
        {/* Event overview */}
        <section className="rr-card p-6 xl:col-span-1" aria-labelledby="ov-title">
          <h3 id="ov-title" className="font-display text-lg font-semibold mb-4">
            Event Overview
          </h3>
          {stats ? (
            <div className="space-y-4">
              <Progress label="Prizes awarded" value={stats.prizeUnits - stats.remainingUnits} total={stats.prizeUnits} />
              <Progress label="Prizes claimed" value={stats.claimed} total={stats.winners} tone="bg-emerald-500" />
              <Progress label="Participants who won" value={stats.winners} total={stats.participants} tone="bg-secondary" />
              <div className="pt-2">
                <div className="rr-label">Participants by category</div>
                {byCategory.length ? (
                  <ul className="space-y-2 mt-2">
                    {byCategory.map(([cat, n]) => (
                      <li key={cat} className="flex items-center gap-3 text-sm">
                        <span className="w-28 truncate text-muted">{cat}</span>
                        <span className="flex-1 h-1.5 rounded-full bg-surface-2 overflow-hidden">
                          <span className="block h-full bg-accent" style={{ width: `${(n / stats.participants) * 100}%` }} />
                        </span>
                        <span className="w-8 text-right font-semibold">{n}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted mt-2">No participants yet.</p>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted">Select an event to see its overview.</p>
          )}
        </section>

        {/* Recent winners */}
        <section className="rr-card p-6 xl:col-span-1" aria-labelledby="rw-title">
          <div className="flex items-center justify-between mb-4">
            <h3 id="rw-title" className="font-display text-lg font-semibold">
              Recent Winners
            </h3>
            <Link to="/winners" className="text-xs text-primary flex items-center gap-1">
              View all <ArrowRight size={12} />
            </Link>
          </div>
          {recentWinners.length ? (
            <ul className="space-y-3">
              {recentWinners.map((w) => (
                <motion.li key={w.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3">
                  <Avatar person={{ firstName: w.name }} photoId={w.photoId} size={38} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm truncate">{w.name}</div>
                    <div className="text-xs text-muted truncate">{w.prizeName || 'No prize'} · {eventName(w.eventId)}</div>
                  </div>
                  <span className="rr-chip">#{w.ticket}</span>
                </motion.li>
              ))}
            </ul>
          ) : (
            <EmptyState compact icon={Trophy} title="No winners yet" text="Winners will appear here after your first draw." />
          )}
        </section>

        {/* Quick actions */}
        <section className="rr-card p-6 xl:col-span-1" aria-labelledby="qa-title">
          <h3 id="qa-title" className="font-display text-lg font-semibold mb-4">
            Quick Actions
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {quick.map(({ label, icon: Icon, onClick, disabled }) => (
              <button key={label} onClick={onClick} disabled={disabled} className="rr-btn !rounded-2xl !flex-col !py-4 !gap-2 !whitespace-normal">
                <Icon size={20} className="text-primary" />
                <span className="text-xs">{label}</span>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Recent events */}
      <section className="rr-card p-6" aria-labelledby="re-title">
        <div className="flex items-center justify-between mb-4">
          <h3 id="re-title" className="font-display text-lg font-semibold">
            Recent Events
          </h3>
          <Link to="/events" className="text-xs text-primary flex items-center gap-1">
            Manage events <ArrowRight size={12} />
          </Link>
        </div>
        {recentEvents.length ? (
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {recentEvents.map((ev) => {
              const s = eventStats({ eventId: ev.id, ...state })
              const isActive = ev.id === state.activeEventId
              return (
                <div key={ev.id} className={`rounded-2xl border p-4 bg-surface ${isActive ? 'border-primary/60' : 'border-line'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{ev.name}</div>
                      <div className="text-xs text-muted">{formatDate(ev.date)}</div>
                    </div>
                    {ev.archived ? <span className="rr-chip">Archived</span> : isActive ? <span className="rr-chip !text-primary !border-primary/40">Active</span> : null}
                  </div>
                  <div className="flex gap-4 text-xs text-muted mt-3">
                    <span>{s.participants} people</span>
                    <span>{s.winners} winners</span>
                    <span>{s.prizeUnits} prizes</span>
                  </div>
                  {!isActive && !ev.archived && (
                    <button className="rr-btn rr-btn-sm mt-3 w-full" onClick={() => actions.setActiveEvent(ev.id)}>
                      Set as active
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <EmptyState compact icon={CalendarDays} title="No events yet" />
        )}
      </section>

      {recentWinners.length > 0 && (
        <p className="text-xs text-muted text-center">
          Last draw: {formatDateTime(recentWinners[0].createdAt)} · {modeLabel(recentWinners[0].mode)}
        </p>
      )}
    </div>
  )
}
