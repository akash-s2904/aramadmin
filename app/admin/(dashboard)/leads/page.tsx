import { redirect } from 'next/navigation'

// The old all-leads table is replaced by the Enquiry / Sales / Closed lists.
export default function AdminLeadsPage() {
  redirect('/admin/enquiry')
}
