import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newCell, insertRow, deleteRow, insertCol, deleteCol, recalculate } from '../src/scripts/site/lattice-model.ts'

const gridOf = (rows) => {
  const grid = { cols: rows[0].length, rows: rows.map(r => r.map(t => newCell(t))) }
  recalculate(grid)
  return grid
}
const sample = () => gridOf([
  ['1', '10', '=A1*B1'],
  ['2', '20', '=A2*B2'],
  ['3', '30', '=SUM(C1:C2)+A3'],
])

test('inserting a row shifts references and expands ranges', () => {
  const g = sample()
  insertRow(g, 1)
  assert.equal(g.rows[0][2].text, '=A1*B1')
  assert.equal(g.rows[2][2].text, '=A3*B3')
  assert.equal(g.rows[3][2].text, '=SUM(C1:C3)+A4')
  assert.equal(g.rows[3][2].num, 53)
})

test('inserting a column shifts references', () => {
  const g = sample()
  insertCol(g, 0)
  assert.equal(g.rows[1][3].text, '=B2*C2')
  assert.equal(g.rows[2][3].text, '=SUM(D1:D2)+B3')
  assert.equal(g.rows[1][3].num, 40)
})

test('absolute and mixed references shift and keep their $', () => {
  const g = gridOf([['1', ''], ['2', '=$A$2+$A2+A$2'], ['', '=sum($A$1:$A$2)']])
  insertRow(g, 0)
  assert.equal(g.rows[2][1].text, '=$A$3+$A3+A$3')
  assert.equal(g.rows[3][1].text, '=sum($A$2:$A$3)')
  insertCol(g, 0)
  assert.equal(g.rows[2][2].text, '=$B$3+$B3+B$3')
})

test('deleting shrinks ranges and shifts later references', () => {
  const g = gridOf([['1'], ['2'], ['3'], ['=SUM(A1:A3)'], ['=A3'], ['=AVG(A3:A1)']])
  deleteRow(g, 1)
  assert.equal(g.rows[2][0].text, '=SUM(A1:A2)')
  assert.equal(g.rows[2][0].num, 4)
  assert.equal(g.rows[3][0].text, '=A2')
  assert.equal(g.rows[4][0].text, '=AVG(A2:A1)')
  deleteRow(g, 0)
  assert.equal(g.rows[1][0].text, '=SUM(A1:A1)')
  assert.equal(g.rows[1][0].num, 3)
})

test('references to deleted cells become #REF!', () => {
  const g = gridOf([['5', '7', '=A1+B1', '=SUM(A1:A1)', '=SUM(A1:B1)']])
  deleteCol(g, 0)
  assert.equal(g.rows[0][1].text, '=#REF!+A1')
  assert.equal(g.rows[0][1].num, undefined)
  assert.equal(g.rows[0][2].text, '=SUM(#REF!)')
  assert.equal(g.rows[0][2].num, undefined)
  assert.equal(g.rows[0][3].text, '=SUM(A1:A1)')
  assert.equal(g.rows[0][3].num, 7)
})

test('refused deletes and nested grids leave formulas alone; an undo snapshot restores them', () => {
  const g = gridOf([['4', '=A1']])
  g.rows[0][0].grid = gridOf([['1'], ['=A1']])
  const before = JSON.stringify(g)
  deleteRow(g, 0)
  assert.equal(JSON.stringify(g), before)
  insertCol(g, 0)
  assert.equal(g.rows[0][2].text, '=B1')
  assert.equal(g.rows[0][1].grid.rows[1][0].text, '=A1')
  assert.equal(JSON.parse(before).rows[0][1].text, '=A1')
})

test('plain text and sheet-link text are not rewritten', () => {
  const g = gridOf([['Room A1'], ['x']])
  insertRow(g, 0)
  assert.equal(g.rows[1][0].text, 'Room A1')
})
