import { dayName } from './logic/plan'

// The colours kitchens use on day-of-the-week food labels. The day is always written out too.
export const COLOURS: Record<string, string> = {
  Monday: 'bg-[#1d5fa8] text-white', Tuesday: 'bg-[#f5d000] text-ink', Wednesday: 'bg-[#c62828] text-white', Thursday: 'bg-[#6b4226] text-white',
  Friday: 'bg-[#2e7d32] text-white', Saturday: 'bg-[#f08a00] text-ink', Sunday: 'bg-[#1a1a1a] text-white',
}

export function DayLabel({ date, small }: { date: string; small?: boolean }) {
  const day = dayName(date)
  return (
    <span className={`${COLOURS[day]} inline-flex shrink-0 flex-col justify-between rounded-sm font-label font-bold ${small ? 'w-12 items-center px-1 py-0.5 text-base' : 'h-28 w-28 p-3 sm:h-36 sm:w-36'}`}>
      {small ? day.slice(0, 3) : <><span className="text-base leading-none">Last day</span><span className="text-4xl leading-none sm:text-5xl">{day.slice(0, 3)}</span><span className="text-lg leading-none">{new Date(date + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}</span></>}
    </span>
  )
}
