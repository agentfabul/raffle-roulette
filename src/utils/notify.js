import Swal from 'sweetalert2'
import { escapeHtml } from './escape.js'

/**
 * SweetAlert2 renders `title` and select `inputOptions` as HTML. Our titles often
 * contain user data (names from imports, event and prize names), so send titles as
 * plain text and escape option labels. `html` bodies must escape their own values.
 */
function harden(opts) {
  if (!opts || typeof opts !== 'object') return opts
  const o = { ...opts }
  if (typeof o.title === 'string' && o.titleText === undefined) {
    o.titleText = o.title
    delete o.title
  }
  if (o.inputOptions && typeof o.inputOptions === 'object' && !(o.inputOptions instanceof Map) && typeof o.inputOptions.then !== 'function') {
    o.inputOptions = Object.fromEntries(Object.entries(o.inputOptions).map(([k, v]) => [k, typeof v === 'string' ? escapeHtml(v) : v]))
  }
  return o
}

/** SweetAlert2 wrappers styled to match the active theme (see .rr-swal in index.css). */
const rawBase = Swal.mixin({
  customClass: {
    popup: 'rr-swal',
    confirmButton: 'rr-btn rr-btn-primary',
    cancelButton: 'rr-btn rr-btn-ghost',
    denyButton: 'rr-btn rr-btn-danger',
    input: 'rr-input',
  },
  buttonsStyling: false,
  reverseButtons: true,
})

const rawToast = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 2600,
  timerProgressBar: true,
  customClass: { popup: 'rr-swal rr-toast' },
})

const base = { fire: (opts) => rawBase.fire(harden(opts)) }
const toast = { fire: (opts) => rawToast.fire(harden(opts)) }

export const toastSuccess = (title) => toast.fire({ icon: 'success', title })
export const toastError = (title) => toast.fire({ icon: 'error', title, timer: 4500 })
export const toastInfo = (title) => toast.fire({ icon: 'info', title })

export async function confirmDialog({ title, text, html, confirmText = 'Confirm', danger = false, icon = 'warning' }) {
  const res = await base.fire({
    title,
    text,
    html,
    icon,
    showCancelButton: true,
    confirmButtonText: confirmText,
    customClass: {
      popup: 'rr-swal',
      confirmButton: danger ? 'rr-btn rr-btn-danger' : 'rr-btn rr-btn-primary',
      cancelButton: 'rr-btn rr-btn-ghost',
    },
  })
  return res.isConfirmed
}

export async function alertDialog({ title, text, html, icon = 'info' }) {
  await base.fire({ title, text, html, icon, confirmButtonText: 'OK' })
}

export async function promptDialog({ title, text, input = 'text', inputValue = '', placeholder = '', confirmText = 'Save', validator, inputAttributes }) {
  const res = await base.fire({
    title,
    text,
    input,
    inputValue,
    inputPlaceholder: placeholder,
    inputAttributes,
    showCancelButton: true,
    confirmButtonText: confirmText,
    inputValidator: validator,
  })
  return res.isConfirmed ? res.value : null
}

export { base as Swal }
