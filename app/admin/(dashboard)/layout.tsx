import { redirect } from 'next/navigation'
import { getCurrentAdmin, getStageCounts } from '@/actions/admin'
import { AdminSidebar } from '@/components/admin/AdminSidebar'

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Both share one cached session check, so run them side by side.
  const [admin, counts] = await Promise.all([getCurrentAdmin(), getStageCounts()])

  if (!admin) {
    redirect('/admin/login')
  }

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-[#F8F9FC]">
      {/* Sidebar (desktop) / top bar + menu (mobile) */}
      <AdminSidebar admin={admin} counts={counts} />

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <main
          id="admin-main"
          className="flex-1 overflow-y-auto overflow-x-hidden"
          aria-label="Admin dashboard content"
        >
          {children}
        </main>
      </div>
    </div>
  )
}
