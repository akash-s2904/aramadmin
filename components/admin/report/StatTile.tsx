import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  label: string
  value: number | null
  previous: number | null
  /** Text after the delta, e.g. "vs last week". */
  comparison: string
  /** Whether a rise is good news (false for cancellations). */
  upIsGood?: boolean
  suffix?: string
  /** Unit for the delta, e.g. "pts" for percentages. */
  deltaUnit?: string
}

export function StatTile({ label, value, previous, comparison, upIsGood = true, suffix = '', deltaUnit = '' }: Props) {
  const hasDelta = value !== null && previous !== null
  const delta = hasDelta ? (value as number) - (previous as number) : 0
  const good = delta === 0 ? null : (delta > 0) === upIsGood

  const Icon = delta > 0 ? ArrowUpRight : delta < 0 ? ArrowDownRight : Minus

  return (
    <div className="bg-white rounded-2xl border border-[#E5E9F2] p-5">
      <p className="text-sm text-[#6E7891]">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-[#0D1526]">
        {value === null ? '—' : value.toLocaleString('en-IN')}
        {value !== null && suffix && <span className="text-xl">{suffix}</span>}
      </p>
      {hasDelta ? (
        <p
          className={cn(
            'mt-2 inline-flex items-center gap-1 text-xs font-medium',
            good === null ? 'text-[#6E7891]' : good ? 'text-[#006300]' : 'text-[#b42318]'
          )}
        >
          <Icon size={14} aria-hidden="true" />
          {delta === 0
            ? `No change ${comparison}`
            : `${delta > 0 ? '+' : '−'}${Math.abs(delta).toLocaleString('en-IN')}${deltaUnit ? ` ${deltaUnit}` : ''} ${comparison}`}
        </p>
      ) : (
        <p className="mt-2 text-xs text-[#8A93A8]">Nothing to compare {comparison}</p>
      )}
    </div>
  )
}
