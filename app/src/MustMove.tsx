import { DayLabel } from './DayLabel'
import { casesWord, partnerName, type Status, STATUS } from './logic/offers'
import { addDays, dayName, olderButFresher, palletLbs, RULES, type Data, type Placement, type Plan } from './logic/plan'

const n = (x: number) => Math.round(x).toLocaleString('en-US')

function PalletRow({ u, data, statusOf, onSkip }: { u: Placement; data: Data; statusOf: (id: string) => Status; onSkip: (id: string) => void }) {
  const p = u.pallet
  const older = olderButFresher(p, data.pallets)
  const reasons = (id: string) => u.matches.find(m => m.partner.id === id)?.reasons ?? []
  const others = u.matches.filter(m => !u.lines.some(l => l.partnerId === m.partner.id))
  return (
    <li className="border-t border-line py-5 first:border-t-0 first:pt-0">
      <h3 className="text-2xl">{p.item}</h3>
      <p className="text-soft">
        {p.freeCases} free cases, {n(palletLbs(p))} lb. {p.storage}, at {p.location}. Pallet {p.id}. {p.dateFrom === 'label' ? 'Date from the label.' : 'Date is an estimate, no label date.'}
      </p>
      {!p.posted && <p className="font-semibold text-bad">Not on the ordering portal, so no partner can see it.</p>}
      {older.length > 0 && <p className="font-semibold">Oldest first would get this wrong: {older.length} {older.length === 1 ? 'pallet' : 'pallets'} of this item came in earlier but {older.length === 1 ? 'keeps' : 'keep'} longer.</p>}
      <ul className="mt-3 grid gap-3">
        {u.lines.map(l => (
          <li key={l.partnerId} className="grid gap-x-5 rounded-md bg-panel px-4 py-3 sm:grid-cols-[8.5rem_1fr_auto]">
            <p className="font-label text-xl font-bold">{partnerName(l.partnerId)}<span className="block text-lg font-semibold">{casesWord(l.cases)}</span></p>
            <p>{reasons(l.partnerId).join('. ')}.{statusOf(l.partnerId) !== 'suggested' && <b className="block">{STATUS[statusOf(l.partnerId)]}</b>}</p>
            {statusOf(l.partnerId) === 'suggested' && <button className="link justify-self-start" aria-label={`Skip ${partnerName(l.partnerId)} today`} onClick={() => onSkip(l.partnerId)}>Skip today</button>}
          </li>
        ))}
      </ul>
      {u.unplacedCases > 0 && <p className="mt-3 font-semibold text-bad">{u.unplacedCases} cases ({n(u.unplacedCases * p.lbPerCase)} lb) still need a home. Staff decide where.</p>}
      {others.length > 0 && (
        <details className="mt-2">
          <summary className="link inline-flex items-center">{others.length} other {others.length === 1 ? 'partner' : 'partners'} could use it</summary>
          <ul className="mt-1 grid gap-2">{others.map(m => <li key={m.partner.id}><b>{partnerName(m.partner.id)}</b>: {m.reasons.join('. ')}.</li>)}</ul>
        </details>
      )}
    </li>
  )
}

export function MustMove(props: { plan: Plan; data: Data; statusOf: (id: string) => Status; onSkip: (id: string) => void }) {
  const { plan, data } = props
  const days = [...new Set(plan.urgent.map(u => u.pallet.daysLeft!))]
  if (!plan.urgent.length) return <p className="text-xl">Nothing has {RULES.urgentDays} days or less left. Check the list again tomorrow morning.</p>
  return (
    <div className="grid gap-12">
      {days.map(d => {
        const date = addDays(data.today, d)
        const rows = plan.urgent.filter(u => u.pallet.daysLeft === d)
        const open = data.distributions.filter(x => x.date >= data.today && x.date <= date).map(x => x.date).sort().at(-1)
        return (
          <section key={d} className="grid gap-5 sm:grid-cols-[9rem_1fr] sm:gap-8">
            <div className="sm:sticky sm:top-4 sm:self-start"><DayLabel date={date} /></div>
            <div>
              <h2 className="text-3xl">{rows.length} {rows.length === 1 ? 'pallet' : 'pallets'}, {n(rows.reduce((s, u) => s + palletLbs(u.pallet), 0))} lb, last day {d === 0 ? 'today' : dayName(date)}</h2>
              {open && open < date && <p className="mt-1 text-lg">No partner hands out food on {dayName(date)}, so this has to reach people by {open === data.today ? 'today' : dayName(open)}.</p>}
              <ul className="mt-5">{rows.map(u => <PalletRow key={u.pallet.id} u={u} {...props} />)}</ul>
            </div>
          </section>
        )
      })}
    </div>
  )
}

export function HoldList({ plan, data }: { plan: Plan; data: Data }) {
  if (!plan.checkFirst.length) return null
  return (
    <section className="mt-14 border-4 border-hold">
      <div className="bg-hold px-5 py-4"><h2 className="text-3xl">Hold {plan.checkFirst.length} pallets for a staff check</h2><p>These are past their date or our estimate. This tool never offers them. Staff decide what happens next.</p></div>
      <div className="overflow-x-auto px-5 py-3">
        <table className="sheet"><thead><tr><th>Item</th><th>Location</th><th>Weight</th><th>Past since</th></tr></thead>
          <tbody>{plan.checkFirst.map(p => <tr key={p.id}><td><b>{p.item}</b><br />{p.id}</td><td>{p.location}</td><td>{n(palletLbs(p))} lb</td><td>{addDays(data.today, p.daysLeft!).slice(5).replace('-', '/')} ({p.dateFrom})</td></tr>)}</tbody></table>
      </div>
    </section>
  )
}
