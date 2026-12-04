import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { createServiceRoleClient } from '@/lib/supabase/admin'
import { getAdmins } from '@/actions/admin'
import { ManualLeadForm } from '@/components/admin/ManualLeadForm'

export const metadata: Metadata = { title: 'New Enquiry' }

export default async function NewLeadPage() {
  const adminClient = createServiceRoleClient()

  const [{ data: categories }, admins] = await Promise.all([
    adminClient
      .from('service_categories')
      .select('id, name')
      .eq('is_active', true)
      .order('sort_order'),
    getAdmins(),
  ])

  return (
    <div className="px-4 py-6 sm:p-8 max-w-4xl">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[#A89E8E] mb-5" aria-label="Breadcrumb">
        <Link href="/admin/enquiry" className="hover:text-[#0D1526] transition-colors">Enquiry</Link>
        <ChevronRight size={12} />
        <span className="text-[#0D1526] font-medium">New enquiry</span>
      </nav>

      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-[#0D1526] mb-1">New enquiry</h1>
        <p className="text-[#6B6254] text-sm">
          Add an enquiry received by phone, walk-in or referral. It will appear in the Enquiry list.
        </p>
      </div>

      <ManualLeadForm categories={categories || []} admins={admins as any} />
    </div>
  )
}
