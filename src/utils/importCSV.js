import Papa from 'papaparse'
import { rowsToParticipants } from './participants.js'

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024

/** Parse a CSV File into participant drafts. */
export function importCSV(file) {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_IMPORT_BYTES) return reject(new Error('CSV file is larger than 5 MB.'))
    Papa.parse(file, {
      skipEmptyLines: true,
      complete: (res) => resolve(rowsToParticipants(res.data)),
      error: (err) => reject(err),
    })
  })
}

/** Parse the first sheet of an .xlsx file into participant drafts (loaded on demand). */
export async function importExcel(file) {
  if (file.size > MAX_IMPORT_BYTES) throw new Error('Excel file is larger than 5 MB.')
  if (!/\.xlsx$/i.test(file.name)) throw new Error('Only .xlsx Excel files are supported. Save older .xls files as .xlsx or CSV.')
  const { readSheet } = await import('read-excel-file/browser')
  const rows = await readSheet(file)
  return rowsToParticipants(rows)
}

export function importSpreadsheet(file) {
  return /\.xlsx$/i.test(file.name) ? importExcel(file) : importCSV(file)
}
