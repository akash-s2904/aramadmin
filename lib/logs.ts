import { LEAD_STATUS_CONFIG, LEAD_PRIORITY_CONFIG } from '@/lib/utils'

// Shared types for Settings → Logs (super admins only).

export type LogFilter = 'all' | 'leads' | 'settings' | 'signins'
export type LogKind = 'lead' | 'settings' | 'signin'

export const LOG_FILTERS: { key: LogFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'leads', label: 'Leads' },
  { key: 'settings', label: 'Settings & users' },
  { key: 'signins', label: 'Sign-ins' },
]

export function isLogFilter(value: unknown): value is LogFilter {
  return value === 'all' || value === 'leads' || value === 'settings' || value === 'signins'
}

export interface LogItem {
  id: string
  /** ISO timestamp, used as the paging cursor. */
  at: string
  /** Formatted in India time, e.g. "23 Nov 2026, 10:05 AM". */
  atLabel: string
  actor: string
  kind: LogKind
  action: string
  text: string
  lead?: { id: string; label: string }
}

export interface LogPage {
  items: LogItem[]
  hasMore: boolean
  nextBefore: string | null
  /** False until the admin_logs table has been created in Supabase. */
  adminLogsReady: boolean
  forbidden?: boolean
}

export const SIGN_IN_ACTIONS = ['SIGN_IN', 'SIGN_OUT']

function statusLabel(value: unknown) {
  return LEAD_STATUS_CONFIG[value as keyof typeof LEAD_STATUS_CONFIG]?.label ?? String(value ?? '')
}

/** Plain-words text for a lead_activities row, e.g. "Changed status from New to Not interested". */
export function describeLeadActivity(row: {
  activity_type: string
  description: string
  metadata?: Record<string, any> | null
  admins?: { full_name: string } | null
}): string {
  const meta = row.metadata || {}
  switch (row.activity_type) {
    case 'STATUS_CHANGED':
      return meta.from && meta.to
        ? `Changed status from ${statusLabel(meta.from)} to ${statusLabel(meta.to)}`
        : row.description
    case 'PRIORITY_CHANGED':
      return `Changed priority to ${LEAD_PRIORITY_CONFIG[meta.to as keyof typeof LEAD_PRIORITY_CONFIG]?.label ?? meta.to ?? ''}`
    case 'ASSIGNED':
      return 'Reassigned the lead'
    case 'ADMIN_NOTE':
      return 'Added a note'
    case 'LEAD_CREATED':
      return row.admins ? 'Added the enquiry' : 'Submitted an enquiry'
    default:
      return row.description
  }
}
