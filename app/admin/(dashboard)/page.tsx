import { redirect } from 'next/navigation'

// /admin opens the Dashboard (daily / weekly / monthly report).
export default function AdminHomePage() {
  redirect('/admin/dashboard')
}
