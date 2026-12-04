import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Download, Inbox } from 'lucide-react'
import { getReport } from '@/actions/admin'
import { PERIODS, periodNoun, type Period } from '@/lib/report'
import { StatTile } from '@/components/admin/report/StatTile'
import { OutcomeBar } from '@/components/admin/report/OutcomeBar'
import { RankedBars } from '@/components/admin/report/RankedBars'
import { cn } from '@/lib/utils'

export const metadata: Metadata = { title: 'Dashboard' }

interface Props {
  searchParams: Promise<{ period?: string; date?: string }>
}

// Categorical slots 1–3 (validated all-pairs on white, colour-blind safe).
const OUTCOME_COLORS = { successful: '#2a78d6', cancelled: '#eb6834', notInterested: '#1baf7a' }

function href(period: Period, date?: string | null) {
  const qs = new URLSearchParams({ period })
  if (date) qs.set('date', date)
  return `/admin/dashboard?${qs.toString()}`
}

export default async function DashboardPage({ searchParams }: Props) {
  const params = await searchParams
  const report = await getReport(params.period, params.date)
  const { period } = report
  const comparison = `vs ${periodNoun(period)}`
  const currentLabel = PERIODS.find((p) => p.key === period)!.current

  return (
    <div className="px-4 py-6 sm:px-8 sm:py-8 max-w-6xl">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-[#0D1526]">Dashboard</h1>
          <p className="mt-1 text-sm text-[#6E7891]">
            Enquiries and orders for <span className="font-medium text-[#0D1526]">{report.label}</span>
          </p>
        </div>
        <a
          href={`/admin/dashboard/export?period=${period}&date=${report.anchor}`}
          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-[#E5E9F2] bg-white text-sm font-semibold text-[#0D1526] hover:bg-[#F8F9FC] transition-colors"
        >
          <Download size={15} />
          Download CSV
        </a>
      </div>

      {/* Filters — one row, scope everything below */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <nav className="inline-flex p-1 rounded-xl bg-[#EEF1F7]" aria-label="Report period">
          {PERIODS.map((p) => {
            const active = p.key === period
            return (
              <Link
                key={p.key}
                href={href(p.key, report.anchor)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'h-9 px-4 inline-flex items-center rounded-lg text-sm font-semibold transition-colors',
                  active ? 'bg-white text-[#0D1526] shadow-sm' : 'text-[#6E7891] hover:text-[#0D1526]'
                )}
              >
                {p.label}
              </Link>
            )
          })}
        </nav>

        <div className="inline-flex items-center gap-1">
          <Link
            href={href(period, report.prevAnchor)}
            className="flex items-center justify-center w-9 h-9 rounded-lg border border-[#E5E9F2] bg-white text-[#4B5570] hover:bg-[#F8F9FC] transition-colors"
            aria-label="Previous period"
          >
            <ChevronLeft size={16} />
          </Link>
          <span className="min-w-[170px] px-2 text-center text-sm font-semibold text-[#0D1526]">{report.label}</span>
          {report.nextAnchor ? (
            <Link
              href={href(period, report.nextAnchor)}
              className="flex items-center justify-center w-9 h-9 rounded-lg border border-[#E5E9F2] bg-white text-[#4B5570] hover:bg-[#F8F9FC] transition-colors"
              aria-label="Next period"
            >
              <ChevronRight size={16} />
            </Link>
          ) : (
            <span
              className="flex items-center justify-center w-9 h-9 rounded-lg border border-[#E5E9F2] bg-white text-[#C9D2E3] cursor-not-allowed"
              aria-disabled="true"
              aria-label="Next period (not available yet)"
            >
              <ChevronRight size={16} />
            </span>
          )}
        </div>

        {!report.isCurrent && (
          <Link href={href(period)} className="text-sm font-semibold text-[#253969] hover:underline">
            Back to {currentLabel.toLowerCase()}
          </Link>
        )}
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
        <StatTile label="Enquiries received" value={report.received.current} previous={report.received.previous} comparison={comparison} />
        <StatTile label="Moved to sales" value={report.movedToSales.current} previous={report.movedToSales.previous} comparison={comparison} />
        <StatTile label="Orders successful" value={report.successful.current} previous={report.successful.previous} comparison={comparison} />
        <StatTile label="Orders cancelled" value={report.cancelled.current} previous={report.cancelled.previous} comparison={comparison} upIsGood={false} />
        <StatTile
          label="Success rate"
          value={report.conversion.current}
          previous={report.conversion.previous}
          comparison={comparison}
          suffix="%"
          deltaUnit="pts"
        />
      </div>

      {/* Breakdowns */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <section className="bg-white rounded-2xl border border-[#E5E9F2] p-5 sm:p-6">
          <h2 className="font-semibold text-[#0D1526]">Outcomes</h2>
          <p className="mt-0.5 mb-5 text-xs text-[#6E7891]">Leads closed in this period</p>
          <OutcomeBar
            parts={[
              { label: 'Order successful', value: report.successful.current, color: OUTCOME_COLORS.successful },
              { label: 'Order cancelled', value: report.cancelled.current, color: OUTCOME_COLORS.cancelled },
              { label: 'Not interested', value: report.notInterested.current, color: OUTCOME_COLORS.notInterested },
            ]}
          />
        </section>

        <section className="bg-white rounded-2xl border border-[#E5E9F2] p-5 sm:p-6">
          <h2 className="font-semibold text-[#0D1526]">Enquiries by service</h2>
          <p className="mt-0.5 mb-5 text-xs text-[#6E7891]">What customers asked for</p>
          <RankedBars rows={report.byService} emptyText="No enquiries in this period." />
        </section>
        <section className="bg-white rounded-2xl border border-[#E5E9F2] p-5 sm:p-6">
          <h2 className="font-semibold text-[#0D1526]">Enquiries by source</h2>
          <p className="mt-0.5 mb-5 text-xs text-[#6E7891]">Where customers came from</p>
          <RankedBars rows={report.bySource} emptyText="No enquiries in this period." />
        </section>
      </div>

      {/* Enquiry list for the period */}
      <section className="bg-white rounded-2xl border border-[#E5E9F2] overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-[#E5E9F2]">
          <div>
            <h2 className="font-semibold text-[#0D1526]">Enquiries in this period</h2>
            <p className="mt-0.5 text-xs text-[#6E7891]">
              {report.enquiries.length} received · {report.label}
            </p>
          </div>
        </div>

        {report.enquiries.length === 0 ? (
          <div className="flex flex-col items-center text-center px-6 py-12">
            <div className="flex items-center justify-center w-11 h-11 rounded-full bg-[#F1F4F9] text-[#9AA3B8] mb-3">
              <Inbox size={20} />
            </div>
            <p className="text-sm font-medium text-[#0D1526]">No enquiries received in this period</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#FAFBFD] text-left text-xs font-semibold uppercase tracking-wider text-[#6E7891]">
                  <th scope="col" className="px-5 sm:px-6 py-3">Received</th>
                  <th scope="col" className="px-3 py-3">Customer</th>
                  <th scope="col" className="px-3 py-3 hidden md:table-cell">Service</th>
                  <th scope="col" className="px-3 py-3 hidden lg:table-cell">Source</th>
                  <th scope="col" className="px-3 py-3 pr-5 sm:pr-6">Now</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F6]">
                {report.enquiries.map((e) => (
                  <tr key={e.id} className="hover:bg-[#FAFBFD] transition-colors">
                    <td className="px-5 sm:px-6 py-3 whitespace-nowrap tabular-nums text-[#4B5570]">{e.receivedAt}</td>
                    <td className="px-3 py-3">
                      <Link href={`/admin/leads/${e.id}`} className="font-semibold text-[#0D1526] hover:underline">
                        {e.customerName}
                      </Link>
                      <div className="text-xs text-[#8A93A8] font-mono">{e.leadNumber}</div>
                    </td>
                    <td className="px-3 py-3 hidden md:table-cell text-[#4B5570]">{e.service || '—'}</td>
                    <td className="px-3 py-3 hidden lg:table-cell text-[#4B5570]">{e.source || '—'}</td>
                    <td className="px-3 py-3 pr-5 sm:pr-6">
                      <div className="font-medium text-[#0D1526]">{e.stageLabel}</div>
                      <div className="text-xs text-[#8A93A8]">{e.statusLabel}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
