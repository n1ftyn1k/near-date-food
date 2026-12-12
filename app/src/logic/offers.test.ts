import { expect, test } from 'vitest'
import { checkDraft, checkReply, offersByPartner, offerText, planCsv } from './offers'
import { makePlan, type Data, type Pallet } from './plan'

const today = '2026-12-11'
const pallet = (o: Partial<Pallet>): Pallet => ({
  id: 'PID1', item: 'BREAD ASST', category: 'Bakery', storage: 'Dry', source: '', location: 'D-1', daysLeft: 1, dateFrom: 'label',
  labelDate: '', received: '', donated: '', sortedOn: '', freeCases: 12, lbPerCase: 10, posted: true, ...o,
})
const data: Data = {
  today, stops: [], problems: [],
  pallets: [pallet({}), pallet({ id: 'PID2', item: 'PASTRY', daysLeft: 0, freeCases: 8, dateFrom: 'estimate' }), pallet({ id: 'OLD', daysLeft: -2 })],
  partners: [{ id: 'P-020', type: 'Church pantry', town: '', picksUp: true, cooler: false, freezer: false, coldPallets: 0, dryPallets: 5, sameDay: 'yes' }],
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
  expect(t).toContain('12 cases of BREAD ASST, about 120 lb')
  expect(t).toContain('Friday, December 11 at 1:00 PM')
  expect(t).toContain('Our estimate is that it keeps until: Friday, December 11')
})
test('an AI draft with a new number or a missing item is caught', () => {
  expect(checkDraft(offerText(offer, today), offer, today)).toEqual([])
  expect(checkDraft(offerText(offer, today) + ' Call 555.', offer, today)[0]).toContain('555')
  expect(checkDraft('We have 12 cases of bread', offer, today)[0]).toContain('8 cases of PASTRY')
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
  expect(csv[3]).toContain('Hold for staff check')
  expect(csv[3]).not.toContain('P-020')
})
