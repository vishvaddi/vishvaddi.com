import { test } from 'node:test'
import assert from 'node:assert/strict'
import { solveTriangle, initTriangle } from '../src/scripts/site/triangle.ts'

const near = (a, b, eps = 0.01) => assert.ok(Math.abs(a - b) <= eps, `${a} !~ ${b}`)

function fakePage() {
  const make = () => {
    const listeners = {}
    return {
      value: '', className: '', dataset: {}, kids: [], text: '',
      set textContent(t) { this.text = t; this.kids = [] },
      get textContent() { return this.text + this.kids.map((k) => k.textContent).join(' ') },
      append(...k) { this.kids.push(...k) },
      addEventListener(type, fn) { (listeners[type] ??= []).push(fn) },
      fire(type) { (listeners[type] ?? []).forEach((fn) => fn()) },
    }
  }
  const els = {}
  for (const id of ['a', 'b', 'c', 'A', 'B', 'C', 'out', 'solve', 'clear']) els['tri-' + id] = make()
  globalThis.document = { getElementById: (id) => els[id] ?? null, createElement: make }
  initTriangle()
  const type = (id, v) => { els['tri-' + id].value = v; els['tri-' + id].fire('input') }
  const solve = () => { els['tri-solve'].fire('click'); return els['tri-out'].textContent }
  return { els, type, solve }
}

test('solves 3-4-5 and accepts its own rounded answer again', () => {
  const s = solveTriangle({ a: 3, b: 4, c: 5 })
  near(s.tri.C, 90)
  near(s.area, 6)
  const r = (n) => Math.round(n * 1000) / 1000
  const again = solveTriangle(Object.fromEntries(Object.entries(s.tri).map(([k, v]) => [k, r(v)])))
  near(again.area, 6)
})

test('a second Solve works, and editing one input re-solves from what was typed', () => {
  const p = fakePage()
  p.type('a', '3'); p.type('b', '4'); p.type('c', '5')
  const first = p.solve()
  assert.equal(p.solve(), first)
  p.type('a', '6')
  p.solve()
  assert.equal(p.els['tri-A'].value, '82.819')
  p.els['tri-clear'].fire('click')
  p.type('a', '3'); p.type('b', '4'); p.type('C', '90')
  p.solve()
  assert.equal(p.els['tri-c'].value, '5')
})

test('rejects impossible triangles', () => {
  const bad = [
    { a: 1, b: 2, c: 10 },
    { a: 1, b: 2, c: 3 },
    { a: -3, b: 4, c: 5 },
    { a: 0, b: 4, C: 30 },
    { a: 3, b: 4, C: 180 },
    { a: 3, b: 4, C: 200 },
    { a: 5, A: 100, B: 90 },
    { a: 5, A: -30, B: 60 },
    { a: 5, A: 60, B: 60, C: 90 },
    { a: 3, b: 4, c: 5, A: 80 },
    { a: 3, b: 4, c: 5, A: 60, B: 60, C: 60 },
    { a: 3, b: 10, A: 30 },
    { a: 5, b: 10, A: 150 },
    { a: 10, b: 10, A: 150 },
  ]
  for (const inp of bad) assert.throws(() => solveTriangle(inp), Error, JSON.stringify(inp))
})

test('three angles with a side is solvable', () => {
  near(solveTriangle({ a: 5, A: 60, B: 60, C: 60 }).tri.c, 5)
})

test('ambiguous SSA states both triangles; unambiguous SSA says nothing', () => {
  const two = solveTriangle({ a: 6, b: 8, A: 35 })
  near(two.tri.B, 49.89)
  assert.match(two.warn, /Two triangles/)
  assert.match(two.warn, /B = 130\.11°/)
  assert.match(two.warn, /C = 14\.89°/)
  assert.match(two.warn, /c = 2\.687/)
  assert.equal(solveTriangle({ a: 10, b: 8, A: 35 }).warn, undefined)
  assert.equal(solveTriangle({ a: 5, b: 10, A: 30 }).warn, undefined)
  assert.equal(solveTriangle({ a: 10, b: 9, A: 120 }).warn, undefined)
})
