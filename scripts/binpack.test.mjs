import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packAdvanced, convertLength, toCsv, keepPrevious, switchPrevious } from '../src/scripts/site/binpack.ts'
import { optimise2d } from '../src/scripts/site/binpack2d.ts'

const opts = { kerf: 0, trim: 0, allowRotate: true, strategy: 'balanced' }

test('1D: running out of stock is a shortage, not an oversize piece', () => {
  const r = packAdvanced([{ name: 'a', length: 2000, qty: 3 }, { name: 'b', length: 9000, qty: 1 }],
    [{ name: 's', length: 2400, qty: 2 }], 3, 0)
  assert.deepEqual(r.shortage.map(p => p.name), ['a'])
  assert.deepEqual(r.oversize.map(p => p.name), ['b'])
})

test('2D: running out of sheets is a shortage, not an oversize part', () => {
  const r = optimise2d([{ name: 'a', w: 1000, h: 1000, qty: 2 }, { name: 'b', w: 3000, h: 3000, qty: 1 }],
    [{ name: 's', w: 1200, h: 1200, qty: 1 }], opts)
  assert.deepEqual(r.shortage.map(p => p.name), ['a'])
  assert.deepEqual(r.oversize.map(p => p.name), ['b'])
})

test('unit conversion round-trips and keeps an exact fit fitting', () => {
  assert.equal(convertLength(2400, 'mm', 'in'), 94.4882)
  assert.equal(convertLength(94.4882, 'in', 'mm'), 2400)
  assert.equal(convertLength(3, 'mm', 'mm'), 3)
  for (const [stock, piece, qty] of [[4800, 1600, 3], [2400, 800, 3], [3000, 500, 6]]) {
    const r = packAdvanced([{ name: 'p', length: convertLength(piece, 'mm', 'in'), qty }],
      [{ name: 's', length: convertLength(stock, 'mm', 'in'), qty: 0 }], 0, 0)
    assert.equal(r.bins.length, 1, `${qty} x ${piece} from ${stock}`)
    assert.ok(r.bins[0].remaining >= 0)
  }
})

test('CSV starts with a UTF-8 BOM and quotes every field', () => {
  assert.equal(toCsv([['Piece', 'Qty'], ['42 × 19 "DAR"', 2]]), '\uFEFF"Piece","Qty"\r\n"42 × 19 ""DAR""","2"')
})

test('a shared link never discards a previously saved list', () => {
  assert.deepEqual(keepPrevious([], 'mine', 'shared'), ['mine'])
  assert.deepEqual(keepPrevious(['mine'], 'shared edited', 'other'), ['mine', 'shared edited'])
  assert.deepEqual(keepPrevious(['mine'], null, 'other'), ['mine'])
  assert.deepEqual(keepPrevious([], 'same', 'same'), [])
  assert.deepEqual(keepPrevious(['mine', 'x'], 'mine', 'other'), ['x', 'mine'])
  const first = switchPrevious(['mine', 'theirs'], 'current')
  assert.deepEqual(first, { next: 'theirs', stack: ['current', 'mine'] })
  assert.deepEqual(switchPrevious([], 'current'), { next: null, stack: [] })
})
