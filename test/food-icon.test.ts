import assert from 'node:assert/strict'
import { test } from 'node:test'
import { foodIcon } from '../src/lib/food-icon.ts'

test('具體的品項優先於單字', () => {
  assert.equal(foodIcon('草莓蛋糕', 'fridge'), '🍰')
  assert.equal(foodIcon('雞蛋', 'fridge'), '🥚')
  assert.equal(foodIcon('林鳳營鮮乳', 'fridge'), '🥛')
  assert.equal(foodIcon('冷凍水餃', 'freezer'), '🥟')
  assert.equal(foodIcon('義美小泡芙巧克力口味', 'pantry'), '🍰')
  assert.equal(foodIcon('奶油', 'fridge'), '🧈')
  assert.equal(foodIcon('切達乳酪', 'fridge'), '🧀')
  assert.equal(foodIcon('洋蔥', 'pantry'), '🧅')
  assert.equal(foodIcon('番茄罐頭', 'pantry'), '🥫')
})

test('認不出來時依存放位置給通用圖示', () => {
  assert.equal(foodIcon('不知名的東西', 'fridge'), '🥡')
  assert.equal(foodIcon('不知名的東西', 'freezer'), '🧊')
  assert.equal(foodIcon('不知名的東西', 'pantry'), '📦')
})
