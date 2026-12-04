import type { LeadStatus } from '@/types'

// ============================================================
// Pipeline stages
// The admin works leads like a to-do list in three columns.
// Each stage groups several of the detailed lead statuses, so
// no database change is needed.
// ============================================================

export type Stage = 'enquiry' | 'sales' | 'closed'

export interface StageConfig {
  key: Stage
  label: string
  href: string
  description: string
  emptyTitle: string
  emptyText: string
  statuses: LeadStatus[]
}

export const STAGES: Record<Stage, StageConfig> = {
  enquiry: {
    key: 'enquiry',
    label: 'Enquiry',
    href: '/admin/enquiry',
    description: 'New enquiries waiting for a first call or reply.',
    emptyTitle: 'No open enquiries',
    emptyText: 'New enquiries from the website, phone or walk-ins will show up here.',
    statuses: ['NEW', 'CONTACTED'],
  },
  sales: {
    key: 'sales',
    label: 'Sales',
    href: '/admin/sales',
    description: 'Interested customers — site visits, quotations and follow-ups.',
    emptyTitle: 'Nothing in sales',
    emptyText: 'Move an enquiry to Sales once the customer is interested.',
    statuses: ['QUALIFIED', 'SITE_VISIT', 'QUOTATION', 'FOLLOW_UP'],
  },
  closed: {
    key: 'closed',
    label: 'Closed',
    href: '/admin/closed',
    description: 'Finished leads — successful orders, cancelled orders and customers who were not interested.',
    emptyTitle: 'No closed leads yet',
    emptyText: 'Leads marked as order successful or order cancelled will be kept here.',
    statuses: ['CONVERTED', 'COMPLETED', 'LOST', 'CANCELLED'],
  },
}

export const STAGE_ORDER: Stage[] = ['enquiry', 'sales', 'closed']

export function stageOfStatus(status: LeadStatus): Stage {
  for (const key of STAGE_ORDER) {
    if (STAGES[key].statuses.includes(status)) return key
  }
  return 'enquiry'
}

export function isStage(value: string): value is Stage {
  return value === 'enquiry' || value === 'sales' || value === 'closed'
}

export type StageCounts = Record<Stage, number>
