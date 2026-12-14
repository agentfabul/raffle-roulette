import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useStore } from '../store/StoreContext.jsx'
import { applyTheme, resolveTheme } from './themes.js'

const ThemeCtx = createContext(null)

/**
 * Applies the active event's theme to the whole app.
 * Pages can temporarily preview another event's (or a draft) theme via setPreview().
 */
export function ThemeProvider({ children }) {
  const { state } = useStore()
  const [preview, setPreview] = useState(null) // event-like object or null
  const active = state.events.find((e) => e.id === state.activeEventId) || null
  const theme = useMemo(() => resolveTheme(preview || active, state.customThemes), [preview, active, state.customThemes])
  const mode = state.settings.ui.mode

  useEffect(() => {
    applyTheme(theme, mode)
  }, [theme, mode])

  const value = useMemo(() => ({ theme, setPreview, previewing: !!preview }), [theme, preview])
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>
}

export function useTheme() {
  return useContext(ThemeCtx)
}
