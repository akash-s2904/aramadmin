import Link from 'next/link'
import { SearchX } from 'lucide-react'

// Shown inside the admin layout (the sidebar stays) for a lead that no
// longer exists or a mistyped link.
export default function AdminNotFound() {
  return (
    <div className="px-4 py-16 sm:px-8 flex justify-center">
      <div className="max-w-md w-full bg-white rounded-2xl border border-[#E5E9F2] p-8 text-center">
        <div className="mx-auto flex items-center justify-center w-12 h-12 rounded-full bg-[#EEF1F7] text-[#253969] mb-4">
          <SearchX size={22} aria-hidden="true" />
        </div>
        <h1 className="text-lg font-semibold text-[#0D1526]">Not found</h1>
        <p className="mt-2 text-sm text-[#6E7891]">
          This lead or page doesn&apos;t exist. It may have been deleted, or the link is wrong.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/admin/enquiry"
            className="inline-flex items-center h-10 px-4 rounded-xl bg-[#0D1526] text-white text-sm font-semibold hover:bg-[#1C2D4F] transition-colors"
          >
            Go to Enquiry
          </Link>
          <Link
            href="/admin/dashboard"
            className="inline-flex items-center h-10 px-4 rounded-xl border border-[#E5E9F2] text-sm font-semibold text-[#0D1526] hover:bg-[#F8F9FC] transition-colors"
          >
            Dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}
