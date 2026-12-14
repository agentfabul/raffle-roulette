/**
 * Escape text for safe use inside an HTML string.
 * Use it whenever user data (names, tickets, prize or event names, anything
 * imported from CSV/Excel or a backup file) is placed into HTML: SweetAlert2
 * `html`, print windows, etc. React JSX escapes on its own; this is for the rest.
 */
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
}
