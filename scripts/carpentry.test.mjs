import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as c from '../src/scripts/site/carpentry.ts'

test('rake studs beyond the list limit are counted, not dropped quietly', () => {
  const short = c.rakeWallStuds(3600, 22.5, 2400, 600)
  assert.equal(short.total, 7)
  assert.equal(short.studs.length, 7)
  const long = c.rakeWallStuds(60000, 10, 2400, 600)
  assert.equal(long.total, 101)
  assert.equal(long.studs.length, c.MAX_STUDS)
  assert.equal(c.rakeWallStuds(3700, 10, 2400, 600).total, 8)
})

test('arched studs report the true count', () => {
  assert.equal(c.archedRakeStuds(2400, 300, 2100, 600).total, 5)
  const many = c.archedRakeStuds(2400, 300, 2100, 20)
  assert.equal(many.total, 121)
  assert.equal(many.studs.length, c.MAX_STUDS)
})

test('jacks beyond the list limit are reported', () => {
  const few = c.solveRafters({ span: 6000, pitch: 22.5, spacing: 600 })
  assert.equal(few.jacksMainOmitted, 0)
  const many = c.solveRafters({ span: 60000, pitch: 22.5, spacing: 600 })
  assert.equal(many.jacksMain.length, c.MAX_JACKS)
  assert.equal(many.jacksMainOmitted, 9)
  assert.equal(many.jacksEndOmitted, 9)
})

test('out of range minutes, seconds and side counts are called out', () => {
  assert.equal(c.dmsNote(30, 36), undefined)
  assert.match(c.dmsNote(-30, 0), /negative/i)
  assert.match(c.dmsNote(75, 0), /60 or more/i)
  assert.equal(c.sidesNote(6), undefined)
  assert.match(c.sidesNote(5.5), /whole number.*6/i)
})

test('stair check applies riser, going and 2R+G limits', () => {
  assert.equal(c.stairWithinLimits(180, 250), true)
  assert.equal(c.stairWithinLimits(115, 240), false)
  assert.equal(c.stairWithinLimits(190, 355), false)
  assert.equal(c.stairWithinLimits(115, 320), true)
  assert.equal(c.stairWithinLimits(190, 320), true)
  assert.equal(c.stairWithinLimits(191, 250), false)
  assert.equal(c.stairWithinLimits(180, 239), false)
  assert.equal(c.stairWithinLimits(2850 / 15, 250), true)
})
