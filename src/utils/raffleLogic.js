/** Pure raffle rules shared by every drawing mode (no React, fully testable). */
import { normalizeName, fullName } from './participants.js'

export const DRAW_MODES = [
  { id: 'drum', label: 'Classic 3D Drum', short: 'Drum' },
  { id: 'wheel', label: 'Lucky Wheel', short: 'Wheel' },
  { id: 'slot', label: 'Slot Machine', short: 'Slots' },
  { id: 'mystery', label: 'Mystery Box', short: 'Boxes' },
  { id: 'number', label: 'Random Number', short: 'Number' },
  { id: 'elimination', label: 'Last Person Standing', short: 'Elimination' },
]

export const ANNOUNCE_STYLES = [
  { id: 'spotlight', label: 'Golden spotlight (instant)' },
  { id: 'mystery', label: 'Mystery winner reveal (suspense countdown)' },
  { id: 'lucky-ticket', label: 'Lucky ticket first, then name' },
]

export function modeLabel(id) {
  return DRAW_MODES.find((m) => m.id === id)?.label || id
}

export function prizeLabel(prize) {
  if (!prize) return 'No prize'
  return prize.tier ? `${prize.tier} — ${prize.name}` : prize.name
}

export function eventPrizes(prizes, eventId) {
  return prizes.filter((p) => p.eventId === eventId).sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0))
}

export function prizeAwarded(winners, prizeId) {
  return winners.filter((w) => w.prizeId === prizeId).length
}

export function prizeRemaining(prize, winners) {
  return Math.max(0, (Number(prize.quantity) || 0) - prizeAwarded(winners, prize.id))
}

/**
 * The prize being drawn now: the manual override if it still has stock,
 * otherwise the first prize in the drawing sequence that still has stock.
 */
export function currentPrize(prizes, winners, eventId, overrideId = null) {
  const list = eventPrizes(prizes, eventId)
  const evWinners = winners.filter((w) => w.eventId === eventId)
  const override = overrideId && list.find((p) => p.id === overrideId)
  if (override && prizeRemaining(override, evWinners) > 0) return override
  return list.find((p) => prizeRemaining(p, evWinners) > 0) || null
}

/** Assign prizes to `count` new winners following the sequence (auto progression). */
export function allocatePrizes(prizes, winners, eventId, count, overrideId = null) {
  const out = []
  let simulated = winners.filter((w) => w.eventId === eventId)
  for (let i = 0; i < count; i++) {
    const p = currentPrize(prizes, simulated, eventId, overrideId)
    out.push(p)
    if (p) simulated = [...simulated, { eventId, prizeId: p.id }]
  }
  return out
}

/**
 * Participants who may win the next draw.
 * - Deleted participants are simply not in `participants`, so they can never be drawn.
 * - `categories` empty = everyone.
 * - preventDuplicateWinners: someone who already won in this event is excluded.
 * - excludePreviousEventWinners: names that won in any other event are excluded.
 */
export function eligibleParticipants({ participants, winners, eventId, settings }) {
  const cats = settings?.categories || []
  const evWinners = winners.filter((w) => w.eventId === eventId)
  const wonHere = new Set(evWinners.map((w) => w.participantId).filter(Boolean))
  const wonElsewhere = settings?.excludePreviousEventWinners
    ? new Set(winners.filter((w) => w.eventId !== eventId).map((w) => normalizeName(w.name)))
    : null
  return participants.filter((p) => {
    if (p.eventId !== eventId) return false
    if (cats.length && !cats.includes(p.category)) return false
    if (settings?.preventDuplicateWinners !== false && wonHere.has(p.id)) return false
    if (wonElsewhere && wonElsewhere.has(normalizeName(fullName(p)))) return false
    return true
  })
}

export function nextDrawNumber(history, eventId) {
  return history.filter((h) => h.eventId === eventId).reduce((m, h) => Math.max(m, h.drawNumber || 0), 0) + 1
}

export function eventStats({ eventId, participants, prizes, winners, history }) {
  const ps = participants.filter((p) => p.eventId === eventId)
  const pr = prizes.filter((p) => p.eventId === eventId)
  const ws = winners.filter((w) => w.eventId === eventId)
  const totalPrizeUnits = pr.reduce((s, p) => s + (Number(p.quantity) || 0), 0)
  const claimed = ws.filter((w) => w.claimed).length
  return {
    participants: ps.length,
    prizes: pr.length,
    prizeUnits: totalPrizeUnits,
    remainingUnits: pr.reduce((s, p) => s + prizeRemaining(p, ws), 0),
    winners: ws.length,
    drawings: history.filter((h) => h.eventId === eventId).length,
    claimed,
    unclaimed: ws.filter((w) => w.prizeId).length - claimed,
  }
}
