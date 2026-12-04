import type { Metadata } from 'next'
import { LeadStageList } from '@/components/admin/LeadStageList'

export const metadata: Metadata = { title: 'Enquiry' }

interface Props {
  searchParams: Promise<{ search?: string; page?: string }>
}

export default async function EnquiryPage({ searchParams }: Props) {
  const { search, page } = await searchParams
  return <LeadStageList stage="enquiry" search={search} page={Math.max(1, Number(page) || 1)} />
}
