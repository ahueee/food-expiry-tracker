import assert from 'node:assert/strict'
import { test } from 'node:test'
import { layoutShelves } from '../src/lib/shelves.ts'

const range = (n: number) => Array.from({ length: n }, (_, i) => i)

test('東西少時至少留空層板，從最上層開始擺', () => {
  const { shelves, hidden } = layoutShelves(range(3), 'fridge')
  assert.equal(shelves.length, 4)
  assert.deepEqual(shelves[0], [0, 1, 2])
  assert.equal(hidden.length, 0)
})

test('層數隨數量增加，最多 5 層', () => {
  assert.equal(layoutShelves(range(18), 'fridge').shelves.length, 5)
  assert.equal(layoutShelves(range(20), 'fridge').hidden.length, 0)
})

test('放不下時最後一格留給「+N」', () => {
  const { shelves, hidden } = layoutShelves(range(25), 'freezer')
  assert.equal(shelves.flat().length, 19)
  assert.deepEqual(hidden, [19, 20, 21, 22, 23, 24])
})
