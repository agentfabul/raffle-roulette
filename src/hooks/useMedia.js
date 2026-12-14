import { useEffect, useState } from 'react'
import { getMedia } from '../utils/storage.js'

/** Resolve a locally stored media id (IndexedDB) to a data URL. */
export function useMedia(id) {
  const [entry, setEntry] = useState({ id: null, url: null })
  useEffect(() => {
    let alive = true
    if (!id) return
    getMedia(id)
      .then((v) => alive && setEntry({ id, url: v }))
      .catch(() => alive && setEntry({ id, url: null }))
    return () => {
      alive = false
    }
  }, [id])
  return id && entry.id === id ? entry.url : null
}
