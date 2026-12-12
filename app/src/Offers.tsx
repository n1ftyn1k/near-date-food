import { useRef, useState } from 'react'
import { CLAUDE_STATE, claudeError, type Claude } from './claude'
import { DayLabel } from './DayLabel'
import { answerNote, casesWord, checkDraft, checkReply, draftPrompt, inSentence, offerText, partnerName, plainName, replyPrompt, useBy, type Offer, type Status } from './logic/offers'
import { addDays, type Line } from './logic/plan'

export type Actions = {
  onSend: (o: Offer, text: string) => void
  onAnswer: (partnerId: string, lines: Line[]) => void
  onUndo: (partnerId: string) => void
}

export function Card({ o, today, status, sentText, claude, actions, justCopied }: {
  justCopied?: boolean; o: Offer; today: string; status: Status; sentText?: string; claude: Claude; actions: Actions
}) {
  const [text, setText] = useState(() => sentText ?? offerText(o, today))
  const [some, setSome] = useState(false)
  const [byClaude, setByClaude] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notes, setNotes] = useState<string[]>([])
  const [reply, setReply] = useState('')
  const [cases, setCases] = useState<Record<string, number>>(() => Object.fromEntries(o.lines.map(l => [l.palletId, l.cases])))
  const [read, setRead] = useState<{ note: string; clear: boolean } | null>(null)
  const box = useRef<HTMLTextAreaElement>(null)
  const id = o.partnerId

  async function draft(language: string) {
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
      setCases(r.cases); setRead(r); setSome(true)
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
      {status === 'suggested' && <>
        <label className="block"><span className={byClaude ? 'text-xl font-semibold' : 'sr-only'}>{byClaude ? 'AI draft by Claude. Read it before you send it.' : `Message to ${partnerName(id)}`}</span>
          <textarea ref={box} className="field grow-to-fit mt-1 block w-full text-xl" rows={Math.min(20, text.split('\n').length + 3)} value={text} onChange={e => setText(e.target.value)} /></label>
        {notes.length > 0 && <ul role="alert" className="border-l-4 border-bad pl-4 font-semibold text-bad">{notes.map(x => <li key={x}>{x}</li>)}</ul>}
        <div><button className="btn big" onClick={send} disabled={busy}>Copy this message</button><p className="mt-1">Then paste it into your own email or text. This tool does not send it for you.</p></div>
        {claude.state !== 'outside' && <div className="border-t border-line pt-4">
          <p className="font-semibold">Want Claude, an AI helper, to change the wording?</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button className="btn2" onClick={() => draft('English')} disabled={busy || !claude.sample}>Make it friendlier</button>
            <button className="btn2" onClick={() => draft('Spanish')} disabled={busy || !claude.sample}>Write it in Spanish</button>
            {byClaude && <button className="link" onClick={() => { setText(offerText(o, today)); setByClaude(false); setNotes([]) }}>Go back to the standard message</button>}
          </div>
          <p role="status" className={`mt-1 ${claude.state === 'off' ? 'font-semibold text-bad' : 'text-soft'}`}>{busy ? 'Claude is writing…' : CLAUDE_STATE[claude.state]}</p>
        </div>}
      </>}

      {status === 'sent' && <>
        <p className="text-2xl font-semibold">{justCopied ? `When ${partnerName(id)} answers, record it here` : `What did ${partnerName(id)} say?`}</p>
        <div className="flex flex-wrap gap-3">
          <button className="btn2 big" onClick={() => actions.onAnswer(id, o.lines.map(({ palletId, partnerId, cases: c, lbs }) => ({ palletId, partnerId, cases: c, lbs })))}>Yes, all of it</button>
          <button className="btn2 big" aria-expanded={some} onClick={() => setSome(!some)}>Only some</button>
          <button className="btn2 big" onClick={() => actions.onAnswer(id, [])}>No</button>
        </div>
        {some && <fieldset className="border-l-4 border-act pl-4"><legend className="sr-only">Cases they will take</legend>
          {read && <p role="status" className="mb-2"><b className={read.clear ? '' : 'text-bad'}>{read.clear ? 'Claude filled this in. Check it before you save.' : 'Claude is not sure. Read the reply and fill this in yourself.'}</b>{read.note && <span className="block">{read.note}</span>}</p>}
          {o.lines.map(l => <label key={l.palletId} className="flex items-center gap-3 py-2">
            <input className="field w-24" type="number" min={0} max={l.cases} value={cases[l.palletId]} onChange={e => setCases({ ...cases, [l.palletId]: Math.max(0, Math.min(l.cases, Math.floor(Number(e.target.value) || 0))) })} />
            <span>of {casesWord(l.cases)}, {plainName(l.pallet.item)}</span></label>)}
          <button className="btn mt-2" onClick={answer}>{total ? `Save: they take ${casesWord(total)}` : 'Save: they take nothing'}</button></fieldset>}
        {notes.length > 0 && <p role="alert" className="font-semibold text-bad">{notes[0]}</p>}
        {claude.sample && <details><summary className="link flex items-center">Long reply? Paste it and Claude will read it</summary>
          <label className="block font-semibold">Their reply<textarea className="field mt-1 block w-full font-normal" rows={3} value={reply} onChange={e => setReply(e.target.value)} /></label>
          <button className="btn2 mt-2" onClick={readReply} disabled={busy || !reply.trim()}>{busy ? 'Claude is reading…' : 'Read it with Claude'}</button></details>}
        <details><summary className="link flex items-center">See the message again</summary><p className="whitespace-pre-wrap bg-panel p-4">{sentText}</p></details>
        <div><button className="link" onClick={() => actions.onUndo(id)}>I did not send this message</button></div>
      </>}

      {status === 'accepted' && <div><ul>{o.lines.map(l => <li key={l.palletId}><b>{casesWord(l.cases)}</b> of {inSentence(l.pallet.item)}, use by {useBy(l.pallet, today)}</li>)}</ul>
        <button className="link" onClick={() => actions.onUndo(id)}>Change this answer</button></div>}
    </div>
  )
}

const HEAD: [Status, string][] = [['sent', 'Waiting for an answer'], ['accepted', 'Said yes']]

/** Every partner we have written to, so answers can be filled in as they arrive. */
export function Replies({ offers, today, statusOf, sentText, claude, actions, onMove, onPrint, refused, onPutBack, toAsk }: {
  refused: string[]; onPutBack: (id: string) => void; toAsk: number
  onMove: () => void; onPrint: () => void
  offers: Offer[]; today: string; statusOf: (id: string) => Status; sentText: (id: string) => string | undefined; claude: Claude; actions: Actions
}) {
  const [open, setOpen] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const noted: Actions = { ...actions,
    onAnswer: (id, lines) => { setNote(answerNote(id, offers.find(o => o.partnerId === id)?.lines ?? [], lines)); actions.onAnswer(id, lines) },
    onUndo: id => { setNote(''); actions.onUndo(id) } }
  if (!refused.length && !offers.some(o => statusOf(o.partnerId) !== 'suggested')) return <div><h1 className="text-4xl sm:text-5xl">No messages yet</h1><p className="mb-6 mt-3 text-xl">First ask a partner to take some food. Their answers are recorded here.</p><button className="btn big" onClick={onMove}>Go to Move food</button></div>
  return (
    <div className="grid gap-10">
      <h1 className="text-4xl sm:text-5xl">{offers.some(o => statusOf(o.partnerId) === 'sent') ? 'Who has answered?' : 'Everyone you asked has answered'}</h1>
      {note && <p role="status" className="-mt-5 text-xl font-semibold text-[#2e7d32]">✓ {note}</p>}
      {HEAD.map(([s, title]) => {
        const group = offers.filter(o => statusOf(o.partnerId) === s)
        if (!group.length) return null
        return (
          <section key={s}><h2 className="text-3xl">{title} <span className="text-soft">({group.length})</span></h2>
            <ul className="mt-4 border-t-2 border-ink">
              {group.map(o => {
                const isOpen = s === 'sent' || open === o.partnerId
                return (
                  <li key={o.partnerId} className={`border-b border-line ${isOpen ? 'bg-panel/50' : ''}`}>
                    <button className="flex w-full cursor-pointer items-center gap-4 px-2 py-4 text-left sm:px-4" aria-expanded={isOpen} disabled={s === 'sent'} onClick={() => setOpen(isOpen ? null : o.partnerId)}>
                      <DayLabel small date={addDays(today, o.firstDay)} />
                      <span className="grow"><b className="font-label text-xl">{partnerName(o.partnerId)}</b>, {o.match.partner.type.toLowerCase()} in {o.match.partner.town}
                        <span className="block text-soft">{o.lines.map(l => `${casesWord(l.cases)} of ${inSentence(l.pallet.item)}`).join(', ')}</span></span>
                      <span className="shrink-0 font-semibold text-act underline underline-offset-4">{s === 'sent' ? '' : isOpen ? 'Close' : 'Open'}</span>
                    </button>
                    {isOpen && <Card key={o.partnerId + s + o.lines.map(l => l.palletId + l.cases).join()} o={o} today={today} status={s} sentText={sentText(o.partnerId)} claude={claude} actions={noted} />}
                  </li>
                )
              })}
            </ul></section>
        )
      })}
      {refused.length > 0 && <section><h2 className="text-3xl">Said no <span className="text-soft">({refused.length})</span></h2>
        <ul className="mt-4 border-t-2 border-ink">{refused.map(id => <li key={id} className="flex items-center justify-between gap-4 border-b border-line px-2 py-4 sm:px-4">
          <b className="font-label text-xl">{partnerName(id)}</b><button className="link" onClick={() => { setNote(''); onPutBack(id) }}>Put back on the list</button></li>)}</ul></section>}
      <div><p className="mb-3 text-xl">{toAsk > 0 ? `${toAsk} ${toAsk === 1 ? 'pallet still has' : 'pallets still have'} partners to ask.` : 'The dock sheet lists the food partners said yes to.'}</p>
        <div className="flex flex-wrap gap-4">{toAsk > 0 && <button className="btn big" onClick={onMove}>Next: ask more partners</button>}
          <button className={`${toAsk > 0 ? 'btn2' : 'btn'} big`} onClick={onPrint}>{toAsk > 0 ? 'Print the dock sheet' : 'Next: print the dock sheet'}</button></div></div>
    </div>
  )
}
