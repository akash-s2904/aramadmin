import type { Metadata } from 'next'
import { LeadStageList } from '@/components/admin/LeadStageList'

export const metadata: Metadata = { title: 'Closed' }

interface Props {
  searchParams: Promise<{ search?: string; page?: string }>
}

export default async function ClosedPage({ searchParams }: Props) {
  const { search, page } = await searchParams
  return <LeadStageList stage="closed" search={search} page={Math.max(1, Number(page) || 1)} />
}
