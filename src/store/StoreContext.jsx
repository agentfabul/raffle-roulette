import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { loadState, saveState, deleteMedia, clearMedia, clearState, putMedia, getMedia, STORAGE_KEY } from '../utils/storage.js'
import { uid } from '../utils/randomPicker.js'
import { generateTickets } from '../utils/participants.js'
import { emptyState, hydrate, newEvent, demoData } from './defaults.js'
import { toastError } from '../utils/notify.js'

const StoreContext = createContext(null)

function initialState() {
  const saved = loadState()
  if (saved) return hydrate(saved)
  // First visit: start with a demo event so every screen has something to show.
  const s = emptyState()
  const demo = demoData()
  return { ...s, events: [demo.event], activeEventId: demo.event.id, participants: demo.participants, prizes: demo.prizes }
}

const now = () => new Date().toISOString()

export function StoreProvider({ children }) {
  const [state, setState] = useState(initialState)
  const [runtime, setRuntime] = useState({ drawing: false, adminUnlockedUntil: 0 })
  const stateRef = useRef(state)
  stateRef.current = state

  // Debounced persistence to localStorage.
  const saveTimer = useRef(null)
  const warned = useRef(false)
  useEffect(() => {
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      const ok = saveState(state)
      if (!ok && !warned.current) {
        warned.current = true
        toastError('Browser storage is full. Export a backup and remove unused images or events.')
      }
      if (ok) warned.current = false
    }, 250)
    return () => clearTimeout(saveTimer.current)
  }, [state])

  // Keep several tabs of this app in sync (e.g. admin tab + presentation window).
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return
      try {
        const incoming = JSON.parse(e.newValue)
        if (JSON.stringify(stateRef.current) === e.newValue) return
        clearTimeout(saveTimer.current)
        setState(hydrate(incoming))
      } catch {
        /* ignore malformed writes */
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Flush on tab close so nothing is lost mid-debounce.
  useEffect(() => {
    const flush = () => saveState(stateRef.current)
    window.addEventListener('beforeunload', flush)
    return () => window.removeEventListener('beforeunload', flush)
  }, [])

  const update = useCallback((fn) => setState((s) => ({ ...s, ...fn(s) })), [])
  const dropMedia = (ids) => ids.filter(Boolean).forEach((id) => deleteMedia(id).catch(() => {}))

  const actions = useMemo(
    () => ({
      /* ------------------------------- events ------------------------------- */
      createEvent(data) {
        const ev = newEvent(data)
        update((s) => ({ events: [ev, ...s.events], activeEventId: s.activeEventId || ev.id }))
        return ev
      },
      updateEvent(id, patch) {
        update((s) => ({ events: s.events.map((e) => (e.id === id ? { ...e, ...patch, updatedAt: now() } : e)) }))
      },
      deleteEvent(id) {
        const s = stateRef.current
        const ev = s.events.find((e) => e.id === id)
        dropMedia([
          ev?.logoId,
          ev?.backgroundId,
          ...s.participants.filter((p) => p.eventId === id).map((p) => p.photoId),
          ...s.prizes.filter((p) => p.eventId === id).map((p) => p.imageId),
        ])
        update((st) => {
          const events = st.events.filter((e) => e.id !== id)
          return {
            events,
            participants: st.participants.filter((p) => p.eventId !== id),
            prizes: st.prizes.filter((p) => p.eventId !== id),
            winners: st.winners.filter((w) => w.eventId !== id),
            history: st.history.filter((h) => h.eventId !== id),
            activeEventId: st.activeEventId === id ? (events.find((e) => !e.archived)?.id ?? null) : st.activeEventId,
          }
        })
      },
      duplicateEvent(id, { includeParticipants = false } = {}) {
        const s = stateRef.current
        const src = s.events.find((e) => e.id === id)
        if (!src) return null
        const copy = { ...src, id: uid('ev_'), name: `${src.name} (Copy)`, archived: false, createdAt: now(), updatedAt: now() }
        // Media is shared by reference id; copies point at the same stored image.
        const srcPrizes = s.prizes.filter((p) => p.eventId === id)
        const prizes = srcPrizes.map((p) => ({ ...p, id: uid('pr_'), eventId: copy.id, imageId: null }))
        const participants = includeParticipants
          ? s.participants.filter((p) => p.eventId === id).map((p) => ({ ...p, id: uid('p_'), eventId: copy.id, photoId: null }))
          : []
        copy.logoId = null
        copy.backgroundId = null
        update((st) => ({ events: [copy, ...st.events], prizes: [...st.prizes, ...prizes], participants: [...st.participants, ...participants] }))
        // Re-store media under new ids so deleting one event never breaks the other.
        const cloneMedia = async (srcId, apply) => {
          if (!srcId) return
          const data = await getMedia(srcId)
          if (!data) return
          const newId = uid('m_')
          await putMedia(newId, data)
          apply(newId)
        }
        cloneMedia(src.logoId, (mid) => actions.updateEvent(copy.id, { logoId: mid }))
        cloneMedia(src.backgroundId, (mid) => actions.updateEvent(copy.id, { backgroundId: mid }))
        srcPrizes.forEach((p, i) => cloneMedia(p.imageId, (mid) => actions.updatePrize(prizes[i].id, { imageId: mid })))
        return copy
      },
      archiveEvent(id) {
        update((s) => {
          const events = s.events.map((e) => (e.id === id ? { ...e, archived: true, updatedAt: now() } : e))
          return { events, activeEventId: s.activeEventId === id ? (events.find((e) => !e.archived)?.id ?? null) : s.activeEventId }
        })
      },
      restoreEvent(id) {
        update((s) => ({ events: s.events.map((e) => (e.id === id ? { ...e, archived: false, updatedAt: now() } : e)) }))
      },
      setActiveEvent(id) {
        update((s) => ({ activeEventId: id, settings: { ...s.settings, raffle: { ...s.settings.raffle, categories: [], prizeOverrideId: null } } }))
      },
      /** Wipe winners and history for one event (participants & prizes stay). */
      resetEventDraws(eventId) {
        update((s) => ({ winners: s.winners.filter((w) => w.eventId !== eventId), history: s.history.filter((h) => h.eventId !== eventId) }))
      },

      /* ---------------------------- participants ---------------------------- */
      addParticipants(eventId, drafts) {
        const s = stateRef.current
        const existing = s.participants.filter((p) => p.eventId === eventId)
        const needTickets = drafts.filter((d) => !String(d.ticket || '').trim()).length
        const tickets = generateTickets([...existing, ...drafts.filter((d) => d.ticket)], needTickets)
        let ti = 0
        const created = drafts.map((d) => ({
          id: uid('p_'),
          eventId,
          firstName: (d.firstName || '').trim(),
          lastName: (d.lastName || '').trim(),
          ticket: String(d.ticket || '').trim() || tickets[ti++],
          category: (d.category || '').trim(),
          department: (d.department || '').trim(),
          photoId: d.photoId || null,
          createdAt: now(),
        }))
        const newCats = [...new Set(created.map((p) => p.category).filter(Boolean))]
        update((st) => ({
          participants: [...st.participants, ...created],
          categories: [...st.categories, ...newCats.filter((c) => !st.categories.includes(c))],
        }))
        return created
      },
      updateParticipant(id, patch) {
        update((s) => ({
          participants: s.participants.map((p) => (p.id === id ? { ...p, ...patch } : p)),
          categories: patch.category && !s.categories.includes(patch.category) ? [...s.categories, patch.category] : s.categories,
        }))
      },
      deleteParticipants(ids) {
        const set = new Set(ids)
        dropMedia(stateRef.current.participants.filter((p) => set.has(p.id)).map((p) => p.photoId))
        // Removing them from `participants` removes them from every eligible pool.
        update((s) => ({ participants: s.participants.filter((p) => !set.has(p.id)) }))
      },
      clearParticipants(eventId) {
        dropMedia(stateRef.current.participants.filter((p) => p.eventId === eventId).map((p) => p.photoId))
        update((s) => ({ participants: s.participants.filter((p) => p.eventId !== eventId) }))
      },
      addCategory(name) {
        const n = name.trim()
        if (!n) return
        update((s) => (s.categories.includes(n) ? {} : { categories: [...s.categories, n] }))
      },
      removeCategory(name) {
        update((s) => ({ categories: s.categories.filter((c) => c !== name) }))
      },

      /* -------------------------------- prizes ------------------------------- */
      addPrize(eventId, data) {
        const s = stateRef.current
        const seq = s.prizes.filter((p) => p.eventId === eventId).reduce((m, p) => Math.max(m, p.sequence ?? 0), -1) + 1
        const prize = { id: uid('pr_'), eventId, tier: '', name: 'New Prize', description: '', quantity: 1, imageId: null, sequence: seq, createdAt: now(), ...data }
        update((st) => ({ prizes: [...st.prizes, prize] }))
        return prize
      },
      updatePrize(id, patch) {
        update((s) => ({ prizes: s.prizes.map((p) => (p.id === id ? { ...p, ...patch } : p)) }))
      },
      deletePrize(id) {
        dropMedia([stateRef.current.prizes.find((p) => p.id === id)?.imageId])
        update((s) => ({
          prizes: s.prizes.filter((p) => p.id !== id),
          winners: s.winners.map((w) => (w.prizeId === id ? { ...w, prizeId: null } : w)),
        }))
      },
      movePrize(id, dir) {
        update((s) => {
          const target = s.prizes.find((p) => p.id === id)
          if (!target) return {}
          const list = s.prizes.filter((p) => p.eventId === target.eventId).sort((a, b) => a.sequence - b.sequence)
          const i = list.findIndex((p) => p.id === id)
          const j = i + dir
          if (j < 0 || j >= list.length) return {}
          ;[list[i], list[j]] = [list[j], list[i]]
          const order = new Map(list.map((p, k) => [p.id, k]))
          return { prizes: s.prizes.map((p) => (order.has(p.id) ? { ...p, sequence: order.get(p.id) } : p)) }
        })
      },

      /* ------------------------------- winners ------------------------------- */
      /** entries: [{ participant|null, ticket, name, prize|null, mode }] */
      recordWinners(eventId, entries) {
        const s = stateRef.current
        const ev = s.events.find((e) => e.id === eventId)
        let drawNo = s.history.filter((h) => h.eventId === eventId).reduce((m, h) => Math.max(m, h.drawNumber || 0), 0)
        const at = now()
        const winners = []
        const history = []
        for (const e of entries) {
          drawNo++
          const w = {
            id: uid('w_'),
            eventId,
            participantId: e.participant?.id || null,
            name: e.name,
            ticket: e.ticket,
            category: e.participant?.category || '',
            department: e.participant?.department || '',
            photoId: e.participant?.photoId || null,
            prizeId: e.prize?.id || null,
            prizeName: e.prize ? (e.prize.tier ? `${e.prize.tier} — ${e.prize.name}` : e.prize.name) : '',
            mode: e.mode,
            drawNumber: drawNo,
            claimed: false,
            createdAt: at,
          }
          winners.push(w)
          history.push({
            id: uid('h_'),
            eventId,
            eventName: ev?.name || '',
            drawNumber: drawNo,
            winnerId: w.id,
            winnerName: w.name,
            ticket: w.ticket,
            prizeName: w.prizeName,
            mode: e.mode,
            createdAt: at,
            status: 'valid',
          })
        }
        update((st) => ({ winners: [...st.winners, ...winners], history: [...st.history, ...history] }))
        return winners
      },
      deleteWinner(id, status = 'removed') {
        update((s) => ({
          winners: s.winners.filter((w) => w.id !== id),
          history: s.history.map((h) => (h.winnerId === id ? { ...h, status } : h)),
        }))
      },
      setClaimed(id, claimed) {
        update((s) => ({ winners: s.winners.map((w) => (w.id === id ? { ...w, claimed, claimedAt: claimed ? now() : null } : w)) }))
      },
      assignPrize(winnerId, prize) {
        const prizeName = prize ? (prize.tier ? `${prize.tier} — ${prize.name}` : prize.name) : ''
        update((s) => ({
          winners: s.winners.map((w) => (w.id === winnerId ? { ...w, prizeId: prize?.id || null, prizeName } : w)),
          history: s.history.map((h) => (h.winnerId === winnerId ? { ...h, prizeName } : h)),
        }))
      },

      /* ------------------------------- history ------------------------------- */
      deleteHistory(ids) {
        const set = new Set(ids)
        update((s) => ({ history: s.history.filter((h) => !set.has(h.id)) }))
      },

      /* ------------------------------- themes -------------------------------- */
      saveCustomTheme(theme) {
        const t = { id: uid('th_'), createdAt: now(), ...theme, custom: true }
        update((s) => ({ customThemes: [...s.customThemes, t] }))
        return t
      },
      deleteCustomTheme(id) {
        update((s) => ({ customThemes: s.customThemes.filter((t) => t.id !== id) }))
      },

      /* ------------------------------ settings ------------------------------- */
      updateSettings(section, patch) {
        update((s) => ({ settings: { ...s.settings, [section]: typeof patch === 'function' ? patch(s.settings[section]) : { ...s.settings[section], ...patch } } }))
      },
      setSetting(key, value) {
        update((s) => ({ settings: { ...s.settings, [key]: value } }))
      },

      /* ---------------------------- backup / reset --------------------------- */
      replaceAll(next) {
        setState(hydrate(next))
      },
      async resetAll() {
        await clearMedia().catch(() => {})
        clearState()
        setState(emptyState())
      },
      loadDemo() {
        const demo = demoData()
        update((s) => ({
          events: [demo.event, ...s.events],
          participants: [...s.participants, ...demo.participants],
          prizes: [...s.prizes, ...demo.prizes],
          activeEventId: demo.event.id,
        }))
      },

      /* ------------------------------- runtime ------------------------------- */
      setDrawing(drawing) {
        setRuntime((r) => ({ ...r, drawing }))
      },
      unlockAdmin(minutes = 5) {
        setRuntime((r) => ({ ...r, adminUnlockedUntil: Date.now() + minutes * 60000 }))
      },
      lockAdmin() {
        setRuntime((r) => ({ ...r, adminUnlockedUntil: 0 }))
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [update],
  )

  const value = useMemo(() => ({ state, runtime, actions, stateRef }), [state, runtime, actions])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>')
  return ctx
}
