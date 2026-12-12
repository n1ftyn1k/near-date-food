import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Row } from './logic/csv'
import { longDate } from './logic/offers'
import { RULES, type FileKind } from './logic/plan'

export type Files = Partial<Record<FileKind, { name: string; rows: Row[]; text: string }>>
const LISTS: [FileKind, string, string][] = [
  ['pallets', 'Pallet list', 'What is in the warehouse, and when it expires'],
  ['partners', 'Partner list', 'Who your partners are, and what they can store'],
  ['calendar', 'Distribution calendar', 'When each partner hands out food'],
]
const EXTRAS: [FileKind, string, string][] = [
  ['extra', 'Extra-food list', 'Partners who said they can take extra food'],
  ['deliveries', "Today's delivery sheet", 'Where your trucks already go'],
]
const COUNTED: Partial<Record<FileKind, string>> = { pallets: 'pallets', partners: 'partners', extra: 'partners' }

/** Step 1. Nothing else can happen until the three lists are in, so this screen asks for only that. */
export function Start({ files, today, isSample, errors, problems, ready, onFiles, onSample, onDay, onNext, children }: {
  files: Files; today: string; isSample: boolean; errors: string[]; problems: string[]; ready: boolean
  onFiles: (f: File[]) => void; onSample: () => void; onDay: (d: string) => void; onNext: () => void; children?: ReactNode
}) {
  const [over, setOver] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (ready) next.current?.scrollIntoView({ block: 'nearest' }) }, [ready])
  const missing = LISTS.filter(([k]) => !files[k])
  const some = missing.length < LISTS.length
  const choose = <>
    <input ref={picker} className="sr-only" tabIndex={-1} aria-label="Choose files" type="file" accept=".csv" multiple onChange={e => { onFiles([...e.target.files ?? []]); e.target.value = '' }} />
    <button className={`${ready ? 'btn2' : 'btn'} big`} onClick={() => picker.current?.click()}>{ready ? 'Open different lists' : some ? 'Open the missing lists' : 'Open my lists'}</button></>
  const row = ([k, name, what]: [FileKind, string, string], optional: boolean) => {
    const f = files[k]
    return <li key={k} className="flex items-center gap-4 border-b border-line py-4">
      <span aria-hidden="true" className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl font-bold ${f ? 'bg-[#2e7d32] text-white' : 'border-2 border-dashed border-soft'}`}>{f ? '✓' : ''}</span>
      <span className="grow"><b className="font-label text-2xl leading-tight">{name}</b><span className="block">{what}</span></span>
      <span className={`shrink-0 text-right ${f ? 'font-semibold text-[#2e7d32]' : optional ? 'text-soft' : 'font-semibold'}`}>{f ? (COUNTED[k] ? `${f.rows.length} ${COUNTED[k]}` : 'Open') : optional ? 'If you have it' : 'Needed'}</span></li>
  }
  return (
    <div onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); onFiles([...e.dataTransfer.files]) }}>
      <h1 className="max-w-4xl text-4xl sm:text-6xl">{ready ? 'Your lists are open' : some ? `${missing.length} more ${missing.length === 1 ? 'list' : 'lists'} to go` : "Start here: open this morning's lists"}</h1>
      <p className="mt-3 max-w-3xl text-xl">{ready ? <>This is the food for <b>{longDate(today)}</b>.{isSample && ' These are sample lists. Everything in them is invented.'}</> : 'Pick the three lists below from this computer. You can pick them all at once.'}</p>

      {errors.length > 0 && <ul role="alert" className="mt-6 max-w-3xl border-l-4 border-bad pl-4 text-xl font-semibold text-bad">{errors.slice(0, 5).map(e => <li key={e}>{e}</li>)}{errors.length > 5 && <li>And {errors.length - 5} more.</li>}</ul>}

      <div className={`mt-8 flex flex-wrap items-center gap-x-5 gap-y-4 rounded-md ${over ? 'outline-4 outline-offset-8 outline-act' : ''}`}>
        {ready ? <><button ref={next} className="btn big" onClick={onNext}>Next: see the food to move</button>{choose}</> : <>{choose}{!some && <button className="btn2 big" onClick={onSample}>Try it with sample lists</button>}</>}
      </div>

      <ul className="mt-8 border-t-2 border-ink">{LISTS.map(l => row(l, false))}{EXTRAS.map(l => row(l, true))}</ul>
      <p className="mt-3 text-soft">The lists stay on this computer. Nothing changes in your warehouse system.</p>
      {problems.length > 0 && <details className="mt-4"><summary className="link inline-flex items-center text-bad">{problems.length} {problems.length === 1 ? 'row needs' : 'rows need'} a look</summary><ul>{problems.map(p => <li key={p}>{p}</li>)}</ul></details>}

      <section className="mt-10"><h2 className="text-2xl">Help</h2>
        <details className="border-b border-line py-2"><summary className="link flex items-center text-xl">My list is an Excel file, or will not open</summary><p className="pb-3">The lists must be saved as "CSV" files. Open yours in Excel. Click File, then Save As. Under the file name, pick "CSV (Comma delimited)", and save. Then choose the new file here.</p></details>
        {files.pallets && <details className="border-b border-line py-2"><summary className="link flex items-center text-xl">The date is wrong</summary><label className="flex flex-wrap items-center gap-3 pb-3">Show the food for <input className="field" type="date" value={today} onChange={e => onDay(e.target.value)} /></label></details>}
        <details className="border-b border-line py-2"><summary className="link flex items-center text-xl">How does it choose partners?</summary>
          <p>These are our rules. Food bank staff have not confirmed them yet.</p>
          <ul className="mt-1 max-w-3xl list-disc pb-3 pl-5">
            <li>It lists food with {RULES.urgentDays} days or less left that is not promised to an order.</li>
            <li>Food past its date is never offered. Staff throw it away after checking the label.</li>
            <li>A partner must hand out food before the last day and be able to store it. Mobile markets need no storage.</li>
            <li>For today, doors must open at 10:00 AM or later.</li>
            <li>How much: the amount on your extra-food list, or {RULES.lbPerHousehold} lb for each expected household, {RULES.minCases} cases or more, and at most {RULES.maxPartnersPerPallet} partners for each pallet.</li>
            <li>Best first: on your extra-food list, takes same-day offers, has a truck coming or collects from the dock, hands out food today, then most households. Partners who need a truck we do not have come last.</li>
          </ul></details>
        {children}
      </section>
    </div>
  )
}
