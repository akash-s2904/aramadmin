'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Loader2, StickyNote } from 'lucide-react'
import { addLeadNote } from '@/actions/admin'
import { formatRelative } from '@/lib/utils'

interface NoteItem {
  id: string
  note: string
  created_at: string
  admins?: { full_name: string } | null
}

interface Props {
  leadId: string
  notes: NoteItem[]
}

export function LeadNotes({ leadId, notes }: Props) {
  const [noteText, setNoteText] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const router = useRouter()

  const onAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!noteText.trim()) return
    setIsSaving(true)
    try {
      const result = await addLeadNote(leadId, { note: noteText.trim() })
      if (result.success) {
        toast.success('Note added')
        setNoteText('')
        router.refresh()
      } else {
        toast.error(result.error || 'Could not add the note.')
      }
    } catch {
      toast.error('An unexpected error occurred.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-[#E5E9F2] p-5">
      <h2 className="font-semibold text-[#0D1526] text-sm mb-4 flex items-center gap-2">
        <StickyNote size={14} className="text-[#B8973E]" aria-hidden="true" />
        Notes ({notes.length})
      </h2>

      <form onSubmit={onAdd} className="mb-5">
        <label htmlFor={`note-${leadId}`} className="sr-only">
          Add a note
        </label>
        <textarea
          id={`note-${leadId}`}
          rows={3}
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          maxLength={2000}
          placeholder="Add a note about this lead…"
          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E5E9F2] bg-white text-[#0D1526] placeholder:text-[#9AA3B8] outline-none focus:border-[#253969]/40 focus:ring-4 focus:ring-[#253969]/10 resize-none"
        />
        <div className="mt-2 flex justify-end">
          <button
            type="submit"
            disabled={isSaving || !noteText.trim()}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-[#0D1526] text-white text-sm font-semibold hover:bg-[#1C2D4F] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving && <Loader2 size={14} className="animate-spin" />}
            Add Note
          </button>
        </div>
      </form>

      {notes.length === 0 ? (
        <p className="text-center py-4 text-sm text-[#A89E8E]">No notes yet. Add the first note above.</p>
      ) : (
        <ul className="space-y-3">
          {notes.map((n) => (
            <li key={n.id} className="p-3.5 rounded-xl bg-[#F8F9FC] border border-[#EEF1F6]">
              <p className="text-sm text-[#0D1526] whitespace-pre-wrap break-words">{n.note}</p>
              <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[#8A93A8]">
                {n.admins?.full_name && <span className="font-medium">{n.admins.full_name}</span>}
                <span>{formatRelative(n.created_at)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
