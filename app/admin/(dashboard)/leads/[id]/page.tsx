import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronRight, Phone, Mail, MapPin, Calendar, Clock, FileText, Home, Wrench, Paperclip } from 'lucide-react'
import { getLead, getLeadActivities, getLeadNotes, getLeadAttachments, getAdmins } from '@/actions/admin'
import { LeadEditPanel } from '@/components/admin/LeadEditPanel'
import { LeadNotes } from '@/components/admin/LeadNotes'
import { LeadActivity } from '@/components/admin/LeadActivity'
import { formatDate, formatRelative, formatFileSize, LEAD_STATUS_CONFIG, LEAD_PRIORITY_CONFIG, SOURCE_LABELS, cn } from '@/lib/utils'
import { STAGES, stageOfStatus } from '@/lib/stages'

interface Props {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const lead = await getLead(id)
  if (!lead) return { title: 'Lead Not Found' }
  return { title: `${lead.lead_number} — ${lead.customer_name}` }
}

export default async function AdminLeadDetailPage({ params }: Props) {
  const { id } = await params
  const [lead, activities, notes, attachments, admins] = await Promise.all([
    getLead(id),
    getLeadActivities(id),
    getLeadNotes(id),
    getLeadAttachments(id),
    getAdmins(),
  ])

  if (!lead) notFound()

  const l = lead as any
  const statusConfig = LEAD_STATUS_CONFIG[l.status as keyof typeof LEAD_STATUS_CONFIG]
  const priorityConfig = LEAD_PRIORITY_CONFIG[l.priority as keyof typeof LEAD_PRIORITY_CONFIG]
  const stage = STAGES[stageOfStatus(l.status)]

  return (
    <div className="px-4 py-6 sm:p-8">
      {/* Breadcrumb + Header */}
      <div className="mb-6">
        <nav className="flex items-center gap-2 text-xs text-[#A89E8E] mb-4" aria-label="Breadcrumb">
          <Link href={stage.href} className="hover:text-[#0D1526] transition-colors">{stage.label}</Link>
          <ChevronRight size={12} />
          <span className="text-[#0D1526] font-mono">{l.lead_number}</span>
        </nav>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-1">
              <h1 className="text-2xl font-semibold text-[#0D1526]">{l.customer_name}</h1>
              {statusConfig && (
                <span className={cn('px-2.5 py-1 rounded-lg text-xs font-medium', statusConfig.bgColor, statusConfig.color)}>
                  {statusConfig.label}
                </span>
              )}
              {priorityConfig && (
                <span className={cn('px-2 py-0.5 rounded-md text-xs font-medium', priorityConfig.bgColor, priorityConfig.color)}>
                  {priorityConfig.label}
                </span>
              )}
            </div>
            <div className="font-mono text-sm text-[#B8973E]">{l.lead_number}</div>
          </div>

          <div className="flex items-center gap-3 text-sm text-[#6B6254]">
            <Clock size={13} aria-hidden="true" />
            <span>Received {formatRelative(l.created_at)}</span>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* LEFT — Lead info + Edit */}
        <div className="lg:col-span-1 space-y-5">
          {/* Customer info */}
          <div className="bg-white rounded-2xl border border-[#E5E9F2] p-5">
            <h2 className="font-semibold text-[#0D1526] text-sm mb-4">Customer Details</h2>
            <div className="space-y-3">
              <div className="flex items-start gap-2.5">
                <Phone size={14} className="text-[#B8973E] mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-[10px] text-[#A89E8E] uppercase tracking-wider">Phone</div>
                  <a href={`tel:${l.phone}`} className="text-sm text-[#0D1526] hover:text-[#B8973E] transition-colors font-medium">
                    {l.phone}
                  </a>
                </div>
              </div>
              {l.email && (
                <div className="flex items-start gap-2.5">
                  <Mail size={14} className="text-[#B8973E] mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <div className="text-[10px] text-[#A89E8E] uppercase tracking-wider">Email</div>
                    <a href={`mailto:${l.email}`} className="text-sm text-[#0D1526] hover:text-[#B8973E] transition-colors break-all">
                      {l.email}
                    </a>
                  </div>
                </div>
              )}
              {l.location && (
                <div className="flex items-start gap-2.5">
                  <MapPin size={14} className="text-[#B8973E] mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <div className="text-[10px] text-[#A89E8E] uppercase tracking-wider">Location</div>
                    <span className="text-sm text-[#0D1526]">{l.location}</span>
                  </div>
                </div>
              )}
              {l.address && (
                <div className="flex items-start gap-2.5">
                  <Home size={14} className="text-[#B8973E] mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <div className="text-[10px] text-[#A89E8E] uppercase tracking-wider">Address</div>
                    <span className="text-sm text-[#0D1526] whitespace-pre-wrap">{l.address}</span>
                  </div>
                </div>
              )}
              {l.preferred_date && (
                <div className="flex items-start gap-2.5">
                  <Calendar size={14} className="text-[#B8973E] mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <div className="text-[10px] text-[#A89E8E] uppercase tracking-wider">Preferred Date</div>
                    <span className="text-sm text-[#0D1526]">
                      {formatDate(l.preferred_date)}
                      {l.preferred_time ? ` · ${l.preferred_time}` : ''}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Requirement */}
          {l.requirement && (
            <div className="bg-white rounded-2xl border border-[#E5E9F2] p-5">
              <h2 className="font-semibold text-[#0D1526] text-sm mb-3 flex items-center gap-2">
                <FileText size={14} className="text-[#B8973E]" aria-hidden="true" />
                Requirement
              </h2>
              <p className="text-sm text-[#6B6254] leading-relaxed whitespace-pre-wrap">{l.requirement}</p>
              {l.budget && (
                <div className="mt-3 pt-3 border-t border-[#E5E9F2]">
                  <span className="text-xs text-[#A89E8E] uppercase tracking-wider">Budget</span>
                  <p className="text-sm text-[#0D1526] font-medium mt-0.5">{l.budget}</p>
                </div>
              )}
            </div>
          )}

          {/* Service */}
          {(l.service_categories || l.services) && (
            <div className="bg-white rounded-2xl border border-[#E5E9F2] p-5">
              <h2 className="font-semibold text-[#0D1526] text-sm mb-3 flex items-center gap-2">
                <Wrench size={14} className="text-[#B8973E]" aria-hidden="true" />
                Service Requested
              </h2>
              {l.service_categories && (
                <div>
                  <div className="text-[10px] text-[#A89E8E] uppercase tracking-wider">Category</div>
                  <p className="text-sm text-[#0D1526]">{l.service_categories.name}</p>
                </div>
              )}
              {l.services && (
                <div className="mt-2">
                  <div className="text-[10px] text-[#A89E8E] uppercase tracking-wider">Service</div>
                  <p className="text-sm text-[#0D1526]">{l.services.name}</p>
                </div>
              )}
              {l.source && (
                <div className="mt-2">
                  <div className="text-[10px] text-[#A89E8E] uppercase tracking-wider">Source</div>
                  <p className="text-sm text-[#0D1526]">{SOURCE_LABELS[l.source] || l.source}</p>
                </div>
              )}
            </div>
          )}

          {/* Status / priority / assignment */}
          <LeadEditPanel lead={l} admins={admins as any} />
        </div>

        {/* RIGHT — Notes, attachments, timeline */}
        <div className="lg:col-span-2 space-y-5">
          <LeadNotes leadId={l.id} notes={notes as any} />

          {attachments.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#E5E9F2] p-5">
              <h2 className="font-semibold text-[#0D1526] text-sm mb-4 flex items-center gap-2">
                <Paperclip size={14} className="text-[#B8973E]" aria-hidden="true" />
                Attachments ({attachments.length})
              </h2>
              <ul className="space-y-2">
                {(attachments as any[]).map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-[#0D1526] truncate">{a.file_name}</span>
                    <span className="text-xs text-[#A89E8E] shrink-0">{formatFileSize(a.file_size)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <LeadActivity activities={activities as any} />
        </div>
      </div>
    </div>
  )
}
