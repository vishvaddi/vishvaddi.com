import { test } from 'node:test'
import assert from 'node:assert/strict'
import { up, pct, sheetCount, tileCount, concreteBags } from '../src/data/materials-calc.ts'

test('float error does not order an extra pack', () => {
  assert.equal(up((100 * pct(10)) / 5.5), 20)
  assert.equal(up(100 * pct(10)), 110)
  assert.equal(sheetCount({ area: 100, w: 2750, h: 2000, waste: 10 }), 20)
  assert.equal(tileCount({ area: 100, w: 500, h: 500, waste: 10 }), 440)
  assert.equal(concreteBags(0.0108 * 3), 3)
  assert.equal(up((0.1 + 0.2) / 0.1), 3)
})

test('genuine fractions still round up and negatives clamp to zero', () => {
  assert.equal(up(20.001), 21)
  assert.equal(up(20.0000001), 21)
  assert.equal(up(100000.001), 100001)
  assert.equal(up(0.0001), 1)
  assert.equal(up(0), 0)
  assert.equal(up(-3), 0)
})
