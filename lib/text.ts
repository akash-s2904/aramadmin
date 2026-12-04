// Small text helpers shared by server code (kept here so they can be tested).

/** Makes typed search text safe inside a PostgREST or() filter. */
export function cleanSearch(raw: string): string {
  return raw.replace(/[%,()*\\:"]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100)
}

/** One CSV cell: quoted when needed, and never treated as a spreadsheet formula. */
export function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? '' : String(value)
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function csvRow(values: unknown[]): string {
  return values.map(csvCell).join(',')
}
