import { expect, test } from 'vitest'
import { addDays, buildData, detectKind, makePlan, matchPartners, olderButFresher, stillFree, totals, waste, type Data, type Distribution, type Pallet, type Partner } from './plan'

const today = '2026-12-11' // a Friday
const pallet = (o: Partial<Pallet> = {}): Pallet => ({
  id: 'A', item: 'BERRIES', category: 'Produce', storage: 'Refrigerated', source: '', location: 'C-1', daysLeft: 1, dateFrom: 'label',
  labelDate: '', received: '', donated: '', sortedOn: '', cases: 20, promised: 0, freeCases: 20, lbPerCase: 10, posted: true, ...o,
})
const partner = (o: Partial<Partner> = {}): Partner => ({
  id: 'P1', type: 'Church pantry', town: 'Conroe', picksUp: true, cooler: true, freezer: false, coldPallets: 2, dryPallets: 2, sameDay: 'yes', extra: false, extraLb: null, ...o,
})
const dist = (o: Partial<Distribution> = {}): Distribution => ({ date: today, partnerId: 'P1', type: 'Pantry day', doors: '13:00', households: 100, palletsPlanned: 0, ...o })
const data = (o: Partial<Data> = {}): Data => ({ today, pallets: [pallet()], partners: [partner()], distributions: [dist()], stops: [], problems: [], ...o })
const ids = (d: Data, p = pallet()) => matchPartners(p, d).map(m => m.partner.id)

test('dates cross the month end', () => expect(addDays('2026-12-31', 1)).toBe('2027-01-01'))

test('only distributions on or before the last day count', () => {
  expect(ids(data({ distributions: [dist({ date: '2026-12-12' })] }))).toEqual(['P1'])
  expect(ids(data({ distributions: [dist({ date: '2026-12-13' })] }))).toEqual([])
})
test('a distribution this morning is too soon', () => {
  expect(ids(data({ distributions: [dist({ doors: '09:00' })] }))).toEqual([])
  expect(ids(data({ distributions: [dist({ doors: '10:00' })] }))).toEqual(['P1'])
})
test('storage must fit the food', () => {
  const noCooler = data({ partners: [partner({ cooler: false })] })
  expect(ids(noCooler)).toEqual([])
  expect(ids(noCooler, pallet({ storage: 'Dry' }))).toEqual(['P1'])
  expect(ids(data(), pallet({ storage: 'Frozen' }))).toEqual([])
})
test('a mobile market needs no storage', () => {
  const d = data({ partners: [partner({ cooler: false, coldPallets: 0 })], distributions: [dist({ type: 'Mobile market', palletsPlanned: 8 })] })
  expect(ids(d)).toEqual(['P1'])
})
test('partners who refuse same-day offers are never suggested, unknown ones come last', () => {
  const partners = [partner({ id: 'no', sameDay: 'no' }), partner({ id: 'unknown', sameDay: 'not known' }), partner({ id: 'call', sameDay: 'call first' }), partner({ id: 'yes' })]
  expect(ids(data({ partners, distributions: partners.map(p => dist({ partnerId: p.id })) }))).toEqual(['yes', 'call', 'unknown'])
})
test('a truck only counts if it arrives before the doors open', () => {
  const at = (window: string) => matchPartners(pallet(), data({ partners: [partner({ picksUp: false })], stops: [{ partnerId: 'P1', window }] }))[0]
  expect(at('10:00-12:00').needsTruck).toBe(false)
  expect(at('13:00-15:00').needsTruck).toBe(true)
})

test('someone who can collect comes before someone who needs a truck we do not have', () => {
  const partners = [partner({ id: 'noTruck', picksUp: false }), partner({ id: 'collects', sameDay: 'call first' })]
  expect(ids(data({ partners, distributions: partners.map(p => dist({ partnerId: p.id })) }))).toEqual(['collects', 'noTruck'])
})

test('food past its date is held for a check and never offered', () => {
  const plan = makePlan(data({ pallets: [pallet({ daysLeft: -1 })] }))
  expect(plan.urgent).toEqual([])
  expect(plan.checkFirst.map(p => p.id)).toEqual(['A'])
})
test('last day today is still offered, four days left is not urgent, no date is listed apart', () => {
  const plan = makePlan(data({ pallets: [pallet({ id: 'zero', daysLeft: 0 }), pallet({ id: 'four', daysLeft: 4 }), pallet({ id: 'none', daysLeft: null })] }))
  expect(plan.urgent.map(u => u.pallet.id)).toEqual(['zero'])
  expect(plan.noDate.map(p => p.id)).toEqual(['none'])
})
test('a partner gets no more than its households can use, the rest goes to the next', () => {
  // 20 cases x 10 lb = 200 lb. 12 households x 10 lb = 120 lb = 12 cases.
  const d = data({ partners: [partner(), partner({ id: 'P2', sameDay: 'call first' })], distributions: [dist({ households: 12 }), dist({ partnerId: 'P2', households: 5 })] })
  const [u] = makePlan(d).urgent
  expect(u.lines.map(l => [l.partnerId, l.cases])).toEqual([['P1', 12], ['P2', 5]])
  expect(u.unplacedCases).toBe(3)
})
test('nobody is offered fewer than 5 cases, unless that is all there is', () => {
  const d = data({ distributions: [dist({ households: 4 })] }) // room for 4 cases
  expect(makePlan(d).urgent[0].lines).toEqual([])
  expect(makePlan({ ...d, pallets: [pallet({ freeCases: 3 })] }).urgent[0].lines[0].cases).toBe(3)
})
test('finds pallets that oldest first would pick too early', () => {
  const p = pallet({ donated: '2026-12-10', daysLeft: 1 })
  const older = pallet({ id: 'B', donated: '2026-12-08', daysLeft: 5 })
  expect(olderButFresher(p, [p, older]).map(x => x.id)).toEqual(['B'])
  expect(olderButFresher(older, [p, older])).toEqual([])
})
test('storage room is shared across pallets', () => {
  const d = data({ pallets: [pallet({ id: 'A', daysLeft: 0 }), pallet({ id: 'B' })], partners: [partner({ coldPallets: 1.5 })], distributions: [dist({ households: 1000 })] })
  expect(makePlan(d).urgent.map(u => u.lines[0].cases)).toEqual([20, 10])
})
test('a partner who said no is skipped, an approved offer never changes', () => {
  const d = data({ partners: [partner(), partner({ id: 'P2', sameDay: 'call first' })], distributions: [dist(), dist({ partnerId: 'P2' })] })
  expect(makePlan(d, [], ['P1']).urgent[0].lines.map(l => l.partnerId)).toEqual(['P2'])
  const fixed = [{ palletId: 'A', partnerId: 'P1', cases: 5, lbs: 50 }]
  const u = makePlan(d, fixed).urgent[0]
  expect(u.lines.map(l => [l.partnerId, l.cases])).toEqual([['P1', 5], ['P2', 15]])
})
test('placed plus unplaced equals the total', () => {
  const t = totals(makePlan(data({ distributions: [dist({ households: 7 })] })))
  expect([t.urgentLbs, t.placedLbs, t.unplacedLbs]).toEqual([200, 70, 130])
})

const row = { pallet_id: 'A', item_description: 'X', category: 'Produce', storage: 'Dry', est_days_left: '1', est_basis: 'label', cases_on_hand: '10', lbs: '100', cases_on_open_orders: '4', location: 'D', posted_to_portal: 'yes' }
test('promised cases are taken off, a blank weight and a double pallet are reported', () => {
  const none = { partners: [], calendar: [], deliveries: [] }
  expect(buildData({ pallets: [row], ...none }, today).pallets[0].freeCases).toBe(6)
  const bad = buildData({ pallets: [{ ...row, lbs: '' }, { ...row, pallet_id: 'B' }, { ...row, pallet_id: 'B' }], ...none }, today)
  expect(bad.pallets).toEqual([])
  expect(bad.problems).toHaveLength(2)
})
test('files are recognised by their columns', () => {
  expect(detectKind(Object.keys(row))).toBe('pallets')
  expect(detectKind(['a', 'b'])).toBe(null)
})

const partnerRow = (id: string, same = '') => ({ partner_id: id, type: 'Church pantry', town: 'Conroe', gets_food_by: 'Pickup at MCFB dock', has_cooler: 'yes', has_freezer: 'no', cold_storage_pallets: '2', dry_storage_pallets: '2', can_take_same_day_offer: same })
test('the extra-food list is recognised, and rows that do not fit are reported', () => {
  expect(detectKind(['partner_id', 'extra_lb'])).toBe('extra')
  const d = buildData({ pallets: [], calendar: [], deliveries: [], partners: [partnerRow('P1'), partnerRow('P2', 'no'), partnerRow('P3')], extra: [{ partner_id: 'P1', extra_lb: '300' }, { partner_id: 'P2', extra_lb: '' }, { partner_id: 'P9', extra_lb: '5' }] }, today)
  expect(d.partners.map(p => [p.extra, p.extraLb])).toEqual([[true, 300], [true, null], [false, null]])
  expect(d.problems).toHaveLength(2)
})
test('a partner on the extra-food list comes before an equal partner, and their amount replaces our guess', () => {
  const partners = [partner(), partner({ id: 'P2', extra: true, extraLb: 80 })]
  const d = data({ partners, distributions: [dist({ households: 500 }), dist({ partnerId: 'P2', households: 5 })] })
  expect(makePlan(d).urgent[0].lines.map(l => [l.partnerId, l.cases])).toEqual([['P2', 8], ['P1', 12]])
  const unknown = { ...d, partners: [partner({ id: 'P2', extra: true })] }
  expect(makePlan(unknown).urgent[0].lines.map(l => l.cases)).toEqual([5])
})
test('past the label date is waste, past our estimate needs a look, and the whole pallet is weighed', () => {
  const plan = makePlan(data({ pallets: [pallet({ daysLeft: -2, promised: 6, freeCases: 14 }), pallet({ id: 'B', daysLeft: -1, dateFrom: 'estimate' })] }))
  expect(waste(plan).takeOut.map(p => p.id)).toEqual(['A'])
  expect(waste(plan).lookFirst.map(p => p.id)).toEqual(['B'])
  expect(totals(plan).checkLbs).toBe(400)
})
test('changing an answer gives back only the cases nobody else has taken since', () => {
  // 36 cases. P1 was offered 15 and took 8, then P2 took 20 and P3 took the last 8.
  const offered = [{ palletId: 'A', partnerId: 'P1', cases: 15, lbs: 150 }]
  const others = [{ palletId: 'A', partnerId: 'P2', cases: 20, lbs: 200 }, { palletId: 'A', partnerId: 'P3', cases: 8, lbs: 80 }]
  expect(stillFree(offered, others, [pallet({ freeCases: 36 })])).toEqual([{ palletId: 'A', partnerId: 'P1', cases: 8, lbs: 80 }])
  expect(stillFree(offered, [], [pallet({ freeCases: 36 })])).toEqual(offered)
  expect(stillFree(offered, [{ ...others[0], cases: 36 }], [pallet({ freeCases: 36 })])).toEqual([])
})
test('unplaced cases never go below zero, even if too many were promised', () => {
  const fixed = [{ palletId: 'A', partnerId: 'P1', cases: 25, lbs: 250 }]
  expect(makePlan(data(), fixed).urgent[0].unplacedCases).toBe(0)
})
