/**
 * Optional local admin PIN.
 * IMPORTANT: this is a convenience lock for shared screens at a live event.
 * It is NOT secure authentication — anyone with access to this browser's
 * developer tools or storage can bypass it.
 */
import { Swal } from './notify.js'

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
      if (!v) return 'Enter the PIN'
      if ((await hashPin(v)) !== pinHash) return 'Incorrect PIN'
      return null
    },
  })
  if (res.isConfirmed) {
    actions.unlockAdmin(5)
    return true
  }
  return false
}
