import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldError, takeOut } from '../src/scripts/site/ux.ts'
import { writeKey } from '../src/scripts/site/store.ts'

test('takeOut restores exact items at their old positions', () => {
  const list = ['a', 'b', 'c', 'd'].map((id) => ({ id }))
  const taken = takeOut(list, (item) => item.id === 'b' || item.id === 'd')
  assert.deepEqual(taken.kept.map((i) => i.id), ['a', 'c'])
  const back = taken.restore(taken.kept)
  assert.equal(back.length, 4)
  back.forEach((item, i) => assert.equal(item, list[i]))
  assert.deepEqual(taken.restore([...taken.kept, { id: 'e' }]).map((i) => i.id), ['a', 'b', 'c', 'd', 'e'])
})

test('writeKey reports a refused write instead of hiding it', () => {
  const stored = new Map()
  globalThis.localStorage = { setItem: (k, v) => stored.set(k, v) }
  assert.equal(writeKey('k', '1'), true)
  globalThis.localStorage = { setItem: () => { throw new Error('quota') } }
  assert.equal(writeKey('k', '2'), false)
  delete globalThis.localStorage
})

test('field errors name the problem', () => {
  const field = (over, rest = {}) => ({ validity: { badInput: false, valueMissing: false, rangeUnderflow: false, rangeOverflow: false, ...over }, value: '', min: '1', max: '9', dataset: {}, ...rest })
  assert.equal(fieldError(field({})), '')
  assert.equal(fieldError(field({ badInput: true })), 'Enter a number.')
  assert.equal(fieldError(field({ rangeUnderflow: true })), 'Must be 1 or more.')
  assert.equal(fieldError(field({ rangeOverflow: true })), 'Must be 9 or less.')
  assert.equal(fieldError(field({}, { dataset: { list: '' }, value: '5400, 4800' })), '')
  assert.equal(fieldError(field({}, { dataset: { list: '' }, value: '5400, x' })), 'Use numbers separated by commas.')
})
