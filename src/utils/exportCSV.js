import { downloadBlob } from './download.js'

function escapeCell(value) {
  if (value === null || value === undefined) return ''
  let s = String(value)
  // Neutralise spreadsheet formula injection.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** columns: [{ key, label, value?(row) }] */
export function toCSV(rows, columns) {
  const header = columns.map((c) => escapeCell(c.label)).join(',')
  const body = rows.map((r) => columns.map((c) => escapeCell(c.value ? c.value(r) : r[c.key])).join(','))
  return [header, ...body].join('\r\n')
}

export function exportCSV(rows, columns, filename) {
  // BOM so Excel opens UTF-8 names correctly.
  downloadBlob('﻿' + toCSV(rows, columns), filename, 'text/csv;charset=utf-8')
}
