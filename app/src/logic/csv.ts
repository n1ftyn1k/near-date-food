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
