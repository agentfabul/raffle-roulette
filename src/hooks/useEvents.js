import { useMemo } from 'react'
import { useStore } from '../store/StoreContext.jsx'
import { resolveTheme } from '../theme/themes.js'

export function useEvents() {
  const { state, actions } = useStore()
  const events = state.events
  const active = useMemo(() => events.find((e) => e.id === state.activeEventId) || null, [events, state.activeEventId])
  const theme = useMemo(() => resolveTheme(active, state.customThemes), [active, state.customThemes])
  return {
    events,
    activeEvents: events.filter((e) => !e.archived),
    archivedEvents: events.filter((e) => e.archived),
    activeEvent: active,
    activeEventId: state.activeEventId,
    theme,
    customThemes: state.customThemes,
    ...actions,
  }
}
