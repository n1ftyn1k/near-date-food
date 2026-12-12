import { useEffect, useRef, useState } from 'react'
import type { Claude } from './claude'
import { COLOURS, DayLabel } from './DayLabel'
import { answerNote, casesWord, inSentence, longDate, partnerName, place, plainName, shortDate, type Offer, type Status } from './logic/offers'
import { addDays, dayName, olderButFresher, palletLbs, RULES, waste, wholeLbs, type Data, type Line, type Match, type Pallet, type Placement, type Plan } from './logic/plan'
import { Card, type Actions } from './Offers'

const n = (x: number) => Math.round(x).toLocaleString('en-US')
type StatusOf = (id: string) => Status

/** Where one pallet stands, in a few words. */
export function progress(u: Placement, statusOf: StatusOf): { text: string; done: boolean; yes: number; asked: number } {
  const count = (s: Status) => u.lines.filter(l => statusOf(l.partnerId) === s)
  const yes = count('accepted').reduce((s, l) => s + l.cases, 0)
  const asked = count('sent').reduce((s, l) => s + l.cases, 0)
  const say = (text: string, done = false) => ({ text, done, yes, asked })
  if (yes >= u.pallet.freeCases) return say('All placed', true)
  const left = casesWord(u.pallet.freeCases - yes)
  if (count('suggested').length) return say('See partners')
  if (count('sent').length) return say('Waiting for an answer')
  if (!u.lines.length) return say(u.matches.length ? 'Call a partner' : 'No partner found')
  return say(yes ? `${left} left to place` : 'See partners')
}
const others = (u: Placement) => u.matches.filter(m => !u.lines.some(l => l.partnerId === m.partner.id))
const pallets = (x: number) => `${x} ${x === 1 ? 'pallet' : 'pallets'}`

export type DayPick = number | 'late'

export function Home({ sample, plan, data, statusOf, pick, onPick, onOpen, onPrint }: { onPrint: () => void; sample: boolean; plan: Plan; data: Data; statusOf: StatusOf; pick: DayPick | null; onPick: (d: DayPick) => void; onOpen: (palletId: string) => void }) {
  const days = [...new Set(plan.urgent.map(u => u.pallet.daysLeft!))]
  const on = (d: number) => plan.urgent.filter(u => u.pallet.daysLeft === d)
  const todo = (d: number) => on(d).filter(u => !progress(u, statusOf).done).length
  const firstOpen = days.find(d => todo(d) > 0)
  const chosen = pick ?? firstOpen ?? days[0] ?? 'late'
  const by = (d: number) => (d === 0 ? 'today' : `by ${dayName(addDays(data.today, d))}`)
  const date = chosen === 'late' ? '' : addDays(data.today, chosen)
  const lastOpen = data.distributions.filter(x => x.date >= data.today && x.date <= date).map(x => x.date).sort().at(-1)
  const tile = (d: DayPick, look: string, top: string, middle: string, bottom: string) => (
    <button key={d} aria-pressed={chosen === d} onClick={() => onPick(d)}
      className={`${look} flex min-h-36 cursor-pointer flex-col justify-between rounded-md p-4 text-left font-label font-bold sm:min-h-44 ${chosen === d ? 'outline-4 outline-offset-4 outline-ink' : ''} ${d === 'late' ? 'col-span-2 min-h-0! gap-2 sm:col-span-1 sm:min-h-44!' : ''}`}>
      <span className="text-4xl leading-none sm:text-5xl">{top}</span>
      <span><span className="block text-2xl leading-tight">{middle}</span><span className="block text-lg leading-tight">{bottom}</span></span>
    </button>)
  return (
    <div>
      <h1 className="text-4xl sm:text-5xl">{firstOpen === undefined ? (plan.urgent.length ? 'Every pallet has a home' : `No pallet has ${RULES.urgentDays} days or less left`) : `${pallets(todo(firstOpen))} must go out ${by(firstOpen)}`}</h1>
      <p className="mt-3 text-xl">{sample && <>In this sample, today is <b>{longDate(data.today)}</b>. </>}{firstOpen === undefined ? 'Print the dock sheet, and check again tomorrow morning.' : 'Pick a day, then pick a pallet. We show you who can take it.'}</p>
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-5">
        {days.map(d => tile(d, COLOURS[dayName(addDays(data.today, d))], d === 0 ? 'Today' : dayName(addDays(data.today, d)).slice(0, 3), pallets(on(d).length), todo(d) === 0 ? '✓ All done' : on(d).length > todo(d) ? `${on(d).length - todo(d)} done` : ''))}
        {plan.checkFirst.length > 0 && tile('late', 'border-4 border-bad bg-white text-bad', 'Too late', pallets(plan.checkFirst.length), 'Check, then throw out')}
      </div>
      {plan.urgent.some(u => progress(u, statusOf).yes > 0) && <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><button className={firstOpen === undefined ? 'btn big' : 'btn2 big'} onClick={onPrint}>Go to the print sheet</button>{firstOpen !== undefined && <span className="text-xl">You can print at any time. Only food with a yes is on the sheet.</span>}</div>}
      {chosen === 'late' ? <Waste plan={plan} data={data} /> : on(chosen).length > 0 && (
        <section className="mt-12" aria-live="polite">
          <h2 className="text-3xl">Must go out {by(chosen)}</h2>
          {lastOpen && lastOpen < date && <p className="mt-1 text-xl">No partner hands out food on {dayName(date)}, so move these {lastOpen === data.today ? 'today' : `by ${dayName(lastOpen)}`}.</p>}
          <ul className="mt-4 border-t-2 border-ink">
            {on(chosen).map(u => {
              const p = progress(u, statusOf)
              return (
                <li key={u.pallet.id} className="border-b border-line">
                  <button className="group flex w-full cursor-pointer flex-wrap items-center gap-x-6 gap-y-3 px-2 py-5 text-left hover:bg-panel sm:flex-nowrap sm:px-4" onClick={() => onOpen(u.pallet.id)}>
                    <span className="grow basis-60"><b className="font-label text-2xl leading-tight sm:text-3xl">{plainName(u.pallet.item)}</b><span className="block text-xl">{casesWord(u.pallet.freeCases)}, {n(palletLbs(u.pallet))} lb. Where: <span className="whitespace-nowrap">{place(u.pallet.location)}</span></span>
                      {!p.done && p.yes + p.asked > 0 && <span className="block text-xl font-semibold">{p.yes > 0 && <span className="mr-4 text-[#2e7d32]">✓ {p.yes} of {casesWord(u.pallet.freeCases)} placed</span>}{p.asked > 0 && <span>{casesWord(p.asked)} waiting for an answer</span>}</span>}</span>
                    {p.text === 'See partners' ? <span className="btn2 grid place-items-center group-hover:bg-act group-hover:text-white">{p.yes + p.asked > 0 ? 'Ask next partner' : 'See who can take it'}</span>
                      : <span className={`text-xl font-semibold ${p.done ? 'text-[#2e7d32]' : u.lines.length ? '' : 'text-bad'}`}>{p.done && '✓ '}{p.text}<span className="ml-4 font-normal text-act underline underline-offset-4">Open</span></span>}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}

type Part = { key: string; cases: number; fill: string; who: string; state: string }
const NEXT = ['#a9c0d8', '#dbe6f0']
/** Who gets which cases of this pallet, by name. Partners who said yes come first, so the pallet turns green from the bottom. */
function split(u: Placement, statusOf: StatusOf, focus?: string): Part[] {
  let next = 0
  const look = (l: Line): [order: number, fill: string, state: string] => {
    const s = statusOf(l.partnerId)
    return s === 'accepted' ? [0, '#2e7d32', 'said yes'] : s === 'sent' ? [1, '#f5d000', 'asked, no answer yet']
      : l.partnerId === focus ? [2, '#17406d', 'ask now'] : [3, NEXT[next++ % NEXT.length], 'not asked yet']
  }
  const parts = u.lines.map(l => ({ l, look: look(l) })).sort((a, b) => a.look[0] - b.look[0])
    .map(({ l, look: [, fill, state] }) => ({ key: l.partnerId, cases: l.cases, fill, who: partnerName(l.partnerId), state }))
  return u.unplacedCases ? [...parts, { key: 'none', cases: u.unplacedCases, fill: '#ffffff', who: 'No partner yet', state: '' }] : parts
}

/** The pallet itself, one box for each case. */
function PalletArt({ u, statusOf, focus }: { u: Placement; statusOf: StatusOf; focus?: string }) {
  const parts = split(u, statusOf, focus)
  const boxes = parts.flatMap(p => Array<Part>(p.cases).fill(p))
  const cols = Math.max(6, Math.ceil(Math.sqrt(boxes.length * 2.2))), rows = Math.ceil(boxes.length / cols)
  const w = cols * 30, h = rows * 24
  return (
    <div className="flex items-center gap-5">
      <svg viewBox={`-2 -2 ${w + 4} ${h + 24}`} className="block w-28 shrink-0 sm:w-44" aria-hidden="true">
        {boxes.map((b, i) => { const x = (i % cols) * 30, y = h - 24 * (Math.floor(i / cols) + 1); return <g key={i}><rect className="case" x={x + 1} y={y + 1} width="28" height="22" rx="1.5" fill={b.fill} stroke="#1b2430" strokeWidth="1.5" strokeDasharray={b.key === 'none' ? '3 2' : undefined} /><path d={`M${x + 15} ${y + 2}v6`} stroke="#1b2430" strokeOpacity=".45" strokeWidth="4" /></g> })}
        <path d={`M0 ${h + 1}h${w}v5H0zM0 ${h + 15}h${w}v4H0zM0 ${h + 6}h22v9H0zM${w / 2 - 11} ${h + 6}h22v9h-22zM${w - 22} ${h + 6}h22v9h-22z`} fill="#b07d48" />
      </svg>
      <ul className="grid gap-2 leading-tight">{parts.map(p => <li key={p.key} className="flex gap-2"><span aria-hidden="true" className="mt-0.5 h-4 w-5 shrink-0 border-2 border-ink" style={{ background: p.fill }} /><span><b>{p.who}: {casesWord(p.cases)}</b>{p.state && <span className="block">{p.state}</span>}</span></li>)}</ul>
    </div>
  )
}

const STEPS = ['Check the partner', 'Copy the message', 'Record the answer']
/** Where we are with this partner. No numbers, because the numbers at the top are the steps of the morning. */
function Steps({ at }: { at: number }) {
  return <ol className="grid grid-cols-3 gap-1.5 px-4 pt-5 sm:gap-3 sm:px-8">{STEPS.map((s, i) => (
    <li key={s} aria-current={i === at ? 'step' : undefined} className={`border-t-8 pt-1 font-label leading-tight sm:text-lg ${i < at ? 'border-[#2e7d32] text-soft' : i === at ? 'border-act font-bold' : 'border-line text-soft'}`}>{i < at && '✓ '}{s}</li>))}</ol>
}

function Why({ m, today }: { m: Match; today: string }) {
  const [, store, travel, sameDay] = m.reasons
  const ok = (good: boolean, text: string) => <li key={text} className="flex gap-2"><span aria-hidden="true" className={`font-bold ${good ? 'text-[#2e7d32]' : 'text-bad'}`}>{good ? '✓' : '!'}</span>{text}</li>
  return <ul className="mt-2 grid gap-x-8 gap-y-1 text-xl sm:grid-cols-2">
    {ok(true, `Hands out food to families ${m.dist.date === today ? 'today' : dayName(m.dist.date)}, about ${m.dist.households} households`)}
    {ok(true, store)}{ok(!m.needsTruck, travel)}{m.partner.extra ? ok(true, 'On your extra-food list') : ok(m.partner.sameDay === 'yes', sameDay)}
  </ul>
}

export function Food({ u, plan, data, offers, statusOf, sentText, claude, actions, refused, onPutBack, onSkip, onOpen, onBack, onPrint }: {
  onPrint: () => void
  refused: string[]; onPutBack: (id: string) => void
  u: Placement; plan: Plan; data: Data; offers: Offer[]; statusOf: StatusOf; sentText: (id: string) => string | undefined
  claude: Claude; actions: Actions; onSkip: (id: string) => void; onOpen: (palletId: string) => void; onBack: () => void
}) {
  const p = u.pallet
  const [picked, setPicked] = useState<string | null>(null)
  const [writing, setWriting] = useState(false)
  const [saved, setSaved] = useState('')
  const [copied, setCopied] = useState<string | null>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const card = useRef<HTMLHeadingElement>(null)
  useEffect(() => { window.scrollTo(0, 0); title.current?.focus({ preventScroll: true }) }, [])

  const line = u.lines.find(l => l.partnerId === picked) ?? u.lines.find(l => statusOf(l.partnerId) === 'suggested')
  const id = line?.partnerId
  const status = id ? statusOf(id) : undefined
  const match = u.matches.find(m => m.partner.id === id)
  const offer = offers.find(o => o.partnerId === id)
  const justCopied = status === 'sent' && copied === id
  const also = offer?.lines.filter(x => x.palletId !== p.id) ?? []
  const rest = u.lines.filter(l => l.partnerId !== id)
  const nextPartner = rest.find(l => statusOf(l.partnerId) === 'suggested')
  const at = plan.urgent.findIndex(x => x.pallet.id === p.id)
  const nextFood = [...plan.urgent.slice(at + 1), ...plan.urgent.slice(0, Math.max(at, 0))].find(x => x.lines.some(l => statusOf(l.partnerId) === 'suggested'))
  const spare = others(u)
  const older = olderButFresher(p, data.pallets).length

  const goTo = (partnerId: string | null, note = '') => { setPicked(partnerId); setWriting(false); setSaved(note); requestAnimationFrame(() => { card.current?.focus({ preventScroll: true }); card.current?.scrollIntoView({ block: 'center' }) }) }
  const wrapped: Actions = {
    onSend: (o, text) => { actions.onSend(o, text); setCopied(o.partnerId); goTo(o.partnerId) },
    onAnswer: (partnerId, lines) => { actions.onAnswer(partnerId, lines); goTo(null, answerNote(partnerId, offers.find(o => o.partnerId === partnerId)?.lines ?? [], lines)) },
    onUndo: partnerId => { actions.onUndo(partnerId); goTo(partnerId) },
  }
  const NextFood = () => <div className="flex flex-wrap gap-4">
    {nextFood && <button className="btn big" onClick={() => onOpen(nextFood.pallet.id)}>Next pallet: {plainName(nextFood.pallet.item)}</button>}
    <button className={`${nextFood ? 'btn2' : 'btn'} big`} onClick={onBack}>Pick another pallet</button>
    <button className="btn2 big" onClick={onPrint}>Go to the print sheet</button></div>

  return (
    <div>
      <button className="link text-xl" onClick={onBack}>Back to all pallets</button>
      <div className="mt-2 grid items-start gap-6 lg:grid-cols-[1fr_25rem]">
        <div className="flex items-start gap-5 sm:gap-8">
          <DayLabel date={addDays(data.today, p.daysLeft!)} />
          <div><h1 ref={title} tabIndex={-1} className="text-4xl outline-none sm:text-5xl">{plainName(p.item)}</h1>
            <p className="mt-2 text-xl">{casesWord(p.freeCases)}, {n(palletLbs(p))} lb. {p.storage === 'Dry' ? 'No cooler needed' : p.storage === 'Frozen' ? 'Needs a freezer' : 'Needs a cooler'}.<br />Where it is: <b><span className="whitespace-nowrap">{place(p.location)}</span></b></p>
            <p className="mt-1 text-soft">{p.item}, pallet {p.id}. {p.dateFrom === 'label' ? 'Date from the label.' : 'No date on the label, so this day is an estimate.'}</p></div>
        </div>
        <PalletArt u={u} statusOf={statusOf} focus={id} />
      </div>

      <p role="status" className={saved ? 'mt-4 text-xl font-semibold text-[#2e7d32]' : 'sr-only'}>{saved && `✓ ${saved}`}</p>

      {line && match && offer && status ? (
        <section key={line.partnerId} className="mt-4 overflow-hidden rounded-md border-4 border-act">
          <Steps at={status === 'suggested' ? (writing ? 1 : 0) : 2} />
          <div className="px-4 pt-4 sm:px-8">
            <h2 ref={card} tabIndex={-1} className="text-3xl outline-none sm:text-4xl">{status === 'accepted' ? `${partnerName(line.partnerId)} said yes` : status === 'sent' ? (justCopied ? `Copied. Paste it into your email to ${partnerName(line.partnerId)} and send it.` : `You asked ${partnerName(line.partnerId)} to take ${casesWord(line.cases)}`) : writing ? `Check the message for ${partnerName(line.partnerId)}` : `Ask ${partnerName(line.partnerId)} to take ${casesWord(line.cases)}`}</h2>
            {status === 'suggested' && !writing && <>
              <p className="mt-1 text-xl">{match.partner.type} in {match.partner.town}. Why them:</p>
              <Why m={match} today={data.today} />
              {also.length > 0 && <p className="mt-4 text-xl">The message also offers them food from other pallets: <b>{also.map(x => `${casesWord(x.cases)} of ${inSentence(x.pallet.item)}`).join(', ')}</b>.</p>}
              <div className="mb-6 mt-3 flex flex-wrap items-center gap-x-8 gap-y-3">
                <button className="btn big" onClick={() => { setWriting(true); setSaved(''); requestAnimationFrame(() => card.current?.focus()) }}>Show me the message</button>
                <button className="link text-xl" onClick={() => { onSkip(line.partnerId); goTo(null) }}>Skip this partner today</button></div></>}
          </div>
          {justCopied && <div className="mb-6 mt-5 border-b-2 border-line px-4 pb-8 sm:px-8">{nextPartner ? <button className="btn big" onClick={() => { setCopied(null); goTo(nextPartner.partnerId) }}>Next: ask {partnerName(nextPartner.partnerId)}</button> : <NextFood />}</div>}
          {(status !== 'suggested' || writing) && <div className="pt-2 sm:px-2"><Card key={line.partnerId + status} o={offer} today={data.today} status={status} sentText={sentText(line.partnerId)} claude={claude} actions={wrapped} justCopied={justCopied} /></div>}
        </section>
      ) : (
        <section className="mt-6 rounded-md border-4 border-ink px-4 py-6 sm:px-8">
          <h2 ref={card} tabIndex={-1} className="text-3xl outline-none sm:text-4xl">{u.lines.length ? (u.unplacedCases ? `${casesWord(u.unplacedCases)} still ${u.unplacedCases === 1 ? 'needs' : 'need'} a partner` : progress(u, statusOf).done ? 'This pallet has a home' : 'You have asked everyone for this pallet') : u.matches.length ? 'No partner is suggested for this pallet' : 'No partner can take it in time'}</h2>
          <p className="mb-5 mt-2 text-xl">{u.unplacedCases === 0 ? 'Go to the next pallet, pick another one, or print the sheet for the dock now.' : u.lines.length ? (spare.length ? 'You have asked the best partners. Call one from the list below about the rest.' : 'No other partner can take the rest in time. Staff need to decide where it goes.') : u.matches.length ? 'The partners who could take it are already offered other food. Call one from the list below and ask if they can take more.' : 'Staff need to decide where it goes.'}</p>
          <NextFood />
        </section>
      )}

      {rest.length > 0 && <section className="mt-10"><h2 className="text-2xl">{line ? 'Other partners for this pallet' : 'Partners you asked'}</h2>
        <ul className="mt-2 border-t-2 border-ink">{rest.map(l => {
          const s = statusOf(l.partnerId)
          return <li key={l.partnerId} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line py-3">
            <span className="text-xl"><b>{partnerName(l.partnerId)}</b>, {casesWord(l.cases)}<span className="block text-lg">{s === 'accepted' ? <b className="text-[#2e7d32]">✓ Said yes</b> : s === 'sent' ? 'Waiting for an answer' : u.matches.find(m => m.partner.id === l.partnerId)?.partner.town}</span></span>
            <button className="btn2" onClick={() => { setCopied(null); goTo(l.partnerId) }}>{s === 'suggested' ? `Ask ${partnerName(l.partnerId)}` : s === 'sent' ? 'Record answer' : 'Change answer'}</button></li> })}</ul></section>}

      {refused.length > 0 && <p className="mt-6 text-xl">Said no today: {refused.map(x => <button key={x} className="link mr-4" onClick={() => { onPutBack(x); goTo(null) }}>Put back {partnerName(x)}</button>)}</p>}
      {spare.length > 0 && !progress(u, statusOf).done && <details className="mt-6" open={!u.lines.length || (!line && u.unplacedCases > 0)}><summary className="link inline-flex items-center text-xl">{spare.length} {u.lines.length ? 'more ' : ''}{spare.length === 1 ? 'partner' : 'partners'} {u.unplacedCases ? 'to call' : 'if someone says no'}</summary>
        <ul className="mt-2 grid gap-2">{spare.map(m => <li key={m.partner.id}><b>{partnerName(m.partner.id)}</b>, {m.partner.town}. {m.reasons[0]}.</li>)}</ul></details>}
      {!p.posted && <p className="mt-6">This pallet is not on the ordering portal, so partners cannot see it there.</p>}
      {older > 0 && <p className="mt-2">{older === 1 ? 'An older pallet' : `${older} older pallets`} of the same food {older === 1 ? 'keeps' : 'keep'} longer. Send this one first.</p>}
    </div>
  )
}

const promised = (p: Pallet) => p.promised > 0 && <b className="block text-bad">{casesWord(p.promised)} promised to an order. Tell the partner who ordered it.</b>

export function Waste({ plan, data }: { plan: Plan; data: Data }) {
  const w = waste(plan)
  if (!plan.checkFirst.length) return null
  const part = (title: string, text: string, date: string, list: Pallet[]) => list.length > 0 && (
    <div className="px-5 py-4"><h3 className="text-2xl">{title}</h3><p>{text}</p>
      <ul className="mt-2">{list.map(p => <li key={p.id} className="flex flex-wrap justify-between gap-x-6 border-t border-line py-2">
        <span><b>{plainName(p.item)}</b>, {n(wholeLbs(p))} lb{promised(p)}</span><span>Where: <b><span className="whitespace-nowrap">{place(p.location)}</span></b>. {date}: <b>{shortDate(addDays(data.today, p.daysLeft!))}</b></span></li>)}</ul></div>)
  return (
    <section className="mt-12 border-4 border-bad">
      <div className="border-b-4 border-bad px-5 py-4"><h2 className="text-3xl">Too late: {n(plan.checkFirst.reduce((s, p) => s + wholeLbs(p), 0))} lb is past its date or estimated date</h2><p>This tool never offers this food to a partner.</p></div>
      {part(`Throw out ${pallets(w.takeOut.length)}`, 'The date on the label has passed. Check the label before you throw anything out.', 'Label date', w.takeOut)}
      {part(`Look at ${pallets(w.lookFirst.length)} and decide`, 'There is no date on the label, and the estimated date has passed. A person must look at the food and decide.', 'Estimated date', w.lookFirst)}
    </section>
  )
}
