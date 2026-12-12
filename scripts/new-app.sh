#!/usr/bin/env bash
# Creates app/: React + TypeScript + Tailwind + CSV reading + tests. Builds to one HTML file.
set -euo pipefail
cd "$(dirname "$0")/.."
name="${1:-app}"
if [ -e "$name" ]; then echo "$name/ already exists. Nothing changed."; exit 1; fi
npm create vite@latest "$name" -- --template react-ts --no-interactive </dev/null
cd "$name"
npm install --no-fund --no-audit
npm install --no-fund --no-audit papaparse
npm install --no-fund --no-audit -D @types/papaparse tailwindcss @tailwindcss/vite vite-plugin-singlefile vitest
mkdir -p src/logic
cat > vite.config.ts <<'V'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// The build is one HTML file that opens with a double-click.
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  server: { host: '127.0.0.1', port: 5173 },
})
V
cat > src/index.css <<'V'
@import "tailwindcss";
V
cat > src/logic/csv.ts <<'V'
import Papa from 'papaparse'

export type Row = Record<string, string>

/** Reads CSV text. Returns the rows plus every problem found, so nothing is dropped quietly. */
export function readCsv(text: string, required: string[] = []): { rows: Row[]; problems: string[] } {
  const parsed = Papa.parse<Row>(text.trim(), { header: true, skipEmptyLines: true, transformHeader: h => h.trim() })
  const found = parsed.meta.fields ?? []
  const problems = required.filter(c => !found.includes(c)).map(c => `Missing column: ${c}`)
  for (const e of parsed.errors) {
    if (e.code === 'UndetectableDelimiter') continue
    problems.push(`Row ${(e.row ?? 0) + 2}: ${e.message}`)
  }
  return { rows: parsed.data, problems }
}
V
cat > src/logic/csv.test.ts <<'V'
import { expect, test } from 'vitest'
import { readCsv } from './csv'

test('reads rows by column name', () => {
  expect(readCsv('item,qty\nApples,4\n').rows).toEqual([{ item: 'Apples', qty: '4' }])
})
test('reports a missing column', () => {
  expect(readCsv('item\nApples\n', ['item', 'qty']).problems).toEqual(['Missing column: qty'])
})
test('reports a broken row with its line number', () => {
  expect(readCsv('item,qty\nApples\n').problems[0]).toMatch(/^Row 2:/)
})
V
cat > src/App.tsx <<'V'
import { useState } from 'react'
import { readCsv, type Row } from './logic/csv'

export default function App() {
  const [rows, setRows] = useState<Row[]>([])
  const [problems, setProblems] = useState<string[]>([])

  async function open(file?: File) {
    if (!file) return
    const result = readCsv(await file.text())
    setRows(result.rows)
    setProblems(result.problems)
  }

  return (
    <main className="mx-auto max-w-4xl p-6 text-lg">
      <h1 className="text-3xl font-bold">Ready to build</h1>
      <label className="mt-6 block">
        Open a CSV file
        <input className="mt-2 block" type="file" accept=".csv" onChange={e => open(e.target.files?.[0])} />
      </label>
      {rows.length > 0 && <p className="mt-4">{rows.length} rows read</p>}
      {problems.length > 0 && <ul className="mt-4 text-red-700">{problems.map(p => <li key={p}>{p}</li>)}</ul>}
    </main>
  )
}
V
rm -f src/App.css
npm pkg set scripts.test="vitest run"
npm test
npm run build
echo
echo "Ready. Built file: $PWD/dist/index.html"
echo "Live server: cd $name && npm run dev   (port 5173)"
