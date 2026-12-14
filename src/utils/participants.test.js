import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rowsToParticipants, parsePastedText, nextTicketNumber, generateTickets, duplicateTickets, duplicateNames, splitName } from './participants.js'

test('splitName handles multi-word first names', () => {
  assert.deepEqual(splitName('Maria Clara Santos'), { firstName: 'Maria Clara', lastName: 'Santos' })
  assert.deepEqual(splitName('Cher'), { firstName: 'Cher', lastName: '' })
})

test('rowsToParticipants maps header columns', () => {
  const out = rowsToParticipants([
    ['First Name', 'Last Name', 'Ticket No', 'Category', 'Department'],
    ['Ana', 'Reyes', '0007', 'Employees', 'HR'],
    ['', '', '', '', ''],
  ])
  assert.deepEqual(out, [{ firstName: 'Ana', lastName: 'Reyes', ticket: '0007', category: 'Employees', department: 'HR' }])
})

test('rowsToParticipants supports a single full-name header', () => {
  const out = rowsToParticipants([['Name'], ['John Paul Cruz']])
  assert.equal(out[0].firstName, 'John Paul')
  assert.equal(out[0].lastName, 'Cruz')
})

test('rowsToParticipants guesses headerless layouts', () => {
  assert.equal(rowsToParticipants([['12', 'Ben Lim']])[0].ticket, '12')
  assert.equal(rowsToParticipants([['Ben Lim', '#13']])[0].ticket, '13')
  const p = rowsToParticipants([['Ben', 'Lim', 'Guests']])[0]
  assert.equal(p.lastName, 'Lim')
  assert.equal(p.category, 'Guests')
})

test('parsePastedText handles tabs and plain lists', () => {
  assert.equal(parsePastedText('Ana Reyes\nBen Lim\n\n').length, 2)
  const t = parsePastedText('First\tLast\nAna\tReyes')
  assert.deepEqual(t[0], { firstName: 'Ana', lastName: 'Reyes', ticket: '', category: '', department: '' })
})

test('ticket generation skips used numbers', () => {
  const ps = [{ ticket: '0001' }, { ticket: '0003' }]
  assert.equal(nextTicketNumber(ps), '0004')
  assert.deepEqual(generateTickets(ps, 2), ['0004', '0005'])
})

test('duplicate detection', () => {
  const ps = [
    { firstName: 'Ana', lastName: 'Reyes', ticket: '1' },
    { firstName: 'ana', lastName: 'reyes ', ticket: '1' },
    { firstName: 'Ben', lastName: 'Lim', ticket: '2' },
  ]
  assert.equal(duplicateTickets(ps).get('1').length, 2)
  assert.equal(duplicateNames(ps).size, 1)
})
