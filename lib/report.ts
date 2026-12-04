// ============================================================
// Report periods (daily / weekly / monthly)
// All boundaries are in India Standard Time (UTC+5:30, no DST),
// so "today" matches the business day even if the server runs in UTC.
// ============================================================

export type Period = 'day' | 'week' | 'month'

export const PERIODS: { key: Period; label: string; current: string }[] = [
  { key: 'day', label: 'Daily', current: 'Today' },
  { key: 'week', label: 'Weekly', current: 'This week' },
  { key: 'month', label: 'Monthly', current: 'This month' },
]

const IST_OFFSET_MS = 330 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export interface YMD {
  y: number
  m: number // 0-11
  d: number
}

export interface ReportRange {
  period: Period
  anchor: YMD
  start: Date // inclusive, UTC instant of IST midnight
  end: Date // exclusive
  prevStart: Date
  prevEnd: Date
  label: string
  isCurrent: boolean
  prevAnchor: string
  nextAnchor: string | null
  buckets: { label: string; long: string }[]
  bucketMs: number
}

export function isPeriod(value: unknown): value is Period {
  return value === 'day' || value === 'week' || value === 'month'
}

/** Today's date in India. */
export function todayIST(now = Date.now()): YMD {
  const t = new Date(now + IST_OFFSET_MS)
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate() }
}

/** The UTC instant of midnight IST on the given calendar date. */
function istMidnight({ y, m, d }: YMD): Date {
  return new Date(Date.UTC(y, m, d) - IST_OFFSET_MS)
}

/** Normalise (handles overflowing day/month numbers). */
function ymd(y: number, m: number, d: number): YMD {
  const t = new Date(Date.UTC(y, m, d))
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate() }
}

export function toAnchorString({ y, m, d }: YMD): string {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

export function parseAnchor(value: unknown): YMD | null {
  if (typeof value !== 'string') return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const [y, m, d] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])]
  const check = ymd(y, m, d)
  if (check.y !== y || check.m !== m || check.d !== d) return null
  return check
}

function compare(a: YMD, b: YMD) {
  return Date.UTC(a.y, a.m, a.d) - Date.UTC(b.y, b.m, b.d)
}

function startOfPeriod(period: Period, a: YMD): YMD {
  if (period === 'day') return a
  if (period === 'month') return ymd(a.y, a.m, 1)
  // Week starts on Monday.
  const weekday = new Date(Date.UTC(a.y, a.m, a.d)).getUTCDay() // 0 = Sun
  const back = (weekday + 6) % 7
  return ymd(a.y, a.m, a.d - back)
}

function shift(period: Period, a: YMD, by: number): YMD {
  if (period === 'day') return ymd(a.y, a.m, a.d + by)
  if (period === 'week') return ymd(a.y, a.m, a.d + 7 * by)
  return ymd(a.y, a.m + by, 1)
}

function fmt(a: YMD, withYear = true) {
  return `${a.d} ${MONTHS[a.m]}${withYear ? ` ${a.y}` : ''}`
}

function hourLabel(h: number) {
  const suffix = h < 12 ? 'AM' : 'PM'
  const twelve = h % 12 === 0 ? 12 : h % 12
  return `${twelve} ${suffix}`
}

export function getReportRange(periodInput: unknown, anchorInput: unknown, now = Date.now()): ReportRange {
  const period: Period = isPeriod(periodInput) ? periodInput : 'week'
  const today = todayIST(now)
  let anchor = parseAnchor(anchorInput) ?? today
  // Never look into the future.
  if (compare(anchor, today) > 0) anchor = today

  const first = startOfPeriod(period, anchor)
  const next = shift(period, first, 1)
  const prev = shift(period, first, -1)

  const start = istMidnight(first)
  const end = istMidnight(next)
  const prevStart = istMidnight(prev)

  const currentFirst = startOfPeriod(period, today)
  const isCurrent = compare(first, currentFirst) === 0

  let label: string
  let buckets: { label: string; long: string }[]
  let bucketMs: number

  if (period === 'day') {
    label = isCurrent ? `Today, ${fmt(first)}` : `${WEEKDAYS[new Date(Date.UTC(first.y, first.m, first.d)).getUTCDay()]}, ${fmt(first)}`
    bucketMs = HOUR_MS
    buckets = Array.from({ length: 24 }, (_, h) => ({
      label: h % 3 === 0 ? hourLabel(h) : '',
      long: `${hourLabel(h)} – ${hourLabel((h + 1) % 24)}`,
    }))
  } else if (period === 'week') {
    const last = ymd(first.y, first.m, first.d + 6)
    if (first.y === last.y && first.m === last.m) label = `${first.d} – ${fmt(last)}` // 16 – 22 Nov 2026
    else if (first.y === last.y) label = `${fmt(first, false)} – ${fmt(last)}` // 30 Nov – 6 Dec 2026
    else label = `${fmt(first)} – ${fmt(last)}` // 29 Dec 2025 – 4 Jan 2026
    bucketMs = DAY_MS
    buckets = Array.from({ length: 7 }, (_, i) => {
      const day = ymd(first.y, first.m, first.d + i)
      return { label: `${WEEKDAYS[(i + 1) % 7]} ${day.d}`, long: `${WEEKDAYS[(i + 1) % 7]}, ${fmt(day)}` }
    })
  } else {
    label = `${MONTHS_LONG[first.m]} ${first.y}`
    bucketMs = DAY_MS
    const days = new Date(Date.UTC(first.y, first.m + 1, 0)).getUTCDate()
    buckets = Array.from({ length: days }, (_, i) => {
      const day = i + 1
      return {
        label: day === 1 || day % 5 === 0 ? String(day) : '',
        long: fmt({ y: first.y, m: first.m, d: day }),
      }
    })
  }

  return {
    period,
    anchor,
    start,
    end,
    prevStart,
    prevEnd: start,
    label,
    isCurrent,
    prevAnchor: toAnchorString(prev),
    nextAnchor: isCurrent ? null : toAnchorString(compare(next, today) > 0 ? today : next),
    buckets,
    bucketMs,
  }
}

/** Which bucket (hour or day) an instant falls into, or -1 if outside the range. */
export function bucketIndex(range: ReportRange, iso: string): number {
  const t = new Date(iso).getTime()
  if (t < range.start.getTime() || t >= range.end.getTime()) return -1
  return Math.floor((t - range.start.getTime()) / range.bucketMs)
}

/** Format an instant as an IST date + time, e.g. "22 Nov 2026, 11:13 PM". */
export function formatIST(iso: string): string {
  const t = new Date(new Date(iso).getTime() + IST_OFFSET_MS)
  const h = t.getUTCHours()
  const min = String(t.getUTCMinutes()).padStart(2, '0')
  const suffix = h < 12 ? 'AM' : 'PM'
  const twelve = h % 12 === 0 ? 12 : h % 12
  return `${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]} ${t.getUTCFullYear()}, ${twelve}:${min} ${suffix}`
}

export function periodNoun(period: Period) {
  return period === 'day' ? 'yesterday' : period === 'week' ? 'last week' : 'last month'
}

// ============================================================
// Report data shape (built on the server, rendered by the dashboard)
// ============================================================

export interface MetricPair {
  current: number
  previous: number
}

export interface ReportEnquiry {
  id: string
  leadNumber: string
  customerName: string
  phone: string
  location: string | null
  service: string | null
  source: string | null
  statusLabel: string
  stageLabel: string
  receivedAt: string // formatted IST
}

export interface ReportData {
  period: Period
  anchor: string
  label: string
  isCurrent: boolean
  prevAnchor: string
  nextAnchor: string | null
  received: MetricPair
  movedToSales: MetricPair
  successful: MetricPair
  cancelled: MetricPair
  notInterested: MetricPair
  /** Successful ÷ all closed in the period, 0–100, or null when nothing closed. */
  conversion: { current: number | null; previous: number | null }
  byService: { name: string; value: number }[]
  bySource: { name: string; value: number }[]
  enquiries: ReportEnquiry[]
}
