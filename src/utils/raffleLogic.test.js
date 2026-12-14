import { test } from 'node:test'
import assert from 'node:assert/strict'
import { currentPrize, allocatePrizes, eligibleParticipants, prizeRemaining, nextDrawNumber } from './raffleLogic.js'

const prizes = [
  { id: 'grand', eventId: 'e', name: 'TV', quantity: 1, sequence: 2 },
  { id: 'cons', eventId: 'e', name: 'GC', quantity: 2, sequence: 0 },
  { id: 'third', eventId: 'e', name: 'Fan', quantity: 1, sequence: 1 },
  { id: 'other', eventId: 'x', name: 'Other', quantity: 5, sequence: 0 },
]

test('current prize follows the drawing sequence', () => {
  assert.equal(currentPrize(prizes, [], 'e').id, 'cons')
  const ws = [{ eventId: 'e', prizeId: 'cons' }, { eventId: 'e', prizeId: 'cons' }]
  assert.equal(currentPrize(prizes, ws, 'e').id, 'third')
  assert.equal(prizeRemaining(prizes[1], ws), 0)
})

test('override is used only while it has stock', () => {
  assert.equal(currentPrize(prizes, [], 'e', 'grand').id, 'grand')
  assert.equal(currentPrize(prizes, [{ eventId: 'e', prizeId: 'grand' }], 'e', 'grand').id, 'cons')
})

test('allocatePrizes progresses automatically and returns null when exhausted', () => {
  const a = allocatePrizes(prizes, [], 'e', 5)
  assert.deepEqual(a.map((p) => p?.id ?? null), ['cons', 'cons', 'third', 'grand', null])
})

test('eligibility excludes winners, other events and filtered categories', () => {
  const participants = [
    { id: 'a', eventId: 'e', firstName: 'Ana', lastName: 'R', category: 'Guests' },
    { id: 'b', eventId: 'e', firstName: 'Ben', lastName: 'L', category: 'VIP' },
    { id: 'c', eventId: 'e', firstName: 'Cy', lastName: 'T', category: 'Guests' },
    { id: 'd', eventId: 'x', firstName: 'Dee', lastName: 'Q', category: 'Guests' },
  ]
  const winners = [
    { eventId: 'e', participantId: 'a', name: 'Ana R' },
    { eventId: 'x', participantId: 'z', name: 'Cy T' },
  ]
  const ids = (s) => eligibleParticipants({ participants, winners, eventId: 'e', settings: s }).map((p) => p.id)
  assert.deepEqual(ids({}), ['b', 'c'])
  assert.deepEqual(ids({ preventDuplicateWinners: false }), ['a', 'b', 'c'])
  assert.deepEqual(ids({ categories: ['Guests'] }), ['c'])
  assert.deepEqual(ids({ excludePreviousEventWinners: true }), ['b'])
})

test('draw numbers are per event', () => {
  assert.equal(nextDrawNumber([{ eventId: 'e', drawNumber: 4 }, { eventId: 'x', drawNumber: 9 }], 'e'), 5)
  assert.equal(nextDrawNumber([], 'e'), 1)
})
