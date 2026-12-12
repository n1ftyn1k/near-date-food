import { expect, test } from 'vitest'
import { SAMPLE } from '../sample'
import { readCsv } from './csv'
import { buildData, makePlan, totals } from './plan'

test('the sample files give a plan that adds up', () => {
  const rows = Object.fromEntries(Object.entries(SAMPLE).map(([k, f]) => [k, readCsv(f.text).rows])) as Record<keyof typeof SAMPLE, Record<string, string>[]>
  const plan = makePlan(buildData(rows, '2026-12-11'))
  const t = totals(plan)
  expect(t.placedLbs + t.unplacedLbs).toBeCloseTo(t.urgentLbs)
  expect(t.checkPallets).toBe(13)
  for (const u of plan.urgent) expect(u.lines.reduce((s, l) => s + l.cases, 0) + u.unplacedCases).toBe(u.pallet.freeCases)
})
