import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as engine from '../src/scripts/site/calc-engine.ts'

const { evaluate, evaluatePad } = engine
const calc = (src, vars = {}) => evaluate(src, vars, false).value
const pad = (text) => evaluatePad(text).at(-1)

test('unary minus binds looser than power', () => {
  assert.equal(calc('-2^2'), -4)
  assert.equal(calc('(-2)^2'), 4)
  assert.equal(calc('2^-2'), 0.25)
  assert.equal(calc('2^3^2'), 512)
  assert.equal(calc('3*-2^2'), -12)
  assert.equal(calc('x^2', { x: -3 }), 9)
  assert.equal(pad('-2^2').value, -4)
})

test('notepad keeps the sign of a negative variable, ans or line reference under power', () => {
  assert.equal(pad('x = 0 - 3\nx^2').value, 9)
  assert.equal(pad('0 - 3\nans^2').value, 9)
  assert.equal(pad('0 - 3\nline 1^2').value, 9)
  assert.equal(pad('x = 0 - 3\n-x^2').value, -9)
  assert.equal(pad('x = 0 - $5\nx + $10').display, '$5')
  assert.equal(pad('x = -10%\n200 + x').value, 180)
})

test('a trailing percent adds or takes a proportion; between numbers it stays modulo', () => {
  assert.equal(calc('200+10%'), 220)
  assert.equal(calc('200-10%'), 180)
  assert.equal(calc('(200+10%)*2'), 440)
  assert.equal(calc('200*10%'), 20)
  assert.equal(calc('10%'), 0.1)
  assert.equal(calc('10%3'), 1)
  assert.equal(calc('10 % -3'), 1)
  assert.equal(calc('max(10%, 0)'), 0.1)
  assert.equal(pad('200+10%').value, 220)
})

test('thousands separators work outside function arguments only', () => {
  assert.equal(calc('1,000+1'), 1001)
  assert.equal(calc('1,234,567.5*2'), 2469135)
  assert.equal(calc('(1,000+1)*2'), 2002)
  assert.equal(calc('max(1,000)'), 1)
  assert.equal(calc('max((1,000), 2)'), 1000)
  assert.throws(() => calc('1,00+1'))
  assert.equal(pad('1,000+1').value, 1001)
})

test('notepad rejects dates that do not exist', () => {
  for (const d of ['31/02/2026', '29/02/2026', '31/04/2026', '2026-02-31', '31 Feb 2026', '1/13/2026', '32/1/2026']) {
    const line = pad(d)
    assert.equal(line.kind, 'error', `${d} gave ${line.display}`)
    assert.match(line.error, /not a real date/)
  }
  assert.equal(pad('29/02/2028').display, 'Tue 29 Feb 2028')
  assert.equal(pad('2026-12-31').display, 'Thu 31 Dec 2026')
})

test('displayed results carry no float noise', () => {
  const show = (src) => engine.formatResult(calc(src))
  assert.equal(show('0.1+0.2'), '0.3')
  assert.equal(show('100.1-100'), '0.1')
  assert.equal(show('0.1+0.2-0.3'), '0')
  assert.equal(show('sin(pi)'), '0')
  assert.equal(show('1/3'), '0.333333333333')
  assert.equal(show('2e-12'), '2.00000000e-12')
  assert.equal(show('1e13'), '1.00000000e+13')
  assert.equal(pad('0.1+0.2').display, '0.3')
  assert.equal(pad('100.1-100').display, '0.1')
})
