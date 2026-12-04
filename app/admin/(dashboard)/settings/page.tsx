import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronRight, Tags, Users, ScrollText } from 'lucide-react'
import { getCurrentAdmin, getServiceCategoriesWithUsage, getAdminUsers, getLogs } from '@/actions/admin'
import { SettingsSection } from '@/components/admin/SettingsSection'
import { ServicesManager } from '@/components/admin/ServicesManager'
import { UsersManager } from '@/components/admin/UsersManager'
import { LogsViewer } from '@/components/admin/LogsViewer'

export const metadata: Metadata = { title: 'Settings' }

interface Props {
  searchParams: Promise<{ open?: string }>
}

export default async function AdminSettingsPage({ searchParams }: Props) {
  const { open } = await searchParams
  // getLogs() checks for a super admin itself and returns nothing to anyone
  // else, so it can load at the same time as everything else.
  const [currentAdmin, services, users, logPage] = await Promise.all([
    getCurrentAdmin(),
    getServiceCategoriesWithUsage(),
    getAdminUsers(),
    getLogs(),
  ])

  const isSuperAdmin = currentAdmin?.role === 'super_admin'
  const logs = isSuperAdmin && !logPage.forbidden ? logPage : null

  const shownServices = services.filter((s) => s.isActive).length
  const activeUsers = users.filter((u) => u.isActive).length

  return (
    <div className="px-4 py-6 sm:px-8 sm:py-8 max-w-4xl">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[#A89E8E] mb-5" aria-label="Breadcrumb">
        <Link href="/admin/dashboard" className="hover:text-[#0D1526] transition-colors">Home</Link>
        <ChevronRight size={12} />
        <span className="text-[#0D1526] font-medium">Settings</span>
      </nav>

      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-[#0D1526]">Settings</h1>
        <p className="mt-1 text-sm text-[#6E7891]">Manage the service categories and who can use this admin.</p>
      </div>

      <div className="flex flex-col gap-4">
        <SettingsSection
          id="categories"
          defaultOpen={open === 'categories'}
          icon={<Tags size={19} />}
          title="Categories"
          summary={`${services.length} service${services.length !== 1 ? 's' : ''} · ${shownServices} shown in the enquiry form`}
        >
          <p className="mb-5 text-xs text-[#6E7891]">
            These appear in the &ldquo;Service required&rdquo; list when adding an enquiry. Hide a service to remove it
            from the list without losing it from past orders.
          </p>
          <ServicesManager services={services} />
        </SettingsSection>

        <SettingsSection
          id="users"
          defaultOpen={open === 'users'}
          icon={<Users size={19} />}
          title="Users"
          summary={`${users.length} user${users.length !== 1 ? 's' : ''} · ${activeUsers} active`}
        >
          <UsersManager
            users={users}
            currentUserId={currentAdmin?.id ?? ''}
            canManage={isSuperAdmin}
          />
        </SettingsSection>

        {isSuperAdmin && logs && (
          <SettingsSection
            id="logs"
            defaultOpen={open === 'logs'}
            icon={<ScrollText size={19} />}
            title="Logs"
            summary="Who did what, and when · visible to super admins only"
          >
            <LogsViewer initial={logs} />
          </SettingsSection>
        )}
      </div>
    </div>
  )
}
