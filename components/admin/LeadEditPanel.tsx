'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Loader2, SlidersHorizontal } from 'lucide-react'
import { updateLead } from '@/actions/admin'
import { LEAD_STATUS_CONFIG, LEAD_PRIORITY_CONFIG } from '@/lib/utils'
import type { Lead } from '@/types'

interface Props {
  lead: Pick<Lead, 'id' | 'status' | 'priority' | 'assigned_to'>
  admins: { id: string; full_name: string }[]
}

export function LeadEditPanel({ lead, admins }: Props) {
  const [status, setStatus] = useState(lead.status)
  const [priority, setPriority] = useState(lead.priority)
  const [assignedTo, setAssignedTo] = useState(lead.assigned_to ?? '')
  const [isSaving, setIsSaving] = useState(false)
  const router = useRouter()

  const unchanged =
    status === lead.status && priority === lead.priority && assignedTo === (lead.assigned_to ?? '')

  const onSave = async () => {
    setIsSaving(true)
    try {
      const result = await updateLead(lead.id, {
        status,
        priority,
        assigned_to: assignedTo || null,
      })
      if (result.success) {
        toast.success('Lead updated successfully')
        router.refresh()
      } else {
        toast.error(result.error || 'Could not update the lead.')
      }
    } catch {
      toast.error('An unexpected error occurred.')
    } finally {
      setIsSaving(false)
    }
  }

  const selectClass =
    'w-full h-10 px-3 text-sm rounded-xl border border-[#E5E9F2] bg-white text-[#0D1526] outline-none focus:border-[#253969]/40 focus:ring-4 focus:ring-[#253969]/10 cursor-pointer'

  return (
    <div className="bg-white rounded-2xl border border-[#E5E9F2] p-5">
      <h2 className="font-semibold text-[#0D1526] text-sm mb-4 flex items-center gap-2">
        <SlidersHorizontal size={14} className="text-[#B8973E]" aria-hidden="true" />
        Pipeline Management
      </h2>

      <div className="space-y-4">
        <div>
          <label htmlFor={`status-${lead.id}`} className="text-xs text-[#A89E8E] uppercase tracking-wider block mb-1.5">
            Status
          </label>
          <select
            id={`status-${lead.id}`}
            value={status}
            onChange={(e) => setStatus(e.target.value as Lead['status'])}
            className={selectClass}
          >
            {Object.entries(LEAD_STATUS_CONFIG).map(([key, val]) => (
              <option key={key} value={key}>{val.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`priority-${lead.id}`} className="text-xs text-[#A89E8E] uppercase tracking-wider block mb-1.5">
            Priority
          </label>
          <select
            id={`priority-${lead.id}`}
            value={priority}
            onChange={(e) => setPriority(e.target.value as Lead['priority'])}
            className={selectClass}
          >
            {Object.entries(LEAD_PRIORITY_CONFIG).map(([key, val]) => (
              <option key={key} value={key}>{val.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`assigned-${lead.id}`} className="text-xs text-[#A89E8E] uppercase tracking-wider block mb-1.5">
            Assigned to
          </label>
          <select
            id={`assigned-${lead.id}`}
            value={assignedTo}
            onChange={(e) => setAssignedTo(e.target.value)}
            className={selectClass}
          >
            <option value="">Unassigned</option>
            {admins.map((a) => (
              <option key={a.id} value={a.id}>{a.full_name}</option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onSave}
          disabled={isSaving || unchanged}
          className="w-full flex items-center justify-center gap-2 h-10 rounded-xl bg-[#0D1526] text-white text-sm font-semibold hover:bg-[#1C2D4F] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSaving && <Loader2 size={14} className="animate-spin" />}
          {isSaving ? 'Saving…' : 'Save Changes'}
        </button>
      </div>
    </div>
  )
}
