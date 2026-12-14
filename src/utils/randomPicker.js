/**
 * Fair random selection using the Web Crypto API.
 *
 * Winners are always chosen here, BEFORE any animation starts. The animations
 * only visualise an outcome that has already been decided; they never decide it.
 */

const cryptoObj = globalThis.crypto

/** Uniform random integer in [0, max) using rejection sampling (no modulo bias). */
export function secureRandomInt(max) {
  if (!Number.isInteger(max) || max <= 0) throw new RangeError('max must be a positive integer')
  if (max === 1) return 0
  const limit = Math.floor(0x100000000 / max) * max
  const buf = new Uint32Array(1)
  let x
  do {
    cryptoObj.getRandomValues(buf)
    x = buf[0]
  } while (x >= limit)
  return x % max
}

/** Uniform random integer in [min, max] (inclusive). */
export function secureRandomRange(min, max) {
  const lo = Math.ceil(Math.min(min, max))
  const hi = Math.floor(Math.max(min, max))
  return lo + secureRandomInt(hi - lo + 1)
}

/** Unbiased Fisher–Yates shuffle (returns a new array). */
export function secureShuffle(items) {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Pick `count` distinct items from `pool` uniformly at random. */
export function pickWinners(pool, count = 1) {
  const n = Math.max(0, Math.min(count, pool.length))
  const a = [...pool]
  // Partial Fisher–Yates: only shuffle the first n positions.
  for (let i = 0; i < n; i++) {
    const j = i + secureRandomInt(a.length - i)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a.slice(0, n)
}

/** Random float in [0, 1) from crypto — used for cosmetic jitter only. */
export function secureRandom() {
  const buf = new Uint32Array(1)
  cryptoObj.getRandomValues(buf)
  return buf[0] / 0x100000000
}

/** Split items into `teamCount` balanced random teams. */
export function makeTeams(items, teamCount) {
  const k = Math.max(1, Math.min(teamCount, items.length || 1))
  const teams = Array.from({ length: k }, () => [])
  secureShuffle(items).forEach((item, i) => teams[i % k].push(item))
  return teams
}

export function uid(prefix = '') {
  const buf = new Uint8Array(8)
  cryptoObj.getRandomValues(buf)
  return prefix + Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** A shuffled sample of up to n items that always contains `include` (cosmetic display only). */
export function sampleIncluding(pool, include = [], n = 24) {
  const inc = include.filter(Boolean)
  const incIds = new Set(inc.map((x) => x.id ?? x))
  const rest = pool.filter((p) => !incIds.has(p.id ?? p))
  const picked = pickWinners(rest, Math.max(0, n - inc.length))
  return secureShuffle([...picked, ...inc])
}
