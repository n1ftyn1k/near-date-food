import { useRef, useState } from 'react'
import { CLAUDE_STATE, claudeError, useClaude, type Claude } from './claude'
import { DayLabel } from './DayLabel'
import { casesWord, checkDraft, checkReply, draftPrompt, offerText, partnerName, replyPrompt, useBy, type Offer, type Status } from './logic/offers'
import { addDays, type Line } from './logic/plan'

type Actions = {
  onSend: (o: Offer, text: string) => void
  onAnswer: (partnerId: string, lines: Line[]) => void
  onUndo: (partnerId: string) => void
}

function Card({ o, today, status, sentText, claude, actions }: {
  o: Offer; today: string; status: Status; sentText?: string; claude: Claude; actions: Actions
}) {
  const [text, setText] = useState(() => sentText ?? offerText(o, today))
  const [language, setLanguage] = useState('English')
  const [byClaude, setByClaude] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notes, setNotes] = useState<string[]>([])
  const [reply, setReply] = useState('')
  const [cases, setCases] = useState<Record<string, number>>(() => Object.fromEntries(o.lines.map(l => [l.palletId, l.cases])))
  const [read, setRead] = useState<{ note: string; clear: boolean } | null>(null)
  const box = useRef<HTMLTextAreaElement>(null)
  const id = o.partnerId

  async function draft() {
    if (!claude.sample) return
    setBusy(true); setNotes([])
    try {
      const r = await claude.sample(draftPrompt(o, today, language), { modelTier: 'quick', cache: false })
      const problems = r.truncated ? ['The draft was cut short.'] : checkDraft(r.text, o, today)
      setText(r.text.trim()); setByClaude(true); setNotes(problems)
    } catch (e) { setNotes([claudeError(e)]) }
    setBusy(false)
  }
  async function readReply() {
    if (!claude.sample) return
    setBusy(true); setNotes([]); setRead(null)
    try {
      const r = checkReply(await claude.sample.json(replyPrompt(o.lines, reply), { modelTier: 'quick', cache: false }), o.lines)
      setCases(r.cases); setRead(r)
    } catch (e) { setNotes([claudeError(e)]) }
    setBusy(false)
  }
  async function send() {
    try { await navigator.clipboard.writeText(text) } catch { box.current?.select(); document.execCommand('copy') }
    actions.onSend(o, text)
  }
  const answer = () => actions.onAnswer(id, o.lines.filter(l => cases[l.palletId] > 0).map(l => ({ palletId: l.palletId, partnerId: id, cases: cases[l.palletId], lbs: (l.lbs / l.cases) * cases[l.palletId] })))
  const total = o.lines.reduce((s, l) => s + (cases[l.palletId] || 0), 0)

  return (
    <div className="grid gap-5 px-4 pb-6 pt-2 sm:px-6">
      <div><p className="font-semibold">Why this partner</p><p>{o.match.reasons.join('. ')}.</p></div>
      {status === 'suggested' && <>
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <button className="btn2" onClick={draft} disabled={busy || !claude.sample}>{busy ? 'Claude is writing…' : 'Rewrite with Claude'}</button>
            <label className="flex items-center gap-2">in
              <select className="field" value={language} disabled={!claude.sample} onChange={e => setLanguage(e.target.value)}><option>English</option><option>Spanish</option></select></label>
          </div>
          <p role="status" className={`mt-1 ${claude.state === 'off' ? 'font-semibold text-bad' : 'text-soft'}`}>{CLAUDE_STATE[claude.state]}</p>
        </div>
        <label className="block"><span className="font-semibold">{byClaude ? 'AI draft by Claude. Read it before you send it.' : 'Message'}</span>
          <textarea ref={box} className="field mt-1 block w-full" rows={Math.min(20, text.split('\n').length + 3)} value={text} onChange={e => setText(e.target.value)} /></label>
        {notes.length > 0 && <ul role="alert" className="border-l-4 border-bad pl-4 font-semibold text-bad">{notes.map(x => <li key={x}>{x}</li>)}</ul>}
        {byClaude && <button className="link justify-self-start" onClick={() => { setText(offerText(o, today)); setByClaude(false); setNotes([]) }}>Go back to the standard message</button>}
        <div><button className="btn" onClick={send}>Approve and copy message</button><p className="mt-1 text-soft">You paste it into your own text or email. This page sends nothing.</p></div>
      </>}

      {status === 'sent' && <>
        <details><summary className="link inline-flex items-center">See the message you approved</summary><p className="whitespace-pre-wrap bg-panel p-4">{sentText}</p></details>
        {claude.sample && <div><label className="block font-semibold">Paste the partner's reply
          <textarea className="field mt-1 block w-full font-normal" rows={3} value={reply} onChange={e => setReply(e.target.value)} /></label>
          <button className="btn2 mt-2" onClick={readReply} disabled={busy || !reply.trim()}>{busy ? 'Claude is reading…' : 'Read it with Claude'}</button></div>}
        {notes.length > 0 && <p role="alert" className="font-semibold text-bad">{notes[0]}</p>}
        {read && <p role="status" className={`border-l-4 pl-4 ${read.clear ? 'border-act' : 'border-bad'}`}><b>{read.clear ? 'Claude filled in the cases below. Check them before you save.' : 'Claude is not sure. Read the reply and fill in the cases yourself.'}</b>{read.note && <span className="block">Note: {read.note}</span>}</p>}
        <fieldset><legend className="font-semibold">Cases they will take</legend>
          {o.lines.map(l => <label key={l.palletId} className="flex items-center gap-3 border-b border-line py-2">
            <input className="field w-24" type="number" min={0} max={l.cases} value={cases[l.palletId]} onChange={e => setCases({ ...cases, [l.palletId]: Math.max(0, Math.min(l.cases, Math.floor(Number(e.target.value) || 0))) })} />
            <span>of {l.cases}, {l.pallet.item}</span></label>)}</fieldset>
        <div className="flex flex-wrap gap-3">
          <button className="btn" onClick={answer}>{total ? `Save: they take ${casesWord(total)}` : 'Save: they take nothing'}</button>
          <button className="btn2" onClick={() => actions.onAnswer(id, [])}>They said no</button>
          <button className="link" onClick={() => actions.onUndo(id)}>Undo, not sent</button>
        </div>
      </>}

      {status === 'accepted' && <div><ul>{o.lines.map(l => <li key={l.palletId}><b>{casesWord(l.cases)}</b> of {l.pallet.item}, use by {useBy(l.pallet, today)}</li>)}</ul>
        <button className="link" onClick={() => actions.onUndo(id)}>Undo this answer</button></div>}
    </div>
  )
}

const HEAD: [Status, string][] = [['sent', 'Waiting for a reply'], ['suggested', 'To approve, soonest food first'], ['accepted', 'Said yes']]

export function Offers({ offers, today, statusOf, sentText, actions }: {
  offers: Offer[]; today: string; statusOf: (id: string) => Status; sentText: (id: string) => string | undefined; actions: Actions
}) {
  const claude = useClaude()
  const [open, setOpen] = useState<string | null>(offers.find(o => statusOf(o.partnerId) === 'suggested')?.partnerId ?? null)
  if (!offers.length) return <p className="text-xl">No offers to make. Nothing urgent matches a partner.</p>
  return (
    <div className="grid gap-10">
      {HEAD.map(([s, title]) => {
        const group = offers.filter(o => statusOf(o.partnerId) === s)
        if (!group.length) return null
        return (
          <section key={s}><h2 className="text-3xl">{title} <span className="text-soft">({group.length})</span></h2>
            <ul className="mt-4 border-t-2 border-ink">
              {group.map(o => {
                const isOpen = open === o.partnerId
                return (
                  <li key={o.partnerId} className={`border-b border-line ${isOpen ? 'bg-panel/50' : ''}`}>
                    <button className="flex w-full cursor-pointer items-center gap-4 px-2 py-4 text-left sm:px-4" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : o.partnerId)}>
                      <DayLabel small date={addDays(today, o.firstDay)} />
                      <span className="grow"><b className="font-label text-xl">{partnerName(o.partnerId)}</b>, {o.match.partner.type.toLowerCase()} in {o.match.partner.town}
                        <span className="block text-soft">{o.lines.map(l => `${casesWord(l.cases)} ${l.pallet.item}`).join(', ')}</span></span>
                      <span className="shrink-0 font-semibold text-act underline underline-offset-4">{isOpen ? 'Close' : 'Open'}</span>
                    </button>
                    {isOpen && <Card key={o.partnerId + s + o.lines.map(l => l.palletId + l.cases).join()} o={o} today={today} status={s} sentText={sentText(o.partnerId)} claude={claude} actions={actions} />}
                  </li>
                )
              })}
            </ul></section>
        )
      })}
    </div>
  )
}
