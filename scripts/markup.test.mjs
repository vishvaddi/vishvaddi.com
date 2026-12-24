import test from 'node:test'
import assert from 'node:assert/strict'
import { marginFromMarkup } from '../src/scripts/site/markup.ts'

test('markup converts to the equivalent margin on price', () => {
  assert.equal(marginFromMarkup(0), 0)
  assert.equal(marginFromMarkup(100), 50)
  assert.equal(marginFromMarkup(25), 20)
  assert.equal(marginFromMarkup(15).toFixed(1), '13.0')
  assert.equal(marginFromMarkup(-100), 0)
})
