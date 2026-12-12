import { useEffect, useState } from 'react'

type Sample = {
  (input: string, opts?: object): Promise<{ text: string; truncated: boolean }>
  json(input: string, opts?: object): Promise<unknown>
}
type Downloads = { save(f: { filename: string; data: string }): Promise<unknown> }
type Host = { use(name: string): Promise<unknown> }
const host = () => (window as unknown as { claude?: Host }).claude

export type Claude = { state: 'connecting' | 'ready' | 'off' | 'outside'; sample: Sample | null }
export const CLAUDE_STATE: Record<Claude['state'], string> = {
  connecting: 'Connecting to Claude…',
  ready: 'Claude writes a draft. The first time, it asks for your permission.',
  off: 'Claude did not connect in this window. Open the page in a web browser at claude.ai while signed in, then reload. The standard message below is ready to use.',
  outside: 'This copy is open outside Claude, so it uses the standard message. Open the Claude link to have Claude rewrite or translate it.',
}

/** Claude answers on the viewer's own account, and only when the page is opened from its Claude link. */
export function useClaude(): Claude {
  const [claude, setClaude] = useState<Claude>(() => ({ state: host() ? 'connecting' : 'outside', sample: null }))
  useEffect(() => {
    host()?.use('sample').then(
      s => setClaude(s ? { state: 'ready', sample: s as Sample } : { state: 'off', sample: null }),
      () => setClaude({ state: 'off', sample: null }),
    )
  }, [])
  return claude
}

export const insideClaude = () => !!host()

export function claudeError(e: unknown): string {
  const code = (e as { code?: string })?.code
  if (code === 'not_granted' || code === 'sampling_disabled') return 'Claude is not allowed for this page. The standard message is ready to use.'
  if (code === 'rate_limited') return 'Claude is busy or your limit is reached. Try again later, or use the standard message.'
  return 'Claude could not answer. Try again, or carry on without it.'
}

export async function saveFile(filename: string, data: string, type: string): Promise<string> {
  if (insideClaude()) {
    const downloads = (await host()!.use('downloads')) as Downloads | null
    if (!downloads) return 'Downloads are not available here. Open the saved HTML file instead.'
    try { await downloads.save({ filename, data }); return '' } catch { return 'The file was not saved.' }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type }))
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  return ''
}
