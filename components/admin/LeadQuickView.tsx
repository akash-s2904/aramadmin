'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import {
  X, Phone, Mail, MapPin, Home, Calendar, Clock, Wrench, Wallet,
  Globe, UserCheck, FileText, ExternalLink,
} from 'lucide-react'
import { StageButtons } from '@/components/admin/StageActions'
import { LEAD_STATUS_CONFIG, LEAD_PRIORITY_CONFIG, cn } from '@/lib/utils'
import type { Stage } from '@/lib/stages'
import type { LeadPriority, LeadStatus } from '@/types'

/**
 * A lead prepared on the server for the list and quick view.
 * Dates are already formatted on the server so the server and
 * browser always render the same text.
 */
export interface QuickLead {
  id: string
  leadNumber: string
  customerName: string
  phone: string
  email: string | null
  location: string | null
  address: string | null
  requirement: string | null
  budget: string | null
  service: string | null
  category: string | null
  source: string | null
  status: LeadStatus
  priority: LeadPriority
  assignedTo: string | null
  preferredDate: string | null
  preferredTime: string | null
  createdDate: string
  createdAt: string
  createdAgo: string
  updatedAgo: string
  extra: { label: string; value: string }[]
}

interface Props {
  lead: QuickLead | null
  stage: Stage
  onClose: () => void
}

function Row({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Phone
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <Icon size={15} className="mt-0.5 text-[#9AA3B8] shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#9AA3B8]">{label}</dt>
        <dd className="mt-0.5 text-sm text-[#0D1526] break-words">{children}</dd>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="px-5 py-4 border-t border-[#EEF1F6]">
      <h3 className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#6E7891]">{title}</h3>
      <dl>{children}</dl>
    </section>
  )
}

export function LeadQuickView({ lead, stage, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const open = lead !== null

  // Esc to close, lock page scroll, focus the close button.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    closeRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!lead) return null

  // CSS animations (not JavaScript-driven): if the browser throttles or skips
  // them, the panel still ends up fully in place.
  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-[#0D1526]/40 motion-safe:animate-[fade-in_150ms_ease-out]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-view-title"
        className="absolute right-0 top-0 flex flex-col w-full sm:w-[440px] h-full bg-white shadow-2xl motion-safe:animate-[slide-in-right_220ms_cubic-bezier(0.16,1,0.3,1)]"
      >
        <QuickViewBody lead={lead} stage={stage} onClose={onClose} closeRef={closeRef} />
      </aside>
    </div>
  )
}

function QuickViewBody({
  lead,
  stage,
  onClose,
  closeRef,
}: {
  lead: QuickLead
  stage: Stage
  onClose: () => void
  closeRef: React.RefObject<HTMLButtonElement | null>
}) {
  const statusConfig = LEAD_STATUS_CONFIG[lead.status]
  const priorityConfig = LEAD_PRIORITY_CONFIG[lead.priority]
  // WhatsApp links need the country code. Numbers are saved as 10-digit
  // Indian mobiles, so add 91 when it is missing.
  const digits = lead.phone.replace(/[^\d]/g, '')
  const whatsapp = digits.length === 10 ? `91${digits}` : digits

  return (
    <>
      {/* Header */}
      <div className="flex items-start gap-3 px-5 pt-5 pb-4">
        <div className="flex-1 min-w-0">
          <p className="font-mono text-xs text-[#8A93A8]">{lead.leadNumber}</p>
          <h2 id="quick-view-title" className="mt-1 text-xl font-semibold text-[#0D1526] break-words">
            {lead.customerName}
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {statusConfig && (
              <span className={cn('px-2 py-0.5 rounded-md text-[11px] font-semibold', statusConfig.bgColor, statusConfig.color)}>
                {statusConfig.label}
              </span>
            )}
            {priorityConfig && (
              <span className={cn('px-2 py-0.5 rounded-md text-[11px] font-semibold', priorityConfig.bgColor, priorityConfig.color)}>
                {priorityConfig.label} priority
              </span>
            )}
          </div>
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="flex items-center justify-center w-9 h-9 -mr-1 rounded-lg text-[#6E7891] hover:text-[#0D1526] hover:bg-slate-100 transition-colors"
          aria-label="Close"
        >
          <X size={18} />
        </button>
      </div>

      {/* Quick contact */}
      <div className="flex gap-2 px-5 pb-4">
        <a
          href={`tel:${lead.phone}`}
          className="flex-1 inline-flex items-center justify-center gap-2 h-10 rounded-xl bg-[#0D1526] text-white text-sm font-semibold hover:bg-[#1C2D4F] transition-colors"
        >
          <Phone size={15} />
          Call
        </a>
        {whatsapp && (
          <a
            href={`https://wa.me/${whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 h-10 rounded-xl border border-[#E5E9F2] text-sm font-semibold text-[#0D1526] hover:bg-[#F8F9FC] transition-colors"
          >
            WhatsApp
          </a>
        )}
      </div>

      {/* Details */}
      <div className="flex-1 overflow-y-auto">
        <Section title="Customer">
          <Row icon={Phone} label="Phone">
            <a href={`tel:${lead.phone}`} className="font-medium hover:underline">{lead.phone}</a>
          </Row>
          {lead.email && (
            <Row icon={Mail} label="Email">
              <a href={`mailto:${lead.email}`} className="hover:underline">{lead.email}</a>
            </Row>
          )}
          {lead.location && <Row icon={MapPin} label="City / Area">{lead.location}</Row>}
          {lead.address && <Row icon={Home} label="Address">{lead.address}</Row>}
        </Section>

        <Section title="Requirement">
          {(lead.service || lead.category) && (
            <Row icon={Wrench} label="Service">
              {lead.service || lead.category}
              {lead.service && lead.category && (
                <span className="text-[#8A93A8]"> · {lead.category}</span>
              )}
            </Row>
          )}
          {lead.requirement && (
            <Row icon={FileText} label="Details">
              <span className="whitespace-pre-wrap">{lead.requirement}</span>
            </Row>
          )}
          {lead.budget && <Row icon={Wallet} label="Budget">{lead.budget}</Row>}
          {(lead.preferredDate || lead.preferredTime) && (
            <Row icon={Calendar} label="Preferred visit">
              {[lead.preferredDate, lead.preferredTime].filter(Boolean).join(' · ')}
            </Row>
          )}
          {lead.extra.map((item) => (
            <Row key={item.label} icon={FileText} label={item.label}>{item.value}</Row>
          ))}
          {!lead.service && !lead.category && !lead.requirement && !lead.budget && lead.extra.length === 0 && (
            <p className="py-2 text-sm text-[#8A93A8]">No requirement details were given.</p>
          )}
        </Section>

        <Section title="Record">
          <Row icon={Clock} label="Received">
            {lead.createdAt} <span className="text-[#8A93A8]">({lead.createdAgo})</span>
          </Row>
          {lead.source && <Row icon={Globe} label="Source">{lead.source}</Row>}
          <Row icon={UserCheck} label="Assigned to">{lead.assignedTo || 'Not assigned'}</Row>
          <p className="pt-1 text-xs text-[#9AA3B8]">Last updated {lead.updatedAgo}</p>
        </Section>
      </div>

      {/* Footer actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-t border-[#E5E9F2] bg-[#FAFBFD]">
        <StageButtons
          leadId={lead.id}
          customerName={lead.customerName}
          stage={stage}
          status={lead.status}
          onDone={onClose}
        />
        <Link
          href={`/admin/leads/${lead.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#253969] hover:underline"
        >
          Full details
          <ExternalLink size={14} />
        </Link>
      </div>
    </>
  )
}
