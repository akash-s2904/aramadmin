'use client'

import { createContext, useContext, useTransition } from 'react'
import toast from 'react-hot-toast'
import { Check, Loader2, RotateCcw, ArrowRight, X } from 'lucide-react'
import { moveLead } from '@/actions/admin'
import { cn } from '@/lib/utils'
import type { Stage } from '@/lib/stages'
import type { LeadStatus } from '@/types'

interface Props {
  leadId: string
  customerName: string
  stage: Stage
  status: LeadStatus
  /** Called after a successful move (e.g. to close the quick-view panel). */
  onDone?: () => void
}

/**
 * Lets a list hide a row the moment its move button is clicked (optimistic),
 * and show it again if saving fails.
 */
export const OptimisticMoveContext = createContext<{
  hide: (leadId: string) => void
  restore: (leadId: string) => void
} | null>(null)

const SUCCESS_STATUSES: LeadStatus[] = ['CONVERTED', 'COMPLETED']

function useMove(leadId: string, onDone?: () => void) {
  const [isPending, startTransition] = useTransition()
  const optimistic = useContext(OptimisticMoveContext)

  const move = (status: LeadStatus, message: string) => {
    // Every move takes the lead out of the current list, so hide it now.
    optimistic?.hide(leadId)
    startTransition(async () => {
      try {
        const result = await moveLead(leadId, status)
        if (result.success) {
          toast.success(message)
          onDone?.()
        } else {
          optimistic?.restore(leadId)
          toast.error(result.error || 'Could not update. Please try again.')
        }
      } catch {
        optimistic?.restore(leadId)
        toast.error('Could not reach the server. Check your connection and try again.')
      }
    })
  }

  return { isPending, move }
}

/**
 * The round tick at the start of each row — the main "done with this step" action.
 * Enquiry → Sales, Sales → Closed (order successful). Closed rows show a filled tick.
 */
export function StageCheck({ leadId, customerName, stage, status }: Props) {
  const { isPending, move } = useMove(leadId)

  if (stage === 'closed') {
    const successful = SUCCESS_STATUSES.includes(status)
    const label = successful
      ? 'Order successful'
      : status === 'CANCELLED'
        ? 'Order cancelled'
        : 'Not interested'
    return (
      <span
        className={cn(
          'flex items-center justify-center w-7 h-7 rounded-full shrink-0',
          successful ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'
        )}
        aria-label={label}
        title={label}
      >
        {successful ? <Check size={15} strokeWidth={3} /> : <X size={14} strokeWidth={3} />}
      </span>
    )
  }

  const next =
    stage === 'enquiry'
      ? { status: 'QUALIFIED' as LeadStatus, label: `Move ${customerName} to Sales`, message: `${customerName} moved to Sales` }
      : { status: 'CONVERTED' as LeadStatus, label: `Mark ${customerName} as order successful`, message: `${customerName}: order successful` }

  return (
    <button
      type="button"
      onClick={() => move(next.status, next.message)}
      disabled={isPending}
      className="group flex items-center justify-center w-7 h-7 rounded-full border-2 border-[#C9D2E3] text-transparent hover:border-emerald-500 hover:text-emerald-500 hover:bg-emerald-50 transition-colors shrink-0 disabled:opacity-60"
      aria-label={next.label}
      title={next.label}
    >
      {isPending ? (
        <Loader2 size={14} className="animate-spin text-[#6E7891]" />
      ) : (
        <Check size={15} strokeWidth={3} />
      )}
    </button>
  )
}

/** The text buttons on the right of each row. */
export function StageButtons({ leadId, customerName, stage, onDone }: Props) {
  const { isPending, move } = useMove(leadId, onDone)

  const base =
    'inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed'

  if (stage === 'enquiry') {
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={isPending}
          onClick={() => move('QUALIFIED', `${customerName} moved to Sales`)}
          className={cn(base, 'bg-[#0D1526] text-white hover:bg-[#1C2D4F]')}
        >
          {isPending ? <Loader2 size={13} className="animate-spin" /> : <ArrowRight size={13} />}
          Move to Sales
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => move('LOST', `${customerName} closed as not interested`)}
          className={cn(base, 'text-[#6E7891] hover:bg-slate-100')}
        >
          Not interested
        </button>
      </div>
    )
  }

  if (stage === 'sales') {
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={isPending}
          onClick={() => move('CONVERTED', `${customerName}: order successful`)}
          className={cn(base, 'bg-emerald-600 text-white hover:bg-emerald-700')}
        >
          {isPending ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
          Order successful
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => move('CANCELLED', `${customerName}: order cancelled`)}
          className={cn(base, 'text-red-600 hover:bg-red-50')}
        >
          Order cancelled
        </button>
      </div>
    )
  }

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => move('FOLLOW_UP', `${customerName} reopened in Sales`)}
      className={cn(base, 'text-[#253969] border border-[#E5E9F2] hover:bg-[#F8F9FC]')}
    >
      {isPending ? <Loader2 size={13} className="animate-spin" /> : <RotateCcw size={13} />}
      Reopen
    </button>
  )
}
