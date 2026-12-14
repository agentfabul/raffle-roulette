/**
 * Privacy choice for optional, anonymous analytics.
 * Stored on its own key (not in the raffle state) so backups, restores and
 * "Delete all data" do not silently change it. Bump CONSENT_VERSION when the
 * Privacy Policy changes in a way that needs people to choose again.
 */
import { useSyncExternalStore } from 'react'

export const CONSENT_KEY = 'raffle-roulette:consent'
export const CONSENT_VERSION = 1
const EVENT = 'rr-consent-change'

/** True when the browser sends a Global Privacy Control opt-out signal. */
export const gpcEnabled = () => typeof navigator !== 'undefined' && navigator.globalPrivacyControl === true

function read() {
  try {
    const c = JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null')
    if (c && c.version === CONSENT_VERSION && typeof c.analytics === 'boolean') return c
  } catch {
    /* unreadable: treat as no decision */
  }
  return null
}

let cache = read()
let cacheRaw = typeof localStorage !== 'undefined' ? localStorage.getItem(CONSENT_KEY) : null

function snapshot() {
  const raw = localStorage.getItem(CONSENT_KEY)
  if (raw !== cacheRaw) {
    cacheRaw = raw
    cache = read()
  }
  return cache
}

/** Record a choice. `analytics`: true = allow anonymous statistics. */
export function setConsent(analytics) {
  const value = { version: CONSENT_VERSION, analytics: !!analytics, decidedAt: new Date().toISOString() }
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(value))
  } catch {
    /* storage blocked: the choice lasts for this page only */
    cache = value
  }
  window.dispatchEvent(new Event(EVENT))
}

/** Forget the choice so the banner asks again. */
export function resetConsent() {
  try {
    localStorage.removeItem(CONSENT_KEY)
  } catch {
    /* ignore */
  }
  cache = null
  window.dispatchEvent(new Event(EVENT))
}

function subscribe(cb) {
  window.addEventListener(EVENT, cb)
  window.addEventListener('storage', cb) // other tabs
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener('storage', cb)
  }
}

/** { decided, analytics, decidedAt } — analytics is false until someone opts in. */
export function useConsent() {
  const c = useSyncExternalStore(subscribe, snapshot, () => null)
  return { decided: !!c, analytics: !!c?.analytics, decidedAt: c?.decidedAt || null }
}
