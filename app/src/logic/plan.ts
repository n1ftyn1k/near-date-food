import type { Row } from './csv'

// Working assumptions. Listed in BRIEF.md and shown on the page; staff have not confirmed them.
export const RULES = {
  urgentDays: 3,
  lbPerHousehold: 10,
  maxPartnersPerPallet: 3,
  minCases: 5,
  earliestDoorsToday: '10:00',
}

export type Pallet = {
  id: string; item: string; category: string; storage: string; source: string; location: string
  daysLeft: number | null; dateFrom: 'label' | 'estimate' | 'none'; labelDate: string
  received: string; donated: string; sortedOn: string
  cases: number; promised: number; freeCases: number; lbPerCase: number; posted: boolean
}
export type Partner = {
  id: string; type: string; town: string; picksUp: boolean; cooler: boolean; freezer: boolean
  coldPallets: number; dryPallets: number; sameDay: 'yes' | 'call first' | 'no' | 'not known'
  /** On the food bank's list of partners who can take extra food. `extraLb` is null when the amount is not known. */
  extra: boolean; extraLb: number | null
}
export type Distribution = { date: string; partnerId: string; type: string; doors: string; households: number; palletsPlanned: number }
export type TruckStop = { partnerId: string; window: string }
export type Data = {
  today: string; pallets: Pallet[]; partners: Partner[]; distributions: Distribution[]; stops: TruckStop[]; problems: string[]
}

const COLUMNS = {
  pallets: ['pallet_id', 'item_description', 'category', 'storage', 'est_days_left', 'est_basis', 'cases_on_hand', 'lbs', 'cases_on_open_orders', 'location', 'posted_to_portal'],
  partners: ['partner_id', 'type', 'gets_food_by', 'has_cooler', 'has_freezer', 'cold_storage_pallets', 'dry_storage_pallets', 'can_take_same_day_offer'],
  calendar: ['date', 'partner_id', 'distribution_type', 'start_time', 'expected_households', 'cancelled'],
  deliveries: ['date', 'stop_type', 'who', 'window_given'],
  extra: ['partner_id', 'extra_lb'],
}
export type FileKind = keyof typeof COLUMNS
export const requiredColumns = COLUMNS

/** Works out which export a file is from its column names. */
export function detectKind(fields: string[]): FileKind | null {
  return (Object.keys(COLUMNS) as FileKind[]).find(k => COLUMNS[k].every(c => fields.includes(c))) ?? null
}

const num = (v: string | undefined) => (v == null || v.trim() === '' ? null : Number.isFinite(Number(v)) ? Number(v) : null)

export function addDays(date: string, days: number): string {
  const d = new Date(date + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Turns the exports into typed records. Rows that cannot be used are reported, never dropped quietly. */
export function buildData(rows: Record<Exclude<FileKind, 'extra'>, Row[]> & { extra?: Row[] }, today: string): Data {
  const problems: string[] = []
  const pallets: Pallet[] = []
  const count = new Map<string, number>()
  for (const r of rows.pallets) count.set(r.pallet_id, (count.get(r.pallet_id) ?? 0) + 1)
  for (const [id, n] of count) if (n > 1) problems.push(`Pallet ${id} is in the file ${n} times. Left out until someone checks it.`)
  for (const r of rows.pallets) {
    if (count.get(r.pallet_id)! > 1) continue
    const cases = num(r.cases_on_hand), open = num(r.cases_on_open_orders) ?? 0, lbs = num(r.lbs)
    if (!cases || cases < 0 || lbs == null || lbs <= 0) { problems.push(`Pallet ${r.pallet_id}: cases or weight is missing or zero. Left out.`); continue }
    if (open > cases) problems.push(`Pallet ${r.pallet_id}: ${open} cases promised but only ${cases} on hand.`)
    const daysLeft = num(r.est_days_left)
    pallets.push({
      id: r.pallet_id, item: r.item_description, category: r.category, storage: r.storage, source: r.source ?? '', location: r.location,
      daysLeft, dateFrom: daysLeft == null ? 'none' : r.est_basis === 'label' ? 'label' : 'estimate', labelDate: r.date_on_label ?? '',
      received: r.received_date ?? '', donated: r.donation_date_on_record ?? '', sortedOn: r.sorted_on ?? '',
      cases, promised: Math.min(cases, open), freeCases: Math.max(0, cases - open), lbPerCase: lbs / cases, posted: r.posted_to_portal === 'yes',
    })
  }
  const extra = new Map((rows.extra ?? []).map(r => [r.partner_id, num(r.extra_lb)]))
  const partners: Partner[] = rows.partners.map(r => ({
    id: r.partner_id, type: r.type, town: r.town ?? '', picksUp: /pickup/i.test(r.gets_food_by),
    cooler: r.has_cooler === 'yes', freezer: r.has_freezer === 'yes',
    coldPallets: num(r.cold_storage_pallets) ?? 0, dryPallets: num(r.dry_storage_pallets) ?? 0,
    sameDay: r.can_take_same_day_offer === 'yes' || r.can_take_same_day_offer === 'no' || r.can_take_same_day_offer === 'call first'
      ? r.can_take_same_day_offer : 'not known',
    extra: extra.has(r.partner_id), extraLb: extra.get(r.partner_id) ?? null,
  }))
  const known = new Set(partners.map(p => p.id))
  for (const id of extra.keys()) {
    const p = partners.find(x => x.id === id)
    if (!p) problems.push(`Extra-food list: partner ${id} is not in the partner list.`)
    else if (p.sameDay === 'no') problems.push(`Partner ${id} is on the extra-food list, but the partner list says no to same-day offers. Not suggested until someone checks.`)
  }
  const distributions: Distribution[] = []
  for (const r of rows.calendar) {
    if (r.cancelled === 'yes') continue
    if (!known.has(r.partner_id)) { problems.push(`Calendar: partner ${r.partner_id} is not in the partner list.`); continue }
    distributions.push({
      date: r.date, partnerId: r.partner_id, type: r.distribution_type, doors: r.start_time,
      households: num(r.expected_households) ?? 0, palletsPlanned: num(r.pallets_planned) ?? 0,
    })
  }
  const stops = rows.deliveries.filter(r => r.date === today && r.stop_type === 'Delivery').map(r => ({ partnerId: r.who, window: r.window_given }))
  return { today, pallets, partners, distributions, stops, problems }
}

export type Match = { partner: Partner; dist: Distribution; score: number; reasons: string[]; needsTruck: boolean }

const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const dayName = (date: string) => DAY[new Date(date + 'T00:00:00Z').getUTCDay()]
export const clock = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

/** Partners who hand out food before this pallet's last day and can store it, best first, with the reasons. */
export function matchPartners(pallet: Pallet, data: Data): Match[] {
  if (pallet.daysLeft == null || pallet.daysLeft < 0) return []
  const last = addDays(data.today, pallet.daysLeft)
  const out: Match[] = []
  for (const partner of data.partners) {
    if (partner.sameDay === 'no') continue
    const dist = data.distributions
      .filter(d => d.partnerId === partner.id && d.date >= data.today && d.date <= last && (d.date > data.today || d.doors >= RULES.earliestDoorsToday))
      .sort((a, b) => (a.date + a.doors).localeCompare(b.date + b.doors))[0]
    if (!dist) continue
    const market = dist.type === 'Mobile market'
    const stores = pallet.storage === 'Frozen' ? partner.freezer && partner.coldPallets > 0
      : pallet.storage === 'Refrigerated' ? partner.cooler && partner.coldPallets > 0
      : partner.dryPallets > 0
    if (!stores && !market) continue

    const today = dist.date === data.today
    const stop = data.stops.find(s => s.partnerId === partner.id && (!today || s.window.slice(-5) <= dist.doors))
    const sentByTruck = market || !!stop
    const reasons = [
      `${dist.type} ${today ? 'today' : dayName(dist.date)} at ${clock(dist.doors)}, about ${dist.households} households`,
      market ? 'Food goes straight out, no storage needed'
        : pallet.storage === 'Dry' ? 'Has dry storage' : pallet.storage === 'Frozen' ? 'Has a freezer' : 'Has a cooler',
      market ? 'Our truck already drops food there' : stop ? `Our truck already goes there today, ${stop.window}`
        : partner.picksUp ? 'Picks up at our dock' : 'Needs a delivery, no truck found for today',
      partner.sameDay === 'yes' ? 'Takes same-day offers' : partner.sameDay === 'call first' ? 'Call them before a same-day offer' : 'Not known if they take same-day offers',
    ]
    if (partner.extra) reasons.push('On your extra-food list')
    const score = (partner.extra ? 4 : 0) + (partner.sameDay === 'yes' ? 3 : partner.sameDay === 'call first' ? 1 : 0)
      + (sentByTruck ? 2 : partner.picksUp ? 1 : -2)
      + (today ? 1 : 0)
    out.push({ partner, dist, score, reasons, needsTruck: !sentByTruck && !partner.picksUp })
  }
  return out.sort((a, b) => b.score - a.score || b.dist.households - a.dist.households || a.partner.id.localeCompare(b.partner.id))
}

/** When an answer is changed, the partner gets back what they were offered, less anything others have been given since. */
export function stillFree(offered: Line[], others: Line[], pallets: Pallet[]): Line[] {
  return offered.flatMap(l => {
    const free = pallets.find(p => p.id === l.palletId)?.freeCases ?? 0
    const cases = Math.min(l.cases, free - others.filter(x => x.palletId === l.palletId).reduce((s, x) => s + x.cases, 0))
    return cases > 0 ? [{ ...l, cases, lbs: (l.lbs / l.cases) * cases }] : []
  })
}

export type Line = { palletId: string; partnerId: string; cases: number; lbs: number }
export type Placement = { pallet: Pallet; matches: Match[]; lines: Line[]; unplacedCases: number }
export type Plan = { urgent: Placement[]; checkFirst: Pallet[]; noDate: Pallet[] }

/**
 * Splits each urgent pallet between its best partners, nearest date first.
 * `fixed` are lines staff already approved: they stay exactly as they are and use up that partner's room.
 * `declined` are partners who said no or were dropped by staff.
 */
export function makePlan(data: Data, fixed: Line[] = [], declined: string[] = []): Plan {
  const byUrgency = (a: Pallet, b: Pallet) => a.daysLeft! - b.daysLeft! || b.freeCases * b.lbPerCase - a.freeCases * a.lbPerCase || a.id.localeCompare(b.id)
  const dated = data.pallets.filter(p => p.daysLeft != null)
  const checkFirst = dated.filter(p => p.daysLeft! < 0).sort(byUrgency)
  const urgentPallets = dated.filter(p => p.daysLeft! >= 0 && p.daysLeft! <= RULES.urgentDays && p.freeCases > 0).sort(byUrgency)
  const closed = new Set([...declined, ...fixed.map(l => l.partnerId)])
  const usedLb = new Map<string, number>()
  const usedPallets = new Map<string, number>()

  const urgent = urgentPallets.map(pallet => {
    const lines = fixed.filter(l => l.palletId === pallet.id)
    let left = pallet.freeCases - lines.reduce((s, l) => s + l.cases, 0)
    const matches = matchPartners(pallet, data).filter(m => !declined.includes(m.partner.id))
    for (const m of matches) {
      if (left <= 0 || lines.length >= RULES.maxPartnersPerPallet) break
      if (closed.has(m.partner.id)) continue
      const market = m.dist.type === 'Mobile market'
      const kind = market ? 'market' : pallet.storage === 'Dry' ? 'dry' : 'cold'
      const room = market ? m.dist.palletsPlanned : kind === 'dry' ? m.partner.dryPallets : m.partner.coldPallets
      const roomKey = `${m.partner.id}|${kind}`
      const casesPerPallet = pallet.freeCases
      const byRoom = Math.floor((room - (usedPallets.get(roomKey) ?? 0)) * casesPerPallet + 1e-9)
      const canUse = m.partner.extraLb ?? m.dist.households * RULES.lbPerHousehold
      const byPeople = Math.floor((canUse - (usedLb.get(m.partner.id) ?? 0)) / pallet.lbPerCase + 1e-9)
      const cases = Math.min(left, byRoom, byPeople)
      if (cases < Math.min(RULES.minCases, left)) continue
      const lbs = cases * pallet.lbPerCase
      lines.push({ palletId: pallet.id, partnerId: m.partner.id, cases, lbs })
      usedLb.set(m.partner.id, (usedLb.get(m.partner.id) ?? 0) + lbs)
      usedPallets.set(roomKey, (usedPallets.get(roomKey) ?? 0) + cases / casesPerPallet)
      left -= cases
    }
    return { pallet, matches, lines, unplacedCases: Math.max(0, left) }
  })
  return { urgent, checkFirst, noDate: data.pallets.filter(p => p.daysLeft == null) }
}

/** Pallets of the same item that came in earlier but have more time left: "oldest first" would pick these before this one. */
export const olderButFresher = (p: Pallet, all: Pallet[]) =>
  all.filter(o => o.item === p.item && o.freeCases > 0 && o.daysLeft != null && p.daysLeft != null && o.donated && o.donated < p.donated && o.daysLeft > p.daysLeft)

export const palletLbs = (p: Pallet) => p.freeCases * p.lbPerCase

/** Past-date food is waste. Where the label has no date we only have an estimate, so someone looks before it goes. */
export const waste = (plan: Plan) => ({ takeOut: plan.checkFirst.filter(p => p.dateFrom === 'label'), lookFirst: plan.checkFirst.filter(p => p.dateFrom !== 'label') })
export const wholeLbs = (p: Pallet) => p.cases * p.lbPerCase

export function totals(plan: Plan) {
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
  return {
    urgentPallets: plan.urgent.length,
    urgentLbs: sum(plan.urgent.map(u => palletLbs(u.pallet))),
    placedLbs: sum(plan.urgent.flatMap(u => u.lines.map(l => l.lbs))),
    unplacedLbs: sum(plan.urgent.map(u => u.unplacedCases * u.pallet.lbPerCase)),
    checkPallets: plan.checkFirst.length,
    checkLbs: sum(plan.checkFirst.map(wholeLbs)),
    partners: new Set(plan.urgent.flatMap(u => u.lines.map(l => l.partnerId))).size,
  }
}
