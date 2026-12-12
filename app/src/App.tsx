import { useMemo, useState } from 'react'
import { useClaude } from './claude'
import { readCsv, type Row } from './logic/csv'
import { longDate, offersByPartner, type Offer, type Status } from './logic/offers'
import { buildData, detectKind, makePlan, requiredColumns, RULES, type FileKind, type Line } from './logic/plan'
import { Food, Home, type DayPick } from './Foods'
import { Replies } from './Offers'
import { SAMPLE } from './sample'
import { Sheet } from './Sheet'

type Files = Partial<Record<FileKind, { name: string; rows: Row[] }>>
type Decisions = { declined: string[]; offers: Record<string, { status: 'sent' | 'accepted'; lines: Line[]; offered: Line[]; text: string }> }
const KINDS: Record<FileKind, string> = { pallets: 'Pallet list', partners: 'Partner list', calendar: 'Distribution calendar', deliveries: "Delivery sheet (if you have today's)", extra: 'Partners who take extra food (if you have the list)' }
const NONE: Decisions = { declined: [], offers: {} }

const sampleFiles = (): Files => Object.fromEntries(Object.entries(SAMPLE).map(([k, f]) => [k, { name: f.name, rows: readCsv(f.text).rows }]))
const newestDay = (f: Files) => (f.pallets?.rows ?? []).map(r => r.received_date ?? '').filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort().at(-1) ?? ''
const load = (key: string): Decisions => { try { return JSON.parse(localStorage.getItem(key) ?? '') } catch { return NONE } }

export default function App() {
  const [files, setFiles] = useState<Files>(sampleFiles)
  const [isSample, setIsSample] = useState(true)
  const [today, setToday] = useState(() => newestDay(files))
  const [errors, setErrors] = useState<string[]>([])
  const [tab, setTab] = useState<'list' | 'replies' | 'sheet'>('list')
  const [foodId, setFoodId] = useState<string | null>(null)
  const [day, setDay] = useState<DayPick | null>(null)
  const [clearing, setClearing] = useState(false)
  const claude = useClaude()
  const key = `near-date|${today}|${files.pallets?.name}|${files.pallets?.rows.length}`
  const [saved, setSaved] = useState(() => ({ key, d: load(key) }))
  const decisions = saved.key === key ? saved.d : load(key)
  const decide = (d: Decisions) => { setSaved({ key, d }); try { localStorage.setItem(key, JSON.stringify(d)) } catch { /* still works, only not remembered */ } }

  const missing = (['pallets', 'partners', 'calendar'] as FileKind[]).filter(k => !files[k])
  const data = useMemo(() => missing.length || !today ? null : buildData({
    pallets: files.pallets!.rows, partners: files.partners!.rows, calendar: files.calendar!.rows, deliveries: files.deliveries?.rows ?? [], extra: files.extra?.rows,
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
    setFiles(next); setIsSample(false); setToday(newestDay(next)); setTab('list'); setFoodId(null); setDay(null)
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

  const waiting = offers.filter(o => statusOf(o.partnerId) === 'sent').length
  const tabs = [['list', 'Food to move'], ['replies', waiting ? `Answers (${waiting})` : 'Answers'], ['sheet', 'Dock sheet']] as const
  const food = plan?.urgent.find(u => u.pallet.id === foodId)

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-8">
      {isSample && <p className="mt-6 inline-block bg-hold px-3 py-1 font-semibold print:hidden">Sample data. Everything here is invented.</p>}
      {!plan && <h1 className="mt-8 text-4xl sm:text-5xl">Open this morning's files to start</h1>}
      <details className={`mt-4 print:hidden ${food && tab === 'list' ? 'hidden' : ''}`} open={!plan}>
        <summary className="link flex items-center">{plan ? `List for ${longDate(today)}. Open today's files, or see the rules` : 'Files'}</summary>
        <div className="grid gap-8 pb-5 pt-2 md:grid-cols-2">
          <div>
            <label className="block font-semibold">Open this morning's exports (CSV files, all at once)
              <input className="mt-2 block w-full font-normal file:mr-3 file:min-h-12 file:cursor-pointer file:rounded-md file:border-0 file:bg-act file:px-5 file:font-semibold file:text-white" type="file" accept=".csv" multiple onChange={e => open(e.target.files)} /></label>
            <p className="mt-1 text-soft">Files stay on this computer.</p>
            <ul className="mt-3">{(Object.keys(KINDS) as FileKind[]).map(k => <li key={k}><b>{KINDS[k]}:</b> {files[k] ? `${files[k].name}, ${files[k].rows.length} rows` : <span className={k === 'deliveries' || k === 'extra' ? '' : 'font-semibold text-bad'}>{k === 'deliveries' || k === 'extra' ? 'not opened' : 'still needed'}</span>}</li>)}</ul>
            <label className="mt-3 flex flex-wrap items-center gap-3 font-semibold">Morning of <input className="field font-normal" type="date" value={today} onChange={e => setToday(e.target.value)} /></label>
            {(Object.keys(decisions.offers).length > 0 || decisions.declined.length > 0) && <p className="mt-2">{clearing
              ? <>This removes every answer saved for this day. <button className="link ml-2 text-bad" onClick={() => { decide({ offers: {}, declined: [] }); setClearing(false); setDay(null) }}>Yes, start over</button><button className="link ml-6" onClick={() => setClearing(false)}>Keep them</button></>
              : <button className="link" onClick={() => setClearing(true)}>Start this day over</button>}</p>}
            {!isSample && <button className="link mt-2" onClick={() => { const s = sampleFiles(); setFiles(s); setIsSample(true); setToday(newestDay(s)); setErrors([]) }}>Go back to the sample data</button>}
          </div>
          <div><p className="font-semibold">Rules used. Food bank staff have not confirmed these yet.</p>
            <ul className="mt-1 list-disc pl-5">
              <li>Lists food with {RULES.urgentDays} days or less left that is not promised to an order.</li>
              <li>Food past its date is never offered. Staff throw it away after checking the label.</li>
              <li>A partner must hand out food before the last day and be able to store it. Mobile markets need no storage.</li>
              <li>For today, doors must open at 10:00 AM or later.</li>
              <li>How much: the amount on your extra-food list, or {RULES.lbPerHousehold} lb for each expected household, {RULES.minCases} cases or more, and at most {RULES.maxPartnersPerPallet} partners for each pallet.</li>
              <li>Best first: on your extra-food list, takes same-day offers, has a truck coming or collects from the dock, hands out food today, then most households. Partners who need a truck we do not have come last.</li>
            </ul></div>
        </div>
      </details>
      {errors.length > 0 && <ul role="alert" className="mt-4 border-l-4 border-bad pl-4 font-semibold text-bad print:hidden">{errors.slice(0, 8).map(e => <li key={e}>{e}</li>)}{errors.length > 8 && <li>And {errors.length - 8} more.</li>}</ul>}
      {data && data.problems.length > 0 && <details className="mt-4 border-l-4 border-bad pl-4 print:hidden"><summary className="link text-bad">{data.problems.length} rows need a look</summary><ul>{data.problems.map(p => <li key={p}>{p}</li>)}</ul></details>}

      {data && plan && <>
        <nav className="mb-10 mt-8 flex flex-wrap gap-x-8 gap-y-1 border-b-2 border-ink print:hidden">
          {tabs.map(([id, name]) => <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => { setTab(id); setFoodId(null) }} className={`min-h-12 cursor-pointer border-b-[6px] font-label text-xl font-bold sm:text-2xl ${tab === id ? 'border-ink' : 'border-transparent text-soft'}`}>{name}</button>)}
        </nav>
        <main>
          {decisions.declined.length > 0 && tab !== 'sheet' && <p className="mb-6">Not today: {decisions.declined.map(id => <button key={id} className="link mr-4" onClick={() => decide({ ...decisions, declined: decisions.declined.filter(x => x !== id) })}>Put back {id}</button>)}</p>}
          {tab === 'list' && (food
            ? <Food key={food.pallet.id} u={food} plan={plan} data={data} offers={offers} statusOf={statusOf} sentText={id => decisions.offers[id]?.text} claude={claude} actions={actions} onSkip={skip} onOpen={setFoodId} onBack={() => setFoodId(null)} />
            : <><Home plan={plan} data={data} statusOf={statusOf} pick={day} onPick={setDay} onOpen={setFoodId} /></>)}
          {tab === 'replies' && <Replies offers={offers} today={today} statusOf={statusOf} sentText={id => decisions.offers[id]?.text} claude={claude} actions={actions} />}
          {tab === 'sheet' && <Sheet plan={plan} offers={offers} today={today} statusOf={statusOf} sample={isSample} />}
        </main>
      </>}
    </div>
  )
}
