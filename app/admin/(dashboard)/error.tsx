'use client' // Error boundaries must be Client Components

import { useEffect } from 'react'
import Link from 'next/link'
import { AlertTriangle, RotateCcw } from 'lucide-react'

// Shown inside the admin layout (the sidebar stays) when a page fails to
// load — for example if Supabase cannot be reached for a moment.
export default function AdminError({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="px-4 py-16 sm:px-8 flex justify-center">
      <div className="max-w-md w-full bg-white rounded-2xl border border-[#E5E9F2] p-8 text-center">
        <div className="mx-auto flex items-center justify-center w-12 h-12 rounded-full bg-amber-50 text-amber-600 mb-4">
          <AlertTriangle size={22} aria-hidden="true" />
        </div>
        <h1 className="text-lg font-semibold text-[#0D1526]">This page didn&apos;t load</h1>
        <p className="mt-2 text-sm text-[#6E7891]">
          It may be a brief connection problem. Your data is safe — try again in a moment.
        </p>
        {error.digest && <p className="mt-2 text-xs text-[#9AA3B8]">Reference: {error.digest}</p>}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#0D1526] text-white text-sm font-semibold hover:bg-[#1C2D4F] transition-colors"
          >
            <RotateCcw size={15} />
            Try again
          </button>
          <Link
            href="/admin/dashboard"
            className="inline-flex items-center h-10 px-4 rounded-xl border border-[#E5E9F2] text-sm font-semibold text-[#0D1526] hover:bg-[#F8F9FC] transition-colors"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}
