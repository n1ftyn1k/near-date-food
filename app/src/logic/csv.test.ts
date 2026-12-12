import { expect, test } from 'vitest'
import { readCsv } from './csv'

test('reads rows by column name', () => {
  expect(readCsv('item,qty\nApples,4\n').rows).toEqual([{ item: 'Apples', qty: '4' }])
})
test('reports a missing column', () => {
  expect(readCsv('item\nApples\n', ['item', 'qty']).problems).toEqual(['Missing column: qty'])
})
test('reports a broken row with its line number', () => {
  expect(readCsv('item,qty\nApples\n').problems[0]).toMatch(/^Row 2:/)
})
