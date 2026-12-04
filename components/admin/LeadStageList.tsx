import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Search, Plus, Inbox } from 'lucide-react'
import { getLeads } from '@/actions/admin'
import { STAGES, type Stage } from '@/lib/stages'
import { formatDate, formatDateTime, formatRelative, SOURCE_LABELS } from '@/lib/utils'
import { LeadStageRows } from '@/components/admin/LeadStageRows'
import type { QuickLead } from '@/components/admin/LeadQuickView'

const PAGE_SIZE = 25

function humanize(key: string) {
  const text = key.replace(/[_-]+/g, ' ').trim()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function toQuickLead(lead: any): QuickLead {
  const extra = Object.entries((lead.extra_fields || {}) as Record<string, unknown>)
    .filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== '')
    .map(([key, value]) => ({ label: humanize(key), value: String(value) }))

  return {
    id: lead.id,
    leadNumber: lead.lead_number,
    customerName: lead.customer_name,
    phone: lead.phone,
    email: lead.email || null,
    location: lead.location || null,
    address: lead.address || null,
    requirement: lead.requirement || null,
    budget: lead.budget || null,
    service: lead.services?.name || null,
    category: lead.service_categories?.name || null,
    source: lead.source ? SOURCE_LABELS[lead.source] || humanize(String(lead.source).toLowerCase()) : null,
    status: lead.status,
    priority: lead.priority,
    assignedTo: lead.admins?.full_name || null,
    preferredDate: lead.preferred_date ? formatDate(lead.preferred_date) : null,
    preferredTime: lead.preferred_time || null,
    createdDate: formatDate(lead.created_at),
    createdAt: formatDateTime(lead.created_at),
    createdAgo: formatRelative(lead.created_at),
    updatedAgo: formatRelative(lead.updated_at || lead.created_at),
    extra,
  }
}

interface Props {
  stage: Stage
  search?: string
  page?: number
}

export async function LeadStageList({ stage, search, page = 1 }: Props) {
  const config = STAGES[stage]
  const { leads, total } = await getLeads({
    statuses: config.statuses,
    search: search || undefined,
    page,
    page_size: PAGE_SIZE,
  })
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  // A page past the end (old link, or the last item on it was just moved)
  // comes back empty — go to the first page instead of showing "nothing here".
  if (page > 1 && leads.length === 0) {
    redirect(search ? `${config.href}?search=${encodeURIComponent(search)}` : config.href)
  }

  const pageHref = (p: number) => {
    const qs = new URLSearchParams()
    if (search) qs.set('search', search)
    if (p > 1) qs.set('page', String(p))
    const query = qs.toString()
    return query ? `${config.href}?${query}` : config.href
  }

  return (
    <div className="px-4 py-6 sm:px-8 sm:py-8 max-w-5xl">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-[#0D1526]">
            {config.label}
            <span className="ml-2 align-middle inline-flex items-center justify-center min-w-7 h-7 px-2 rounded-full bg-[#EEF1F7] text-sm font-semibold text-[#253969] tabular-nums">
              {total}
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#6E7891]">{config.description}</p>
        </div>
        {stage === 'enquiry' && (
          <Link
            href="/admin/leads/new"
            className="inline-flex items-center gap-1.5 h-10 px-4 bg-[#0D1526] text-white text-sm font-semibold rounded-xl hover:bg-[#1C2D4F] transition-colors"
          >
            <Plus size={15} />
            New enquiry
          </Link>
        )}
      </div>

      {/* Search */}
      <form method="GET" action={config.href} className="mb-4" role="search">
        <label htmlFor="stage-search" className="sr-only">
          Search {config.label.toLowerCase()}
        </label>
        <div className="relative">
          <Search
            size={16}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9AA3B8] pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="stage-search"
            type="search"
            name="search"
            defaultValue={search}
            placeholder="Search by name, phone or lead number"
            className="w-full h-11 pl-11 pr-4 text-sm rounded-xl border border-[#E5E9F2] bg-white text-[#0D1526] placeholder:text-[#9AA3B8] outline-none focus:border-[#253969]/40 focus:ring-4 focus:ring-[#253969]/10 transition-all"
          />
        </div>
      </form>

      {search && (
        <div className="flex items-center justify-between mb-3 text-sm text-[#6E7891]">
          <span>
            {total} result{total !== 1 ? 's' : ''} for &ldquo;{search}&rdquo;
          </span>
          <Link href={config.href} className="font-medium text-[#253969] hover:underline">
            Clear search
          </Link>
        </div>
      )}

      {/* To-do list */}
      <div className="bg-white rounded-2xl border border-[#E5E9F2] overflow-hidden">
        {leads.length === 0 ? (
          <div className="flex flex-col items-center text-center px-6 py-16">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-[#F1F4F9] text-[#9AA3B8] mb-4">
              <Inbox size={22} />
            </div>
            <p className="font-semibold text-[#0D1526]">
              {search ? 'No matches found' : config.emptyTitle}
            </p>
            <p className="mt-1 text-sm text-[#6E7891] max-w-sm">
              {search ? 'Try a different name, phone number or lead number.' : config.emptyText}
            </p>
          </div>
        ) : (
          <LeadStageRows leads={leads.map(toQuickLead)} stage={stage} label={config.label} />
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-[#E5E9F2] bg-[#FAFBFD] text-sm">
            <span className="text-[#6E7891]">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              {page > 1 && (
                <Link
                  href={pageHref(page - 1)}
                  className="h-8 px-3 inline-flex items-center rounded-lg border border-[#E5E9F2] bg-white hover:bg-[#F8F9FC] transition-colors"
                >
                  Previous
                </Link>
              )}
              {page < totalPages && (
                <Link
                  href={pageHref(page + 1)}
                  className="h-8 px-3 inline-flex items-center rounded-lg border border-[#E5E9F2] bg-white hover:bg-[#F8F9FC] transition-colors"
                >
                  Next
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
