import Swal from 'sweetalert2'

/** SweetAlert2 wrappers styled to match the active theme (see .rr-swal in index.css). */
const base = Swal.mixin({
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

const toast = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 2600,
  timerProgressBar: true,
  customClass: { popup: 'rr-swal rr-toast' },
})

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
