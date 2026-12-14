import { useCallback, useRef } from 'react'
import { deleteMedia } from '../utils/storage.js'

/**
 * Tracks images uploaded inside a form so that cancelling never deletes
 * the original media, and saving cleans up replaced / abandoned uploads.
 */
export function useMediaSession() {
  const uploaded = useRef(new Set())
  const track = useCallback((id) => {
    if (id) uploaded.current.add(id)
    return id
  }, [])
  const commit = useCallback((originalIds = [], finalIds = []) => {
    const keep = new Set(finalIds.filter(Boolean))
    ;[...originalIds, ...uploaded.current].forEach((id) => id && !keep.has(id) && deleteMedia(id).catch(() => {}))
    uploaded.current = new Set()
  }, [])
  const discard = useCallback(() => {
    uploaded.current.forEach((id) => deleteMedia(id).catch(() => {}))
    uploaded.current = new Set()
  }, [])
  return { track, commit, discard }
}
