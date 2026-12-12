import { useMemo, useState } from 'react'
import { readCsv, type Row } from './logic/csv'
import { longDate, offersByPartner, type Offer, type Status } from './logic/offers'
import { addDays, buildData, dayName, detectKind, makePlan, requiredColumns, RULES, totals, type FileKind, type Line } from './logic/plan'
import { HoldList, MustMove } from './MustMove'
import { Offers } from './Offers'
import { SAMPLE } from './sample'
import { Sheet } from './Sheet'

type Files = Partial<Record<FileKind, { name: string; rows: Row[] }>>
type Decisions = { declined: string[]; offers: Record<string, { status: 'sent' | 'accepted'; lines: Line[]; offered: Line[]; text: string }> }
const KINDS: Record<FileKind, string> = { pallets: 'Pallet list', partners: 'Partner list', calendar: 'Distribution calendar', deliveries: "Delivery sheet (if you have today's)" }
const NONE: Decisions = { declined: [], offers: {} }

const sampleFiles = (): Files => Object.fromEntries(Object.entries(SAMPLE).map(([k, f]) => [k, { name: f.name, rows: readCsv(f.text).rows }]))
const newestDay = (f: Files) => (f.pallets?.rows ?? []).map(r => r.received_date ?? '').filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort().at(-1) ?? ''
const load = (key: string): Decisions => { try { return JSON.parse(localStorage.getItem(key) ?? '') } catch { return NONE } }
const n = (x: number) => Math.round(x).toLocaleString('en-US')

export default function App() {
  const [files, setFiles] = useState<Files>(sampleFiles)
  const [isSample, setIsSample] = useState(true)
  const [today, setToday] = useState(() => newestDay(files))
  const [errors, setErrors] = useState<string[]>([])
  const [tab, setTab] = useState<'list' | 'offers' | 'sheet'>('list')
  const key = `near-date|${today}|${files.pallets?.name}|${files.pallets?.rows.length}`
  const [saved, setSaved] = useState(() => ({ key, d: load(key) }))
  const decisions = saved.key === key ? saved.d : load(key)
  const decide = (d: Decisions) => { setSaved({ key, d }); try { localStorage.setItem(key, JSON.stringify(d)) } catch { /* still works, only not remembered */ } }

  const missing = (['pallets', 'partners', 'calendar'] as FileKind[]).filter(k => !files[k])
  const data = useMemo(() => missing.length || !today ? null : buildData({
    pallets: files.pallets!.rows, partners: files.partners!.rows, calendar: files.calendar!.rows, deliveries: files.deliveries?.rows ?? [],
  }, today), [files, today, missing.length])
  const plan = useMemo(() => data && makePlan(data, Object.values(decisions.offers).flatMap(o => o.lines), decisions.declined), [data, decisions])
  const offers = useMemo(() => (plan ? offersByPartner(plan) : []), [plan])
  const statusOf = (id: string): Status => decisions.offers[id]?.status ?? 'suggested'

  async function open(list: FileList | null) {
    if (!list?.length) return
    const next: Files = isSample ? {} : { ...files }
    const problems: string[] = []
    for (const f of list) {
      const { rows, problems: p } = readCsv(await f.text())
      const kind = detectKind(Object.keys(rows[0] ?? {}))
      if (!kind) { problems.push(`${f.name} was not recognised. It needs the columns of a pallet list, partner list, calendar or delivery sheet. A pallet list needs: ${requiredColumns.pallets.join(', ')}.`); continue }
      next[kind] = { name: f.name, rows }
      problems.push(...p.map(x => `${f.name}, ${x}`))
    }
    setErrors(problems)
    if (!Object.keys(next).length) return
    setFiles(next); setIsSample(false); setToday(newestDay(next)); setTab('list')
  }

  const skip = (id: string) => decide({ ...decisions, declined: [...decisions.declined, id] })
  const actions = {
    onSend: (o: Offer, text: string) => {
      const lines = o.lines.map(({ palletId, partnerId, cases, lbs }) => ({ palletId, partnerId, cases, lbs }))
      decide({ ...decisions, offers: { ...decisions.offers, [o.partnerId]: { status: 'sent', lines, offered: lines, text } } })
    },
    onAnswer: (id: string, lines: Line[]) => {
      const { [id]: old, ...rest } = decisions.offers
      decide(lines.length ? { ...decisions, offers: { ...rest, [id]: { ...old, status: 'accepted', lines } } } : { declined: [...decisions.declined, id], offers: rest })
    },
    onUndo: (id: string) => {
      const { [id]: old, ...rest } = decisions.offers
      decide({ ...decisions, offers: old.status === 'accepted' ? { ...rest, [id]: { ...old, status: 'sent', lines: old.offered } } : rest })
    },
  }

  const t = plan && totals(plan)
  const yesLbs = Object.values(decisions.offers).filter(o => o.status === 'accepted').flatMap(o => o.lines).reduce((s, l) => s + l.lbs, 0)
  const lastDay = addDays(today || '2026-01-01', RULES.urgentDays)
  const tabs = [['list', 'What must move'], ['offers', `Offers (${offers.length})`], ['sheet', 'Warehouse sheet']] as const

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-8">
      <header className="pt-8 print:hidden sm:pt-12">
        {isSample && <p className="mb-4 inline-block bg-hold px-3 py-1 font-semibold">Sample data. Everything here is invented.</p>}
        {t ? <>
          <h1 className="max-w-4xl text-4xl sm:text-6xl">{n(t.urgentLbs)} lb of food needs a home by {dayName(lastDay)}</h1>
          <p className="mt-4 max-w-3xl text-xl">
            That is {t.urgentPallets} pallets nobody has ordered in full. {t.partners} partners could take {n(t.placedLbs)} lb of it.{' '}
            {t.unplacedLbs >= 1 ? `${n(t.unplacedLbs)} lb still needs a place.` : 'All of it has a possible place.'}{yesLbs > 0 && <b> {n(yesLbs)} lb has a yes so far.</b>}
          </p>
          {t.checkPallets > 0 && <p className="mt-2 max-w-3xl text-xl"><a className="link" href="#hold" onClick={() => setTab('list')}>{t.checkPallets} more pallets are past their date</a> and wait for a staff check.</p>}
          {tab === 'list' && offers.length > 0 && <button className="btn mt-5 text-xl" onClick={() => setTab('offers')}>Write the offers to partners</button>}
        </> : <h1 className="text-4xl sm:text-5xl">Open this morning's files to start</h1>}
      </header>

      <details className="mt-6 rounded-md bg-panel px-4 py-2 print:hidden sm:px-6" open={!plan}>
        <summary className="link flex items-center">{plan ? `List for ${longDate(today)}. Change the files or see the rules` : 'Files'}</summary>
        <div className="grid gap-8 pb-5 pt-2 md:grid-cols-2">
          <div>
            <label className="block font-semibold">Open this morning's exports (CSV files, all at once)
              <input className="mt-2 block w-full font-normal file:mr-3 file:min-h-12 file:cursor-pointer file:rounded-md file:border-0 file:bg-act file:px-5 file:font-semibold file:text-white" type="file" accept=".csv" multiple onChange={e => open(e.target.files)} /></label>
            <p className="mt-1 text-soft">Files stay on this computer.</p>
            <ul className="mt-3">{(Object.keys(KINDS) as FileKind[]).map(k => <li key={k}><b>{KINDS[k]}:</b> {files[k] ? `${files[k].name}, ${files[k].rows.length} rows` : <span className={k === 'deliveries' ? '' : 'font-semibold text-bad'}>{k === 'deliveries' ? 'not opened' : 'still needed'}</span>}</li>)}</ul>
            <label className="mt-3 flex flex-wrap items-center gap-3 font-semibold">Morning of <input className="field font-normal" type="date" value={today} onChange={e => setToday(e.target.value)} /></label>
            {!isSample && <button className="link mt-2" onClick={() => { const s = sampleFiles(); setFiles(s); setIsSample(true); setToday(newestDay(s)); setErrors([]) }}>Go back to the sample data</button>}
          </div>
          <div><p className="font-semibold">Rules used. Food bank staff have not confirmed these yet.</p>
            <ul className="mt-1 list-disc pl-5">
              <li>Lists food with {RULES.urgentDays} days or less left that is not promised to an order.</li>
              <li>Food past its date is held for staff and never offered.</li>
              <li>A partner must hand out food before the last day and be able to store it. Mobile markets need no storage.</li>
              <li>For today, doors must open at 10:00 AM or later.</li>
              <li>Up to {RULES.lbPerHousehold} lb for each expected household, {RULES.minCases} cases or more, and at most {RULES.maxPartnersPerPallet} partners for each pallet.</li>
              <li>Best first: takes same-day offers, has a truck coming or collects from the dock, hands out food today, then most households. Partners who need a truck we do not have come last.</li>
            </ul></div>
        </div>
      </details>
      {errors.length > 0 && <ul role="alert" className="mt-4 border-l-4 border-bad pl-4 font-semibold text-bad print:hidden">{errors.slice(0, 8).map(e => <li key={e}>{e}</li>)}{errors.length > 8 && <li>And {errors.length - 8} more.</li>}</ul>}
      {data && data.problems.length > 0 && <details className="mt-4 border-l-4 border-bad pl-4 print:hidden"><summary className="link text-bad">{data.problems.length} rows need a look</summary><ul>{data.problems.map(p => <li key={p}>{p}</li>)}</ul></details>}

      {data && plan && <>
        <nav className="mb-10 mt-8 flex flex-wrap gap-x-8 gap-y-1 border-b-2 border-ink print:hidden">
          {tabs.map(([id, name]) => <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)} className={`min-h-12 cursor-pointer border-b-[6px] font-label text-xl font-bold sm:text-2xl ${tab === id ? 'border-ink' : 'border-transparent text-soft'}`}>{name}</button>)}
        </nav>
        <main>
          {decisions.declined.length > 0 && tab !== 'sheet' && <p className="mb-6">Not today: {decisions.declined.map(id => <button key={id} className="link mr-4" onClick={() => decide({ ...decisions, declined: decisions.declined.filter(x => x !== id) })}>Put back {id}</button>)}</p>}
          {tab === 'list' && <><MustMove plan={plan} data={data} statusOf={statusOf} onSkip={skip} /><div id="hold"><HoldList plan={plan} data={data} /></div></>}
          {tab === 'offers' && <Offers offers={offers} today={today} statusOf={statusOf} sentText={id => decisions.offers[id]?.text} actions={actions} />}
          {tab === 'sheet' && <Sheet plan={plan} offers={offers} today={today} statusOf={statusOf} sample={isSample} />}
        </main>
      </>}
    </div>
  )
}
