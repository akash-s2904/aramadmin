'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { ClipboardList, SlidersHorizontal, LogIn, Loader2, Info } from 'lucide-react'
import { getLogs } from '@/actions/admin'
import { LOG_FILTERS, type LogFilter, type LogItem, type LogKind, type LogPage } from '@/lib/logs'
import { cn } from '@/lib/utils'

const KIND: Record<LogKind, { icon: typeof LogIn; label: string }> = {
  lead: { icon: ClipboardList, label: 'Lead' },
  settings: { icon: SlidersHorizontal, label: 'Settings' },
  signin: { icon: LogIn, label: 'Sign-in' },
}

/** "23 Nov 2026, 10:05 AM" → ["23 Nov 2026", "10:05 AM"] */
function splitLabel(label: string) {
  const i = label.lastIndexOf(', ')
  return i === -1 ? [label, ''] : [label.slice(0, i), label.slice(i + 2)]
}

export function LogsViewer({ initial }: { initial: LogPage }) {
  const [filter, setFilter] = useState<LogFilter>('all')
  const [items, setItems] = useState<LogItem[]>(initial.items)
  const [hasMore, setHasMore] = useState(initial.hasMore)
  const [nextBefore, setNextBefore] = useState(initial.nextBefore)
  const [adminLogsReady, setAdminLogsReady] = useState(initial.adminLogsReady)
  const [isLoading, startLoading] = useTransition()
  const [loadingMore, setLoadingMore] = useState(false)

  const changeFilter = (next: LogFilter) => {
    if (next === filter) return
    setFilter(next)
    startLoading(async () => {
      const page = await getLogs({ filter: next })
      setItems(page.items)
      setHasMore(page.hasMore)
      setNextBefore(page.nextBefore)
      setAdminLogsReady(page.adminLogsReady)
    })
  }

  const loadMore = async () => {
    if (!nextBefore) return
    setLoadingMore(true)
    try {
      const page = await getLogs({ filter, before: nextBefore })
      setItems((prev) => [...prev, ...page.items.filter((i) => !prev.some((p) => p.id === i.id))])
      setHasMore(page.hasMore)
      setNextBefore(page.nextBefore)
    } catch {
      toast.error('Could not load more logs.')
    } finally {
      setLoadingMore(false)
    }
  }

  // Group by day for readability.
  const groups: { day: string; rows: LogItem[] }[] = []
  for (const item of items) {
    const [day] = splitLabel(item.atLabel)
    const last = groups[groups.length - 1]
    if (last && last.day === day) last.rows.push(item)
    else groups.push({ day, rows: [item] })
  }

  return (
    <div>
      {!adminLogsReady && (
        <div className="flex gap-3 mb-5 p-3.5 rounded-xl border border-amber-200 bg-amber-50 text-sm text-amber-900">
          <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p>
            Sign-ins and changes to categories and users are not being recorded yet. To turn this on, run the file{' '}
            <code className="font-mono text-xs bg-white/70 px-1 py-0.5 rounded">supabase/migrations/20261123_admin_logs.sql</code>{' '}
            once in Supabase → SQL Editor. Lead activity below is already recorded.
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-5" role="group" aria-label="Filter logs">
        {LOG_FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => changeFilter(f.key)}
            aria-pressed={filter === f.key}
            className={cn(
              'h-8 px-3 rounded-lg text-xs font-semibold border transition-colors',
              filter === f.key
                ? 'bg-[#0D1526] text-white border-[#0D1526]'
                : 'bg-white text-[#4B5570] border-[#E5E9F2] hover:bg-[#F8F9FC]'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className={cn('transition-opacity', isLoading && 'opacity-50')} aria-busy={isLoading}>
        {items.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#8A93A8] border border-dashed border-[#E5E9F2] rounded-xl">
            {filter === 'all' || filter === 'leads'
              ? 'Nothing has been recorded yet.'
              : adminLogsReady
                ? 'Nothing recorded for this filter yet.'
                : 'Turn on recording (see the note above) to see these entries.'}
          </p>
        ) : (
          <div className="flex flex-col gap-5">
            {groups.map((group) => (
              <section key={group.day}>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#6E7891]">{group.day}</h3>
                <ol className="divide-y divide-[#EEF1F6] border border-[#E5E9F2] rounded-xl overflow-hidden bg-white">
                  {group.rows.map((item) => {
                    const kind = KIND[item.kind]
                    const [, time] = splitLabel(item.atLabel)
                    return (
                      <li key={item.id} className="flex items-start gap-3 px-4 py-3">
                        <span
                          className="mt-0.5 flex items-center justify-center w-7 h-7 rounded-lg bg-[#EEF1F7] text-[#253969] shrink-0"
                          title={kind.label}
                        >
                          <kind.icon size={14} aria-hidden="true" />
                          <span className="sr-only">{kind.label}</span>
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-[#0D1526]">
                            <span className="font-semibold">{item.actor}</span>{' '}
                            <span className="text-[#4B5570]">{item.text.charAt(0).toLowerCase() + item.text.slice(1)}</span>
                          </p>
                          {item.lead && (
                            <Link
                              href={`/admin/leads/${item.lead.id}`}
                              className="mt-0.5 inline-block text-xs font-medium text-[#253969] hover:underline"
                            >
                              {item.lead.label}
                            </Link>
                          )}
                        </div>
                        <time dateTime={item.at} className="text-xs tabular-nums text-[#8A93A8] whitespace-nowrap">
                          {time}
                        </time>
                      </li>
                    )
                  })}
                </ol>
              </section>
            ))}
          </div>
        )}

        {hasMore && (
          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={loadMore}
              disabled={loadingMore}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-xl border border-[#E5E9F2] bg-white text-sm font-semibold text-[#0D1526] hover:bg-[#F8F9FC] transition-colors disabled:opacity-60"
            >
              {loadingMore && <Loader2 size={14} className="animate-spin" />}
              Load more
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
