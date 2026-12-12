import { expect, test } from 'vitest'
import { answerNote, checkDraft, checkReply, offersByPartner, offerText, inSentence, plainName, planCsv, place } from './offers'
import { makePlan, type Data, type Pallet } from './plan'

const today = '2026-12-11'
const pallet = (o: Partial<Pallet>): Pallet => ({
  id: 'PID1', item: 'BREAD ASST', category: 'Bakery', storage: 'Dry', source: '', location: 'D-1', daysLeft: 1, dateFrom: 'label',
  labelDate: '', received: '', donated: '', sortedOn: '', cases: 12, promised: 0, freeCases: 12, lbPerCase: 10, posted: true, ...o,
})
const data: Data = {
  today, stops: [], problems: [],
  pallets: [pallet({}), pallet({ id: 'PID2', item: 'PASTRY', daysLeft: 0, freeCases: 8, dateFrom: 'estimate' }), pallet({ id: 'OLD', daysLeft: -2 })],
  partners: [{ id: 'P-020', type: 'Church pantry', town: '', picksUp: true, cooler: false, freezer: false, coldPallets: 0, dryPallets: 5, sameDay: 'yes', extra: false, extraLb: null }],
  distributions: [{ date: today, partnerId: 'P-020', type: 'Pantry day', doors: '13:00', households: 100, palletsPlanned: 0 }],
}
const plan = makePlan(data)
const [offer] = offersByPartner(plan)

test('one offer per partner, soonest food first', () => {
  expect(offersByPartner(plan)).toHaveLength(1)
  expect(offer.lines.map(l => l.palletId)).toEqual(['PID2', 'PID1'])
})
test('the message has the facts and says which date is only an estimate', () => {
  const t = offerText(offer, today)
  expect(t).toContain('12 cases of assorted bread, about 120 lb')
  expect(t).toContain('Friday, December 11 at 1:00 PM')
  expect(t).toContain('No date on the label. Our estimate: Friday, December 11')
})
test('an AI draft with a new number or a missing item is caught', () => {
  expect(checkDraft(offerText(offer, today), offer, today)).toEqual([])
  expect(checkDraft(offerText(offer, today) + ' Call 555.', offer, today)[0]).toContain('555')
  expect(checkDraft('We have 12 cases of bread', offer, today)[0]).toContain('8 cases of pastry')
})
test('a reply can never accept more than was offered', () => {
  expect(checkReply({ clear: true, cases: { PID1: 5, PID2: 8 }, note: '' }, offer.lines)).toEqual({ clear: true, cases: { PID1: 5, PID2: 8 }, note: '' })
  expect(checkReply({ clear: true, cases: { PID1: 99, PID2: 8 } }, offer.lines)).toMatchObject({ clear: false, cases: { PID1: 0 } })
  expect(checkReply('nonsense', offer.lines).clear).toBe(false)
})
test('the spreadsheet lists held food as held, never with a partner', () => {
  const csv = planCsv(plan, today, () => 'sent').split('\r\n')
  expect(csv).toHaveLength(4)
  expect(csv[3]).toContain('OLD')
  expect(csv[3]).toContain('Past label date, throw out')
  expect(csv[3]).not.toContain('P-020')
})

test('warehouse names become plain words', () => {
  expect(plainName('BERRIES ASST CLAMSHELL')).toBe('Assorted berries in plastic boxes')
  expect(plainName('SANDWICHES/SALADS RTE')).toBe('Sandwiches and salads ready to eat')
  expect(plainName('TEFAP CHEESE LOAF 2#')).toBe('TEFAP cheese loaf 2 lb')
  expect(inSentence('TEFAP CHEESE LOAF 2#')).toBe('TEFAP cheese loaf 2 lb')
  expect(plainName('MILK 1/2 GAL')).toBe('Milk half gallon')
})

test('a rack location says which part of the warehouse it is in', () => {
  expect(place('C-04-3')).toBe('cooler, rack C-04-3')
  expect(place('D-01-2')).toBe('dry storage, rack D-01-2')
  expect(place('F-21-3')).toBe('freezer, rack F-21-3')
  expect(place('DOCK')).toBe('on the dock, not put away yet')
  expect(place('Z-9')).toBe('Z-9')
})

test('after an answer, staff see what was taken and what is free again', () => {
  const lines = (...cases: number[]) => cases.map((c, i) => ({ palletId: `PID${i}`, partnerId: 'P-067', cases: c, lbs: c * 10 }))
  expect(answerNote('P-067', lines(15), lines(15))).toBe('Saved. Partner 067 takes all 15 cases.')
  expect(answerNote('P-067', lines(15), lines(8))).toBe('Saved. Partner 067 takes 8 of 15 cases. 7 cases are free for another partner.')
  expect(answerNote('P-067', lines(15), lines(14))).toBe('Saved. Partner 067 takes 14 of 15 cases. 1 case is free for another partner.')
  expect(answerNote('P-067', lines(15), [])).toBe('Saved. Partner 067 said no. 15 cases are free for another partner.')
  expect(answerNote('P-067', lines(8, 9), lines(8, 9))).toBe('Saved. Partner 067 takes all 17 cases from 2 pallets.')
  expect(answerNote('P-067', lines(8, 9), [])).toBe('Saved. Partner 067 said no. 17 cases from 2 pallets are free for another partner.')
  expect(answerNote('P-049', lines(1), lines(1))).toBe('Saved. Partner 049 takes 1 case.')
})
