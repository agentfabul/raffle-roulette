import { useMemo } from 'react'
import { useStore } from '../store/StoreContext.jsx'
import { duplicateNames, duplicateTickets } from '../utils/participants.js'

export function useParticipants(eventId) {
  const { state, runtime, actions } = useStore()
  const id = eventId ?? state.activeEventId
  const participants = useMemo(() => state.participants.filter((p) => p.eventId === id), [state.participants, id])
  const dupTickets = useMemo(() => duplicateTickets(participants), [participants])
  const dupNames = useMemo(() => duplicateNames(participants), [participants])
  const winnerIds = useMemo(() => new Set(state.winners.filter((w) => w.eventId === id).map((w) => w.participantId)), [state.winners, id])
  const locked = runtime.drawing && state.settings.admin.lockDuringDraw
  return {
    eventId: id,
    participants,
    categories: state.categories,
    duplicateTickets: dupTickets,
    duplicateNames: dupNames,
    winnerIds,
    locked,
    addParticipants: (drafts) => actions.addParticipants(id, drafts),
    updateParticipant: actions.updateParticipant,
    deleteParticipants: actions.deleteParticipants,
    clearParticipants: () => actions.clearParticipants(id),
    addCategory: actions.addCategory,
    removeCategory: actions.removeCategory,
  }
}
