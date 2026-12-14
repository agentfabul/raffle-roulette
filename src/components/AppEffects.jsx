import { useEffect } from 'react'
import { useStore } from '../store/StoreContext.jsx'
import { sound, SOUND_EFFECTS } from '../utils/sound.js'
import { getMedia, requestPersistence } from '../utils/storage.js'

/** Keeps the sound engine in sync with settings and loads custom sounds. */
export default function AppEffects() {
  const { state } = useStore()
  const s = state.settings.sounds
  useEffect(() => {
    sound.configure({
      volume: s.volume,
      muted: s.muted,
      enabled: Object.fromEntries(SOUND_EFFECTS.map((e) => [e.id, s[e.id] !== false])),
    })
  }, [s])

  const customKey = JSON.stringify(s.custom || {})
  useEffect(() => {
    const custom = JSON.parse(customKey)
    SOUND_EFFECTS.forEach(async ({ id }) => {
      const mid = custom[id]
      sound.setCustom(id, mid ? await getMedia(mid).catch(() => null) : null)
    })
  }, [customKey])

  useEffect(() => {
    requestPersistence().catch(() => {})
  }, [])
  return null
}
