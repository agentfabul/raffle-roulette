import { test } from 'node:test'
import assert from 'node:assert/strict'
import { secureRandomInt, secureRandomRange, pickWinners, secureShuffle, makeTeams } from './randomPicker.js'

test('secureRandomInt stays in range and covers all values', () => {
  const seen = new Set()
  for (let i = 0; i < 5000; i++) {
    const v = secureRandomInt(7)
    assert.ok(v >= 0 && v < 7)
    seen.add(v)
  }
  assert.equal(seen.size, 7)
})

test('secureRandomInt is roughly uniform', () => {
  const counts = new Array(5).fill(0)
  const N = 50000
  for (let i = 0; i < N; i++) counts[secureRandomInt(5)]++
  for (const c of counts) assert.ok(Math.abs(c - N / 5) < N * 0.02, `count ${c} too far from ${N / 5}`)
})

test('secureRandomRange is inclusive', () => {
  const seen = new Set()
  for (let i = 0; i < 2000; i++) seen.add(secureRandomRange(3, 5))
  assert.deepEqual([...seen].sort(), [3, 4, 5])
})

test('pickWinners returns distinct items and clamps count', () => {
  const pool = ['a', 'b', 'c', 'd']
  const w = pickWinners(pool, 3)
  assert.equal(w.length, 3)
  assert.equal(new Set(w).size, 3)
  assert.equal(pickWinners(pool, 10).length, 4)
  assert.equal(pickWinners([], 2).length, 0)
  assert.deepEqual(pool, ['a', 'b', 'c', 'd'], 'pool is not mutated')
})

test('secureShuffle keeps all items', () => {
  const s = secureShuffle([1, 2, 3, 4, 5])
  assert.deepEqual([...s].sort(), [1, 2, 3, 4, 5])
})

test('makeTeams balances team sizes', () => {
  const teams = makeTeams([...Array(10).keys()], 3)
  assert.equal(teams.length, 3)
  assert.deepEqual(teams.map((t) => t.length).sort(), [3, 3, 4])
})
