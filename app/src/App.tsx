import { useEffect, useMemo, useState } from 'react'
import { useClaude } from './claude'
import { readCsv } from './logic/csv'
import { offersByPartner, partnerName, shortDate, type Offer, type Status } from './logic/offers'
import { buildData, detectKind, makePlan, stillFree, type FileKind, type Line } from './logic/plan'
import { Food, Home, type DayPick } from './Foods'
import { Replies } from './Offers'
import { SAMPLE } from './sample'
import { Sheet } from './Sheet'
import { Start, type Files } from './Start'

type Tab = 'files' | 'list' | 'replies' | 'sheet'
/** `declined` is everyone to leave out today. `refused` is the part of it who said no, the rest were skipped. */
type Decisions = { declined: string[]; refused?: string[]; offers: Record<string, { status: 'sent' | 'accepted'; lines: Line[]; offered: Line[]; text: string }> }
const NONE: Decisions = { declined: [], offers: {} }

const toFiles = (f: Partial<Record<FileKind, { name: string; text: string }>>): Files => Object.fromEntries(Object.entries(f).map(([k, x]) => [k, { ...x, rows: readCsv(x.text).rows }]))
const newestDay = (f: Files) => (f.pallets?.rows ?? []).map(r => r.received_date ?? '').filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort().at(-1) ?? ''
const load = (key: string): Decisions => { try { return JSON.parse(localStorage.getItem(key) ?? '') } catch { return NONE } }

// A refresh in the middle of the morning keeps the open lists. The next day starts at step 1 again.
const OPEN = 'near-date|open'
const calendarDay = () => new Date().toDateString()
type Opened = { files: Files; isSample: boolean; today: string }
function reopen(): Opened {
  try {
    const o = JSON.parse(localStorage.getItem(OPEN) ?? '')
    if (o.on === calendarDay()) return { files: toFiles(o.isSample ? SAMPLE : o.files), isSample: o.isSample, today: o.today }
  } catch { /* nothing saved */ }
  return { files: {}, isSample: false, today: '' }
}

export default function App() {
  const [opened, setOpened] = useState(reopen)
  const { files, isSample, today } = opened
  const [errors, setErrors] = useState<string[]>([])
  const [tab, setTab] = useState<Tab>(() => (files.pallets && files.partners && files.calendar && today ? 'list' : 'files'))
  const [foodId, setFoodId] = useState<string | null>(null)
  const [day, setDay] = useState<DayPick | null>(null)
  const claude = useClaude()
  const key = `near-date|${isSample ? 'sample|' : ''}${today}|${files.pallets?.name}|${files.pallets?.rows.length}`
  const [saved, setSaved] = useState(() => ({ key, d: load(key) }))
  const decisions = saved.key === key ? saved.d : load(key)
  const decide = (d: Decisions) => { setSaved({ key, d }); try { localStorage.setItem(key, JSON.stringify(d)) } catch { /* still works, only not remembered */ } }

  useEffect(() => {
    const texts = isSample ? {} : Object.fromEntries(Object.entries(files).map(([k, f]) => [k, { name: f.name, text: f.text }]))
    try { localStorage.setItem(OPEN, JSON.stringify({ on: calendarDay(), isSample, today, files: texts })) } catch { /* too big to keep, so a refresh asks for the lists again */ }
  }, [files, isSample, today])
  const goTo = (t: Tab) => { setTab(t); setFoodId(null); window.scrollTo(0, 0) }

  const missing = (['pallets', 'partners', 'calendar'] as FileKind[]).filter(k => !files[k])
  const data = useMemo(() => missing.length || !today ? null : buildData({
    pallets: files.pallets!.rows, partners: files.partners!.rows, calendar: files.calendar!.rows, deliveries: files.deliveries?.rows ?? [], extra: files.extra?.rows,
  }, today), [files, today, missing.length])
  const plan = useMemo(() => data && makePlan(data, Object.values(decisions.offers).flatMap(o => o.lines), decisions.declined), [data, decisions])
  const offers = useMemo(() => (plan ? offersByPartner(plan) : []), [plan])
  const statusOf = (id: string): Status => decisions.offers[id]?.status ?? 'suggested'

  async function open(list: File[]) {
    if (!list.length) return
    const next: Files = isSample ? {} : { ...files }
    const problems: string[] = []
    for (const f of list) {
      if (/\.xlsx?$/i.test(f.name)) { problems.push(`${f.name} is an Excel file. Save it as CSV first. See "My list is an Excel file, or will not open" below.`); continue }
      const text = await f.text()
      const { rows, problems: p } = readCsv(text)
      const kind = detectKind(Object.keys(rows[0] ?? {}))
      if (!kind) { problems.push(`${f.name} was not recognized. Check that it is one of the lists below. If it is, a column may be missing. See "My list is an Excel file, or will not open" below.`); continue }
      next[kind] = { name: f.name, rows, text }
      problems.push(...p.map(x => `${f.name}, ${x}`))
    }
    setErrors(problems)
    if (!Object.keys(next).length) return
    setOpened({ files: next, isSample: false, today: newestDay(next) }); setFoodId(null); setDay(null)
  }

  const openSample = () => { const f = toFiles(SAMPLE); setErrors([]); setOpened({ files: f, isSample: true, today: newestDay(f) }); setDay(null) }

  const refused = decisions.refused ?? []
  const skipped = decisions.declined.filter(id => !refused.includes(id))
  const putBack = (id: string) => decide({ ...decisions, declined: decisions.declined.filter(x => x !== id), refused: refused.filter(x => x !== id) })
  const skip = (id: string) => decide({ ...decisions, declined: [...decisions.declined, id] })
  const actions = {
    onSend: (o: Offer, text: string) => {
      const lines = o.lines.map(({ palletId, partnerId, cases, lbs }) => ({ palletId, partnerId, cases, lbs }))
      decide({ ...decisions, offers: { ...decisions.offers, [o.partnerId]: { status: 'sent', lines, offered: lines, text } } })
    },
    onAnswer: (id: string, lines: Line[]) => {
      const { [id]: old, ...rest } = decisions.offers
      decide(lines.length ? { ...decisions, offers: { ...rest, [id]: { ...old, status: 'accepted', lines } } } : { declined: [...decisions.declined, id], refused: [...refused, id], offers: rest })
    },
    onUndo: (id: string) => {
      const { [id]: old, ...rest } = decisions.offers
      decide({ ...decisions, offers: old.status === 'accepted' ? { ...rest, [id]: { ...old, status: 'sent', lines: stillFree(old.offered, Object.values(rest).flatMap(o => o.lines), data!.pallets) } } : rest })
    },
  }

  const waiting = offers.filter(o => statusOf(o.partnerId) === 'sent').length
  const tabs: [Tab, string][] = [['files', 'Open lists'], ['list', 'Move food'], ['replies', waiting ? `Answers (${waiting})` : 'Answers'], ['sheet', 'Print sheet']]
  const food = plan?.urgent.find(u => u.pallet.id === foodId)
  const touched = Object.keys(decisions.offers).length > 0 || decisions.declined.length > 0

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-8">
      <header className="flex items-center justify-between gap-4 pt-4 print:hidden">
        <p className="font-label text-xl font-bold">Morning List</p>
        {plan && <p className="text-right text-base">{isSample ? <span className="rounded-sm bg-hold px-2 py-0.5 font-semibold">Sample data from {shortDate(today)}</span> : shortDate(today)}</p>}
      </header>
      <nav aria-label="Steps" className="mb-5 mt-1 border-b-2 border-ink print:hidden sm:mb-5">
        <ol className="grid grid-cols-4 sm:flex sm:gap-10">{tabs.map(([id, name], i) => {
          const on = tab === id, done = id === 'files' && !!plan
          return <li key={id}><button disabled={!plan && id !== 'files'} aria-current={on ? 'step' : undefined} onClick={() => goTo(id)} className={`flex h-full min-h-14 w-full cursor-pointer flex-col items-center gap-1 border-b-[6px] pb-2 pt-1 text-center font-label text-base leading-tight font-bold disabled:cursor-default disabled:opacity-60 sm:flex-row sm:gap-3 sm:text-2xl ${on ? 'border-ink' : 'border-transparent text-soft'}`}>
            <span aria-hidden="true" className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-xl ${on ? 'bg-ink text-white' : done ? 'bg-[#2e7d32] text-white' : 'border-2 border-soft'}`}>{done && !on ? '✓' : i + 1}</span>{name}</button></li> })}</ol>
      </nav>
      <main>
        {tab === 'files' && <Start files={files} today={today} isSample={isSample} errors={errors} problems={data?.problems ?? []} ready={!!plan} onFiles={open} onSample={openSample} onDay={d => setOpened({ ...opened, today: d })} onNext={() => goTo('list')}>
          {touched && <details className="border-b border-line py-2" onToggle={() => setDay(null)}><summary className="link flex items-center text-xl">Start this day over</summary>
            <p className="pb-3">This clears everything recorded for this day: messages, answers and skipped partners. <button className="link ml-2 text-bad" onClick={() => decide({ offers: {}, declined: [] })}>Yes, start over</button></p></details>}
        </Start>}
        {data && plan && <>
          {skipped.length > 0 && (tab === 'list' || tab === 'replies') && <p className="mb-6">Skipped today: {skipped.map(id => <button key={id} className="link mr-4" onClick={() => putBack(id)}>Put back {partnerName(id)}</button>)}</p>}
          {tab === 'list' && (food
            ? <Food key={food.pallet.id} u={food} plan={plan} data={data} offers={offers} statusOf={statusOf} sentText={id => decisions.offers[id]?.text} claude={claude} actions={actions} refused={refused} onPutBack={putBack} onSkip={skip} onOpen={setFoodId} onBack={() => goTo('list')} onPrint={() => goTo('sheet')} />
            : <Home sample={isSample} plan={plan} data={data} statusOf={statusOf} pick={day} onPick={setDay} onOpen={setFoodId} onPrint={() => goTo('sheet')} />)}
          {tab === 'replies' && <Replies offers={offers} today={today} statusOf={statusOf} sentText={id => decisions.offers[id]?.text} claude={claude} actions={actions} onMove={() => goTo('list')} onPrint={() => goTo('sheet')} refused={refused} onPutBack={putBack} toAsk={plan.urgent.filter(u => u.lines.some(l => statusOf(l.partnerId) === 'suggested')).length} />}
          {tab === 'sheet' && <Sheet plan={plan} offers={offers} today={today} statusOf={statusOf} sample={isSample} onMove={() => goTo('list')} />}
        </>}
      </main>
    </div>
  )
}
