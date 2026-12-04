'use client'

import { useEffect, useId, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  /** Anchor id — the section opens by itself when the URL ends with #id. */
  id: string
  icon: React.ReactNode
  title: string
  summary: string
  /** Rendered open by the server (e.g. from ?open=categories), so it works before any script runs. */
  defaultOpen?: boolean
  children: React.ReactNode
}

export function SettingsSection({ id, icon, title, summary, defaultOpen = false, children }: Props) {
  const [open, setOpen] = useState(defaultOpen)
  const panelId = useId()

  useEffect(() => {
    const openFromHash = () => {
      if (window.location.hash === `#${id}`) setOpen(true)
    }
    openFromHash()
    window.addEventListener('hashchange', openFromHash)
    return () => window.removeEventListener('hashchange', openFromHash)
  }, [id])

  return (
    <section id={id} className="bg-white rounded-2xl border border-[#E5E9F2] scroll-mt-6 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="w-full flex items-center gap-4 px-5 py-4 sm:px-6 text-left hover:bg-[#FAFBFD] transition-colors"
      >
        <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-[#EEF1F7] text-[#253969] shrink-0">
          {icon}
        </span>
        <span className="flex-1 min-w-0">
          <span className="block font-semibold text-[#0D1526]">{title}</span>
          <span className="block mt-0.5 text-sm text-[#6E7891]">{summary}</span>
        </span>
        <ChevronDown
          size={18}
          className={cn('text-[#6E7891] shrink-0 transition-transform duration-200', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div id={panelId} className="px-5 pb-6 pt-1 sm:px-6 border-t border-[#EEF1F6]">
          <div className="pt-5">{children}</div>
        </div>
      )}
    </section>
  )
}
