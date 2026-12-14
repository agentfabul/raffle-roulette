import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../store/StoreContext.jsx'
import { pickWinners, secureRandomRange, uid } from '../utils/randomPicker.js'
import { fullName } from '../utils/participants.js'
import { allocatePrizes, currentPrize, eligibleParticipants, eventPrizes, prizeRemaining } from '../utils/raffleLogic.js'
import { sound } from '../utils/sound.js'
import { alertDialog } from '../utils/notify.js'

/**
 * The drawing engine shared by every mode and by presentation mode.
 *
 * Flow:  idle → start() picks winners with Web Crypto → 'spinning' (animation
 * visualises the already-chosen winner) → complete() records winners →
 * 'reveal' (announcement) → closeReveal() → idle (or auto next draw).
 */
export function useRaffle(eventIdOverride) {
  const { state, actions } = useStore()
  const eventId = eventIdOverride || state.activeEventId
  const event = state.events.find((e) => e.id === eventId) || null
  const settings = state.settings.raffle

  const prizes = useMemo(() => eventPrizes(state.prizes, eventId), [state.prizes, eventId])
  const eventWinners = useMemo(() => state.winners.filter((w) => w.eventId === eventId), [state.winners, eventId])
  const pool = useMemo(
    () => eligibleParticipants({ participants: state.participants, winners: state.winners, eventId, settings }),
    [state.participants, state.winners, eventId, settings],
  )
  const totalParticipants = useMemo(() => state.participants.filter((p) => p.eventId === eventId).length, [state.participants, eventId])
  const prize = currentPrize(state.prizes, state.winners, eventId, settings.prizeOverrideId)
  const remainingUnits = prizes.reduce((s, p) => s + prizeRemaining(p, eventWinners), 0)
  const hasPrizes = prizes.length > 0

  const [phase, setPhase] = useState('idle') // idle | spinning | reveal
  const [draw, setDraw] = useState(null)
  const [autoIn, setAutoIn] = useState(null)
  const stopDrum = useRef(() => {})
  const completedFor = useRef(null)

  const start = useCallback(async ({ force = false, count: countOverride, prizeId: fixedPrizeId, excludeIds = [] } = {}) => {
    if (phase !== 'idle' && !force) return false
    if (!event) {
      await alertDialog({ title: 'No event selected', text: 'Create or select an event first.', icon: 'info' })
      return false
    }
    const fixedPrize = fixedPrizeId ? prizes.find((p) => p.id === fixedPrizeId) : null
    if (hasPrizes && !prize && !fixedPrize) {
      await alertDialog({ title: 'All prizes drawn', text: 'Every prize for this event has been awarded. Add more prizes or reset the event to draw again.', icon: 'success' })
      return false
    }
    const mode = settings.mode
    const range = settings.numberRange
    let targets = []
    const excluded = new Set(excludeIds)
    let candidates = excluded.size ? pool.filter((p) => !excluded.has(p.id)) : pool
    const want = Math.max(1, Number(countOverride ?? settings.winnersPerDraw) || 1)

    if (mode === 'number' && !range.useParticipants) {
      // Pure number draw (e.g. paper tickets): unique numbers in range not already drawn.
      const lo = Math.min(range.min, range.max)
      const hi = Math.max(range.min, range.max)
      const used = new Set(eventWinners.map((w) => String(w.ticket)))
      const size = hi - lo + 1
      const count = Math.min(want, size - [...used].filter((t) => +t >= lo && +t <= hi).length, hasPrizes ? remainingUnits : Infinity)
      if (count <= 0) {
        await alertDialog({ title: 'No numbers left', text: 'Every number in this range has already been drawn.', icon: 'info' })
        return false
      }
      const chosen = new Set()
      let guard = 0
      while (chosen.size < count && guard++ < 100000) {
        const n = String(secureRandomRange(lo, hi))
        if (!used.has(n)) chosen.add(n)
      }
      targets = [...chosen].map((n) => ({ participant: null, name: `Ticket #${n}`, ticket: n }))
      candidates = []
    } else {
      if (mode === 'number') {
        candidates = candidates.filter((p) => {
          const n = parseInt(String(p.ticket).replace(/\D/g, ''), 10)
          return Number.isFinite(n) && n >= Math.min(range.min, range.max) && n <= Math.max(range.min, range.max)
        })
      }
      if (!candidates.length) {
        await alertDialog({
          title: 'Nobody is eligible',
          text: totalParticipants
            ? 'No eligible participants match the current filters (category, previous winners or number range).'
            : 'Add participants to this event before drawing.',
          icon: 'warning',
        })
        return false
      }
      const count = Math.min(want, candidates.length, hasPrizes && !fixedPrize ? remainingUnits : Infinity)
      targets = pickWinners(candidates, count).map((p) => ({ participant: p, name: fullName(p), ticket: p.ticket }))
    }

    const allocated = fixedPrize
      ? targets.map(() => fixedPrize)
      : hasPrizes
        ? allocatePrizes(state.prizes, state.winners, eventId, targets.length, settings.prizeOverrideId)
        : []
    targets = targets.map((t, i) => ({ ...t, prize: allocated[i] || null }))

    completedFor.current = null
    setAutoIn(null)
    setDraw({ id: uid('d_'), mode, targets, pool: candidates, duration: Math.max(2, Number(settings.duration) || 6), records: [] })
    setPhase('spinning')
    actions.setDrawing(true)
    stopDrum.current = sound.startDrum()
    return true
  }, [phase, event, hasPrizes, prize, prizes, settings, pool, eventWinners, remainingUnits, totalParticipants, state.prizes, state.winners, eventId, actions])

  /** Quick validity check without dialogs (used before the countdown). */
  const precheck = () => {
    if (!event) return 'no-event'
    if (hasPrizes && !prize) return 'no-prize'
    if (!(settings.mode === 'number' && !settings.numberRange.useParticipants) && !pool.length) return 'no-pool'
    return null
  }

  /** Public entry point: optional 3-2-1 countdown, then start(). */
  const [count, setCount] = useState(null)
  const pending = useRef({})
  const begin = useCallback(
    (opts = {}) => {
      if (phase !== 'idle') return
      const secs = Math.max(0, Math.min(10, Number(settings.countdown) || 0))
      if (precheck() || secs === 0) {
        start(opts)
        return
      }
      pending.current = opts
      setAutoIn(null)
      setPhase('countdown')
      setCount(secs)
      actions.setDrawing(true)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase, settings.countdown, start, actions, event, hasPrizes, prize, pool, settings.mode, settings.numberRange],
  )

  useEffect(() => {
    if (phase !== 'countdown' || count === null) return
    if (count <= 0) {
      setCount(null)
      setPhase('idle')
      startRef.current({ ...pending.current, force: true }).then((ok) => {
        if (!ok) actions.setDrawing(false)
      })
      return
    }
    sound.countdownBeep(count === 1)
    const t = setTimeout(() => setCount((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [phase, count, actions])

  /** Called once by the active mode's animation when it has landed. */
  const drawRef = useRef(null)
  drawRef.current = draw
  const complete = useCallback(() => {
    const d = drawRef.current
    if (!d || completedFor.current === d.id) return
    completedFor.current = d.id
    stopDrum.current()
    const records = actions.recordWinners(
      eventId,
      d.targets.map((t) => ({ participant: t.participant, name: t.name, ticket: t.ticket, prize: t.prize, mode: d.mode })),
    )
    setDraw({ ...d, records })
    setPhase('reveal')
  }, [actions, eventId])

  const closeReveal = useCallback(() => {
    setPhase('idle')
    setDraw(null)
    actions.setDrawing(false)
    if (settings.autoDraw) setAutoIn(Math.max(2, Number(settings.autoDelay) || 5))
  }, [actions, settings.autoDraw, settings.autoDelay])

  const cancelAuto = useCallback(() => setAutoIn(null), [])

  /** "Winner absent": void the record and immediately redraw one person for the same prize. */
  const redraw = useCallback(
    async (record) => {
      actions.deleteWinner(record.id, 'redrawn')
      setPhase('idle')
      setDraw(null)
      const ok = await start({ force: true, count: 1, prizeId: record.prizeId || undefined, excludeIds: [record.participantId].filter(Boolean) })
      if (!ok) actions.setDrawing(false)
    },
    [actions, start],
  )

  // Abort cleanly if the page unmounts mid-draw (nothing is recorded).
  useEffect(
    () => () => {
      stopDrum.current()
      actions.setDrawing(false)
    },
    [actions],
  )

  // Automatic drawing countdown.
  const startRef = useRef(start)
  startRef.current = start
  const beginRef = useRef(null)
  beginRef.current = begin
  useEffect(() => {
    if (autoIn === null) return
    if (autoIn <= 0) {
      setAutoIn(null)
      beginRef.current()
      return
    }
    const t = setTimeout(() => setAutoIn((n) => (n === null ? null : n - 1)), 1000)
    return () => clearTimeout(t)
  }, [autoIn])

  // Stop auto mode once nothing is left to draw.
  const pureNumber = settings.mode === 'number' && !settings.numberRange.useParticipants
  const exhausted = !event || (hasPrizes && !prize) || (!pureNumber && pool.length === 0)
  useEffect(() => {
    if (autoIn !== null && exhausted) setAutoIn(null)
  }, [autoIn, exhausted])

  return {
    event,
    eventId,
    settings,
    prizes,
    prize,
    pool,
    totalParticipants,
    eventWinners,
    remainingUnits,
    hasPrizes,
    phase,
    draw,
    autoIn,
    start,
    begin,
    count,
    complete,
    closeReveal,
    cancelAuto,
    redraw,
    exhausted,
  }
}
