/**
 * Optional local admin PIN.
 * IMPORTANT: this is a convenience lock for shared screens at a live event.
 * It is NOT secure authentication — anyone with access to this browser's
 * developer tools or storage can bypass it.
 */
import { Swal } from './notify.js'

/* Slow down PIN guessing: after MAX_ATTEMPTS wrong tries, block entry for LOCK_MS.
   Kept in localStorage so reloading the page does not reset the counter. */
const LOCK_KEY = 'raffle-roulette:pin-guard'
const MAX_ATTEMPTS = 5
const LOCK_MS = 60_000

function readGuard() {
  try {
    const g = JSON.parse(localStorage.getItem(LOCK_KEY) || '{}')
    return { fails: Number(g.fails) || 0, until: Number(g.until) || 0 }
  } catch {
    return { fails: 0, until: 0 }
  }
}
function writeGuard(g) {
  try {
    localStorage.setItem(LOCK_KEY, JSON.stringify(g))
  } catch {
    /* storage full or blocked: the lockout just won't persist */
  }
}
/** Seconds left on a PIN lockout, or 0. */
export function pinLockSeconds() {
  return Math.max(0, Math.ceil((readGuard().until - Date.now()) / 1000))
}

export async function hashPin(pin) {
  const data = new TextEncoder().encode(`raffle-roulette:${pin}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Ask for the PIN when one is configured. Resolves true when allowed.
 * `store` is the value from useStore().
 */
export async function requirePin(store, reason = 'This action is protected.') {
  const { state, runtime, actions } = store
  const pinHash = state.settings.admin.pinHash
  if (!pinHash) return true
  if (runtime.adminUnlockedUntil > Date.now()) return true
  const res = await Swal.fire({
    title: 'Admin PIN required',
    text: reason,
    input: 'password',
    inputAttributes: { inputmode: 'numeric', autocomplete: 'off', maxlength: '12', 'aria-label': 'Admin PIN' },
    showCancelButton: true,
    confirmButtonText: 'Unlock',
    inputValidator: async (v) => {
      const wait = pinLockSeconds()
      if (wait) return `Too many wrong attempts. Try again in ${wait} s.`
      if (!v) return 'Enter the PIN'
      if ((await hashPin(v)) !== pinHash) {
        const g = readGuard()
        const fails = g.fails + 1
        if (fails >= MAX_ATTEMPTS) {
          writeGuard({ fails: 0, until: Date.now() + LOCK_MS })
          return `Too many wrong attempts. PIN entry is locked for ${LOCK_MS / 1000} s.`
        }
        writeGuard({ fails, until: 0 })
        return `Incorrect PIN (${MAX_ATTEMPTS - fails} attempt${MAX_ATTEMPTS - fails === 1 ? '' : 's'} left)`
      }
      writeGuard({ fails: 0, until: 0 })
      return null
    },
  })
  if (res.isConfirmed) {
    actions.unlockAdmin(5)
    return true
  }
  return false
}
