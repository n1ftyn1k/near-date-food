import { useRef, useState } from 'react'
import { insideClaude, saveFile } from './claude'
import { casesWord, longDate, partnerName, planCsv, shortDate, type Offer, type Status } from './logic/offers'
import { addDays, clock, waste, wholeLbs, type Pallet, type Plan } from './logic/plan'

const PAPER = 'body{font:12pt/1.4 Arial,sans-serif;margin:12mm}table{border-collapse:collapse;width:100%}th,td{text-align:left;vertical-align:top;padding:5px 10px 5px 0;border-bottom:1px solid #999}tr{break-inside:avoid}.tick{display:inline-block;width:16px;height:16px;border:2px solid #000}.go{font:bold 14pt Arial,sans-serif;padding:10px 20px;margin-bottom:8mm;background:#17406d;color:#fff;border:0;border-radius:6px}@media print{.go{display:none}}@media screen{th:first-child,td:first-child{display:none}}'

export function Sheet({ plan, offers, today, statusOf, sample, onMove }: { onMove: () => void; plan: Plan; offers: Offer[]; today: string; statusOf: (id: string) => Status; sample: boolean }) {
  const paper = useRef<HTMLDivElement>(null)
  const [note, setNote] = useState('')
  const yes = offers.filter(o => statusOf(o.partnerId) === 'accepted')
  const waiting = offers.filter(o => statusOf(o.partnerId) === 'sent').length
  const w = waste(plan)
  const late = (title: string, date: string, list: Pallet[]) => list.length > 0 && <>
    <h3 className="mt-8 text-2xl">{title}</h3>
    <div className="overflow-x-auto"><table className="sheet"><thead><tr><th>Done</th><th>Location</th><th>Pallet and item</th><th>Weight</th><th>{date}</th></tr></thead>
      <tbody>{list.map(p => <tr key={p.id}><td><span className="tick" /></td><td><b>{p.location}</b></td><td><b>{p.item}</b><br />{p.id}{p.promised > 0 && <><br /><b>{casesWord(p.promised)} promised to an order</b></>}</td><td>{Math.round(wholeLbs(p)).toLocaleString('en-US')} lb</td><td>{shortDate(addDays(today, p.daysLeft!))}</td></tr>)}</tbody></table></div></>
  async function print() {
    if (!insideClaude()) return window.print()
    setNote(await saveFile(`dock-sheet-${sample ? 'sample-' : ''}${today}.html`, `<!DOCTYPE html><meta charset="utf-8"><title>Dock sheet</title><style>${PAPER}</style><button class="go" onclick="print()">Print this sheet</button>${paper.current!.innerHTML}`, 'text/html') || 'Saved in your Downloads folder. Open the file and click Print this sheet.')
  }
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3 print:hidden">
        <button className="btn big" onClick={print}>{insideClaude() ? 'Download the sheet to print' : 'Print the dock sheet'}</button>
        <button className="link text-xl" onClick={async () => setNote(await saveFile(`near-date-plan-${sample ? 'sample-' : ''}${today}.csv`, '﻿' + planCsv(plan, today, statusOf), 'text/csv') || 'Saved. Look in your Downloads folder.')}>Download the full list as a spreadsheet</button>
      </div>
      {note && <p role="status" className="mt-2 font-semibold print:hidden">{note}</p>}
      <p className="mt-4 text-xl print:hidden">This is what the dock will see. The paper copy also has a box to tick by pen for each pallet. <button className="link" onClick={onMove}>Go back and move more food</button></p>
      <div ref={paper} className="mt-8 print:mt-0">
        <h2 className="text-3xl">Dock sheet, {longDate(today)}</h2>
        {sample && <p><b>Sample data, not real pallets.</b></p>}
        <h3 className="mt-6 text-2xl">Pull this food</h3>
        {yes.length === 0 ? <p>No partner has said yes yet.{waiting > 0 && ` ${waiting} ${waiting === 1 ? 'partner has' : 'partners have'} not answered yet.`}</p> : (
          <div className="overflow-x-auto"><table className="sheet"><thead><tr><th>Done</th><th>Location</th><th>Pallet and item</th><th>Cases</th><th>For</th></tr></thead>
            <tbody>{yes.flatMap(o => o.lines.map(l => (
              <tr key={o.partnerId + l.palletId}><td><span className="tick" /></td><td><b>{l.pallet.location}</b></td><td><b>{l.pallet.item}</b><br />{l.palletId}, use by {shortDate(addDays(today, l.pallet.daysLeft!))}</td><td><b>{l.cases}</b></td>
                <td><b>{partnerName(o.partnerId)}</b><br />{o.match.needsTruck ? 'Needs a truck, not arranged yet' : o.match.reasons[2]}<br />Hands out food {shortDate(o.match.dist.date)}, {clock(o.match.dist.doors)}</td></tr>)))}</tbody></table></div>)}
        {late('Throw out: past the date on the label', 'Label date', w.takeOut)}
        {late('Look first: no label date, past the estimated date', 'Estimated date', w.lookFirst)}
      </div>
    </div>
  )
}
