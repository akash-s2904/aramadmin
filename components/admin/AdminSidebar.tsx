'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Inbox, Handshake, CircleCheckBig, Settings, LogOut, Plus, LayoutDashboard, Menu, X } from 'lucide-react'
import { adminLogout } from '@/actions/admin'
import { BrandLogo } from '@/components/admin/BrandLogo'
import { STAGES, type Stage, type StageCounts } from '@/lib/stages'
import { cn } from '@/lib/utils'
import type { Admin } from '@/types'

interface Props {
  admin: Admin
  counts: StageCounts
}

const stageNav: { stage: Stage; icon: typeof Inbox }[] = [
  { stage: 'enquiry', icon: Inbox },
  { stage: 'sales', icon: Handshake },
  { stage: 'closed', icon: CircleCheckBig },
]

/**
 * Desktop (≥1024px): a fixed sidebar on the left.
 * Phones & tablets: a top bar with a menu button that slides the same
 * navigation in from the left.
 */
export function AdminSidebar({ admin, counts }: Props) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  // Close the mobile menu after navigating.
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  // Esc closes it; lock page scroll while it is open.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        menuButtonRef.current?.focus()
      }
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const activeStage = stageNav.find(({ stage }) => pathname.startsWith(STAGES[stage].href))
  const currentTitle = pathname.startsWith('/admin/dashboard')
    ? 'Dashboard'
    : pathname.startsWith('/admin/settings')
      ? 'Settings'
      : activeStage
        ? STAGES[activeStage.stage].label
        : null

  return (
    <>
      {/* Mobile top bar */}
      <header className="lg:hidden sticky top-0 z-40 flex items-center gap-3 h-14 px-4 bg-[#0D1526] text-white">
        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center justify-center w-10 h-10 -ml-2 rounded-xl hover:bg-white/10 transition-colors"
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="mobile-nav"
        >
          <Menu size={20} />
        </button>
        <BrandLogo variant="dark" />
        {currentTitle && (
          <span className="ml-auto text-sm font-semibold text-white/70 truncate">{currentTitle}</span>
        )}
      </header>

      {/* Desktop sidebar */}
      <aside
        className="hidden lg:flex sticky top-0 flex-col w-[260px] h-screen bg-[#0D1526] border-r border-white/10 shrink-0"
        aria-label="Admin navigation"
      >
        <div className="flex items-center h-16 px-5 border-b border-white/10">
          <BrandLogo variant="dark" />
        </div>
        <NavContent admin={admin} counts={counts} pathname={pathname} />
      </aside>

      {/* Mobile slide-out menu */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50" id="mobile-nav">
          <div
            className="absolute inset-0 bg-black/50 motion-safe:animate-[fade-in_150ms_ease-out]"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="absolute left-0 top-0 flex flex-col w-[280px] max-w-[85vw] h-full bg-[#0D1526] shadow-2xl motion-safe:animate-[slide-in-left_200ms_cubic-bezier(0.16,1,0.3,1)]"
            aria-label="Admin navigation"
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between h-14 px-4 border-b border-white/10">
              <BrandLogo variant="dark" />
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  menuButtonRef.current?.focus()
                }}
                className="flex items-center justify-center w-10 h-10 -mr-2 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Close menu"
                autoFocus
              >
                <X size={20} />
              </button>
            </div>
            <NavContent admin={admin} counts={counts} pathname={pathname} />
          </aside>
        </div>
      )}
    </>
  )
}

function NavContent({ admin, counts, pathname }: Props & { pathname: string }) {
  const linkClass = (active: boolean) =>
    cn(
      'flex items-center gap-3 h-11 px-3 rounded-xl text-sm transition-colors',
      active ? 'bg-white/10 text-white font-semibold' : 'text-white/60 hover:text-white hover:bg-white/5'
    )

  return (
    <>
      {/* Primary action */}
      <div className="px-4 pt-5">
        <Link
          href="/admin/leads/new"
          className="flex items-center justify-center gap-2 h-10 rounded-xl bg-white text-[#0D1526] text-sm font-semibold hover:bg-white/90 transition-colors"
        >
          <Plus size={16} />
          New enquiry
        </Link>
      </div>

      {/* Dashboard + stages */}
      <nav className="flex-1 overflow-y-auto px-3 pt-6" aria-label="Main navigation">
        <Link
          href="/admin/dashboard"
          className={cn(linkClass(pathname.startsWith('/admin/dashboard')), 'mb-5')}
          aria-current={pathname.startsWith('/admin/dashboard') ? 'page' : undefined}
        >
          <LayoutDashboard size={17} aria-hidden="true" />
          Dashboard
        </Link>

        <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/35">Work list</p>
        <ul className="flex flex-col gap-1">
          {stageNav.map(({ stage, icon: Icon }) => {
            const config = STAGES[stage]
            const active = pathname.startsWith(config.href)
            return (
              <li key={stage}>
                <Link href={config.href} className={linkClass(active)} aria-current={active ? 'page' : undefined}>
                  <Icon size={17} aria-hidden="true" />
                  <span className="flex-1">{config.label}</span>
                  <span
                    className={cn(
                      'min-w-6 h-6 px-2 inline-flex items-center justify-center rounded-full text-xs font-semibold tabular-nums',
                      active ? 'bg-white text-[#0D1526]' : 'bg-white/10 text-white/70'
                    )}
                    aria-label={`${counts[stage]} ${config.label.toLowerCase()}`}
                  >
                    {counts[stage]}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Footer: settings, user, sign out */}
      <div className="px-3 py-4 border-t border-white/10 flex flex-col gap-1">
        <Link
          href="/admin/settings"
          className={linkClass(pathname.startsWith('/admin/settings'))}
          aria-current={pathname.startsWith('/admin/settings') ? 'page' : undefined}
        >
          <Settings size={17} aria-hidden="true" />
          Settings
        </Link>

        <div className="flex items-center gap-3 px-3 py-3">
          <div className="w-8 h-8 rounded-full bg-[#253969] flex items-center justify-center text-white text-xs font-semibold shrink-0">
            {admin.full_name?.charAt(0).toUpperCase() || 'A'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-white text-sm font-medium truncate">{admin.full_name}</div>
            <div className="text-white/40 text-xs truncate capitalize">{admin.role?.replace('_', ' ')}</div>
          </div>
        </div>

        <button type="button" onClick={() => adminLogout()} className={cn(linkClass(false), 'w-full')}>
          <LogOut size={17} aria-hidden="true" />
          Sign out
        </button>
      </div>
    </>
  )
}
