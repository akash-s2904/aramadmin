'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Phone, MapPin, Calendar, ChevronRight } from 'lucide-react'
import { StageCheck, StageButtons, OptimisticMoveContext } from '@/components/admin/StageActions'
import { LeadQuickView, type QuickLead } from '@/components/admin/LeadQuickView'
import { LEAD_STATUS_CONFIG, LEAD_PRIORITY_CONFIG, cn } from '@/lib/utils'
import type { Stage } from '@/lib/stages'

interface Props {
  leads: QuickLead[]
  stage: Stage
  label: string
}

export function LeadStageRows({ leads, stage, label }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => new Set())
  const triggerRef = useRef<HTMLElement | null>(null)

  // Once fresh data arrives without a hidden lead, forget it — so if that
  // lead ever comes back to this list it shows up again.
  useEffect(() => {
    setHiddenIds((prev) => {
      if (prev.size === 0) return prev
      const present = new Set(leads.map((l) => l.id))
      const next = new Set([...prev].filter((id) => present.has(id)))
      return next.size === prev.size ? prev : next
    })
  }, [leads])

  const optimistic = useMemo(
    () => ({
      hide: (id: string) => setHiddenIds((prev) => new Set(prev).add(id)),
      restore: (id: string) =>
        setHiddenIds((prev) => {
          const next = new Set(prev)
          next.delete(id)
          return next
        }),
    }),
    []
  )

  const visible = leads.filter((l) => !hiddenIds.has(l.id))

  // When a lead moves it leaves this list, so the panel closes on its own.
  const selected = visible.find((l) => l.id === selectedId) ?? null

  const openLead = (id: string, trigger: HTMLElement) => {
    triggerRef.current = trigger
    setSelectedId(id)
  }

  const close = useCallback(() => {
    setSelectedId(null)
    // Return keyboard focus to the row that opened the panel.
    const el = triggerRef.current
    if (el && document.contains(el)) requestAnimationFrame(() => el.focus())
  }, [])

  return (
    <OptimisticMoveContext.Provider value={optimistic}>
      {visible.length === 0 && (
        <p className="px-6 py-12 text-center text-sm text-[#6E7891]">All done here — nothing left in this list.</p>
      )}
      <ul className="divide-y divide-[#EEF1F6]" aria-label={`${label} list`}>
        {visible.map((lead) => {
          const statusConfig = LEAD_STATUS_CONFIG[lead.status]
          const priorityConfig = LEAD_PRIORITY_CONFIG[lead.priority]
          const serviceName = lead.service || lead.category
          const showPriority = lead.priority === 'HIGH' || lead.priority === 'URGENT'
          const isSelected = lead.id === selectedId

          return (
            <li
              key={lead.id}
              className={cn(
                'flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5 transition-colors',
                isSelected ? 'bg-[#F3F6FB]' : 'hover:bg-[#FAFBFD]'
              )}
            >
              <div className="flex items-start gap-3 sm:gap-4 flex-1 min-w-0">
                <div className="pt-0.5">
                  <StageCheck
                    leadId={lead.id}
                    customerName={lead.customerName}
                    stage={stage}
                    status={lead.status}
                  />
                </div>

                <button
                  type="button"
                  onClick={(e) => openLead(lead.id, e.currentTarget)}
                  className="group flex-1 min-w-0 text-left rounded-lg outline-offset-4"
                  aria-haspopup="dialog"
                  aria-label={`View details for ${lead.customerName}`}
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-semibold text-[#0D1526] group-hover:text-[#253969] group-hover:underline underline-offset-2 truncate">
                      {lead.customerName}
                    </span>
                    {statusConfig && (
                      <span className={cn('px-2 py-0.5 rounded-md text-[11px] font-semibold', statusConfig.bgColor, statusConfig.color)}>
                        {statusConfig.label}
                      </span>
                    )}
                    {showPriority && priorityConfig && (
                      <span className={cn('px-2 py-0.5 rounded-md text-[11px] font-semibold', priorityConfig.bgColor, priorityConfig.color)}>
                        {priorityConfig.label}
                      </span>
                    )}
                  </div>

                  {(lead.requirement || serviceName) && (
                    <p className="mt-1 text-sm text-[#4B5570] line-clamp-1">
                      {serviceName && <span className="font-medium">{serviceName}</span>}
                      {serviceName && lead.requirement && ' · '}
                      {lead.requirement}
                    </p>
                  )}

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#8A93A8]">
                    <span className="font-mono">{lead.leadNumber}</span>
                    <span className="inline-flex items-center gap-1">
                      <Phone size={11} aria-hidden="true" />
                      {lead.phone}
                    </span>
                    {lead.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={11} aria-hidden="true" />
                        {lead.location}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={11} aria-hidden="true" />
                      {lead.createdDate}
                    </span>
                  </div>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pl-10 sm:pl-0 sm:justify-end shrink-0">
                <StageButtons
                  leadId={lead.id}
                  customerName={lead.customerName}
                  stage={stage}
                  status={lead.status}
                />
                <button
                  type="button"
                  onClick={(e) => openLead(lead.id, e.currentTarget)}
                  className="flex items-center justify-center w-8 h-8 rounded-lg text-[#9AA3B8] hover:text-[#0D1526] hover:bg-slate-100 transition-colors"
                  aria-haspopup="dialog"
                  aria-label={`View details for ${lead.customerName}`}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      <LeadQuickView lead={selected} stage={stage} onClose={close} />
    </OptimisticMoveContext.Provider>
  )
}
