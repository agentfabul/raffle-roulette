/**
 * Local-only persistence.
 *  - Structured app data (events, participants, prizes, winners, settings…) → localStorage
 *  - Larger binary-ish media (images, custom sounds as data URLs) → IndexedDB
 * Nothing ever leaves the browser.
 */

export const STORAGE_KEY = 'raffle-roulette:v1'

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch (err) {
    console.error('Could not read saved data', err)
    return null
  }
}

/** Returns true on success, false when storage is full or unavailable. */
export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch (err) {
    console.error('Could not save data', err)
    return false
  }
}

export function clearState() {
  localStorage.removeItem(STORAGE_KEY)
}

/* ---------------------------- IndexedDB media ---------------------------- */

const DB_NAME = 'raffle-roulette-media'
const STORE = 'media'
let dbPromise = null

function openDB() {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in globalThis)) return reject(new Error('IndexedDB is not available'))
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return dbPromise
}

function tx(mode, fn) {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const t = db.transaction(STORE, mode)
        const store = t.objectStore(STORE)
        const result = fn(store)
        t.oncomplete = () => resolve(result?.result ?? result)
        t.onerror = () => reject(t.error)
        t.onabort = () => reject(t.error)
      }),
  )
}

const memoryCache = new Map()

export async function putMedia(id, dataUrl) {
  memoryCache.set(id, dataUrl)
  await tx('readwrite', (s) => s.put(dataUrl, id))
  return id
}

export async function getMedia(id) {
  if (!id) return null
  if (memoryCache.has(id)) return memoryCache.get(id)
  const value = await tx('readonly', (s) => s.get(id))
  if (value) memoryCache.set(id, value)
  return value ?? null
}

export async function deleteMedia(id) {
  if (!id) return
  memoryCache.delete(id)
  await tx('readwrite', (s) => s.delete(id))
}

export async function getAllMedia() {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const out = {}
    const req = db.transaction(STORE).objectStore(STORE).openCursor()
    req.onsuccess = () => {
      const cursor = req.result
      if (cursor) {
        out[cursor.key] = cursor.value
        cursor.continue()
      } else resolve(out)
    }
    req.onerror = () => reject(req.error)
  })
}

export async function clearMedia() {
  memoryCache.clear()
  await tx('readwrite', (s) => s.clear())
}

/** Rough storage usage estimate, if the browser supports it. */
export async function estimateStorage() {
  if (navigator.storage?.estimate) {
    const { usage, quota } = await navigator.storage.estimate()
    return { usage, quota }
  }
  return null
}

/** Ask the browser not to evict our data under storage pressure. */
export async function requestPersistence() {
  if (navigator.storage?.persist) return navigator.storage.persist()
  return false
}
