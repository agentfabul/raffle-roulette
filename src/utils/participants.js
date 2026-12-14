/** Pure helpers for participant data (no React). */

export const DEFAULT_CATEGORIES = ['Employees', 'Students', 'Teachers', 'Guests', 'VIP', 'Departments']

export function splitName(full) {
  const parts = String(full || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length <= 1) return { firstName: parts[0] || '', lastName: '' }
  return { firstName: parts.slice(0, -1).join(' '), lastName: parts[parts.length - 1] }
}

export function fullName(p) {
  if (!p) return ''
  return [p.firstName, p.lastName].filter(Boolean).join(' ').trim() || p.fullName || `Ticket #${p.ticket}`
}

export function initials(p) {
  const n = fullName(p)
  return n
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || '')
    .join('')
}

export function normalizeName(s) {
  return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim()
}

/** Next numeric ticket after the highest numeric ticket in `participants`. */
export function nextTicketNumber(participants, pad = 4) {
  let max = 0
  for (const p of participants) {
    const n = parseInt(String(p.ticket).replace(/\D/g, ''), 10)
    if (Number.isFinite(n) && n > max) max = n
  }
  return String(max + 1).padStart(pad, '0')
}

/** Generate `count` sequential ticket numbers that don't collide with existing ones. */
export function generateTickets(participants, count, pad = 4) {
  const used = new Set(participants.map((p) => String(p.ticket)))
  let n = parseInt(nextTicketNumber(participants, pad), 10)
  const out = []
  while (out.length < count) {
    const t = String(n).padStart(pad, '0')
    if (!used.has(t)) {
      out.push(t)
      used.add(t)
    }
    n++
  }
  return out
}

/** Map of ticket -> participants[] for tickets used more than once. */
export function duplicateTickets(participants) {
  const map = new Map()
  for (const p of participants) {
    const k = String(p.ticket || '').trim()
    if (!k) continue
    map.set(k, [...(map.get(k) || []), p])
  }
  return new Map([...map].filter(([, list]) => list.length > 1))
}

export function duplicateNames(participants) {
  const map = new Map()
  for (const p of participants) {
    const k = normalizeName(fullName(p))
    if (!k) continue
    map.set(k, [...(map.get(k) || []), p])
  }
  return new Map([...map].filter(([, list]) => list.length > 1))
}

const HEADER_MATCHERS = {
  firstName: /^(first|first ?name|given ?name|fname|firstname)$/,
  lastName: /^(last|last ?name|surname|family ?name|lname|lastname)$/,
  fullName: /^(name|full ?name|participant|participant ?name|fullname|employee|student|guest)$/,
  ticket: /^(ticket|ticket ?(no|number|#)|no\.?|number|#|id|raffle ?(no|number))$/,
  category: /^(category|group|type|role|classification)$/,
  department: /^(department|dept\.?|section|team|class|division|office|company|grade)$/,
}

function detectHeader(row) {
  const map = {}
  row.forEach((cell, i) => {
    const c = String(cell ?? '').toLowerCase().trim()
    for (const [key, re] of Object.entries(HEADER_MATCHERS)) {
      if (map[key] === undefined && re.test(c)) map[key] = i
    }
  })
  return Object.keys(map).length ? map : null
}

const looksLikeTicket = (v) => /^#?\s*\d{1,10}$/.test(String(v ?? '').trim())

/**
 * Convert spreadsheet-like rows (array of arrays) into participant drafts.
 * Detects a header row when present; otherwise guesses the column layout.
 * Returns drafts WITHOUT ids; ticket may be '' (caller auto-generates).
 */
export function rowsToParticipants(rows) {
  const clean = rows
    .map((r) => (Array.isArray(r) ? r : [r]).map((c) => (c === null || c === undefined ? '' : String(c).trim())))
    .filter((r) => r.some((c) => c !== ''))
  if (!clean.length) return []

  const header = detectHeader(clean[0])
  const data = header ? clean.slice(1) : clean
  const get = (row, key) => (header && header[key] !== undefined ? row[header[key]] || '' : '')

  return data
    .map((row) => {
      let firstName = ''
      let lastName = ''
      let ticket = ''
      let category = ''
      let department = ''
      if (header) {
        firstName = get(row, 'firstName')
        lastName = get(row, 'lastName')
        const full = get(row, 'fullName')
        if (!firstName && !lastName && full) ({ firstName, lastName } = splitName(full))
        ticket = get(row, 'ticket').replace(/^#\s*/, '')
        category = get(row, 'category')
        department = get(row, 'department')
      } else {
        const cells = row.filter((c, i) => c !== '' || i === 0)
        if (cells.length === 1) ({ firstName, lastName } = splitName(cells[0]))
        else if (looksLikeTicket(cells[0])) {
          ticket = cells[0].replace(/^#\s*/, '')
          ;({ firstName, lastName } = splitName(cells[1]))
          category = cells[2] || ''
          department = cells[3] || ''
        } else if (looksLikeTicket(cells[1])) {
          ;({ firstName, lastName } = splitName(cells[0]))
          ticket = cells[1].replace(/^#\s*/, '')
          category = cells[2] || ''
          department = cells[3] || ''
        } else {
          firstName = cells[0]
          lastName = cells[1] || ''
          if (looksLikeTicket(cells[2])) {
            ticket = cells[2].replace(/^#\s*/, '')
            category = cells[3] || ''
            department = cells[4] || ''
          } else {
            category = cells[2] || ''
            department = cells[3] || ''
          }
        }
      }
      return { firstName, lastName, ticket, category, department }
    })
    .filter((p) => p.firstName || p.lastName)
}

/** Parse text pasted from Excel/Sheets (tab separated) or a plain list of names. */
export function parsePastedText(text) {
  const lines = String(text || '').split(/\r?\n/)
  const rows = lines.map((line) => (line.includes('\t') ? line.split('\t') : [line]))
  return rowsToParticipants(rows)
}
