'use server'

import { createClient } from '@/lib/supabase/server'
import { createServiceRoleClient } from '@/lib/supabase/admin'
import { leadUpdateSchema, leadNoteSchema, serviceSchema, categorySchema, serviceAreaSchema } from '@/lib/validations'
import type { ActionResult, LeadFilters, DashboardStats, Lead, LeadStatus } from '@/types'
import { redirect, unstable_rethrow } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { cache } from 'react'
import { STAGES, STAGE_ORDER, stageOfStatus, type StageCounts } from '@/lib/stages'
import { getReportRange, formatIST, toAnchorString, type ReportData } from '@/lib/report'
import { LEAD_STATUS_CONFIG, LEAD_PRIORITY_CONFIG, SOURCE_LABELS } from '@/lib/utils'
import { isLogFilter, SIGN_IN_ACTIONS, describeLeadActivity, type LogItem, type LogPage } from '@/lib/logs'
import { cleanSearch } from '@/lib/text'

// ============================================================
// HELPER — Verify Admin Session
// Cached per request with React cache(): the layout, the sidebar counts
// and the page all share ONE identity check and ONE admins lookup
// instead of repeating both network round trips for each of them.
// getClaims() verifies the session JWT locally when the project uses
// asymmetric signing keys, and falls back to asking Supabase Auth otherwise.
// ============================================================
/** One Supabase client per request (no network call to create it). */
const getRequestClient = cache(async () => createClient())

const getAdminSession = cache(async () => {
  const supabase = await getRequestClient()
  const { data, error } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  if (error || !userId) return null

  // Use the standard authenticated client to enforce RLS
  const { data: admin } = await supabase
    .from('admins')
    .select('*')
    .eq('id', userId)
    .eq('is_active', true)
    .maybeSingle()

  if (!admin) return null
  return { admin, supabase }
})

async function requireAdmin() {
  const session = await getAdminSession()
  if (!session) redirect('/admin/login')
  return session
}

/**
 * For read-only queries: start the query at the same time as the admin
 * check instead of after it, saving one full round trip to Supabase.
 * Safe because the database's RLS policies already restrict these tables
 * to admins, and nothing is returned unless the admin check passes.
 */
async function readAsAdmin<T>(query: PromiseLike<T>): Promise<T> {
  const [session, result] = await Promise.all([getAdminSession(), query])
  if (!session) redirect('/admin/login')
  return result
}

/**
 * Writes one row to admin_logs (sign-ins, settings and user changes).
 * Never throws: if the table has not been created yet, logging is skipped.
 */
async function logAdminEvent(
  adminId: string | null,
  action: string,
  description: string,
  metadata: Record<string, unknown> = {}
) {
  try {
    const adminClient = createServiceRoleClient()
    await adminClient.from('admin_logs').insert({ admin_id: adminId, action, description, metadata })
  } catch {
    // Logging must never break the action itself.
  }
}


// ============================================================
// ADMIN LOGIN
// ============================================================
export async function adminLogin(
  email: string,
  password: string
): Promise<ActionResult> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      return { success: false, error: 'Invalid email or password.' }
    }

    if (data.user) await logAdminEvent(data.user.id, 'SIGN_IN', 'Signed in')
    return { success: true }
  } catch (err) {
    console.error('adminLogin error:', err)
    return { success: false, error: 'Login failed. Please try again.' }
  }
}

// ============================================================
// ADMIN LOGOUT
// ============================================================
export async function adminLogout(): Promise<ActionResult> {
  const session = await getAdminSession()
  if (session) await logAdminEvent(session.admin.id, 'SIGN_OUT', 'Signed out')
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/admin/login')
}

// ============================================================
// GET DASHBOARD STATS
// ============================================================
export async function getDashboardStats(): Promise<DashboardStats> {
  try {
    const { supabase } = await requireAdmin()

    const { data, error } = await supabase
      .from('leads')
      .select('status')

    if (error || !data) {
      return {
        total: 0, new: 0, contacted: 0, qualified: 0,
        site_visit: 0, quotation: 0, follow_up: 0, converted: 0, completed: 0, lost: 0, cancelled: 0,
      }
    }

    const counts = data.reduce((acc, lead) => {
      acc.total++
      switch (lead.status) {
        case 'NEW': acc.new++; break
        case 'CONTACTED': acc.contacted++; break
        case 'QUALIFIED': acc.qualified++; break
        case 'SITE_VISIT': acc.site_visit++; break
        case 'QUOTATION': acc.quotation++; break
        case 'FOLLOW_UP': acc.follow_up++; break
        case 'CONVERTED': acc.converted++; break
        case 'COMPLETED': acc.completed++; break
        case 'LOST': acc.lost++; break
        case 'CANCELLED': acc.cancelled++; break
      }
      return acc
    }, {
      total: 0, new: 0, contacted: 0, qualified: 0,
      site_visit: 0, quotation: 0, follow_up: 0, converted: 0, completed: 0, lost: 0, cancelled: 0,
    } as DashboardStats)

    return counts
  } catch {
    return {
      total: 0, new: 0, contacted: 0, qualified: 0,
      site_visit: 0, quotation: 0, follow_up: 0, converted: 0, completed: 0, lost: 0, cancelled: 0,
    }
  }
}

// ============================================================
// GET LEADS (with filters, pagination)
// ============================================================
export async function getLeads(filters: LeadFilters = {}) {
  try {
    const supabase = await getRequestClient()
    const {
      search, status, statuses, priority, service_category_id, service_id,
      assigned_to, source, date_from, date_to,
      page = 1, page_size = 20,
    } = filters

    let query = supabase
      .from('leads')
      .select(`
        *,
        service_categories(id, name, slug),
        services(id, name, slug),
        admins(id, full_name, email)
      `, { count: 'exact' })

    const term = search ? cleanSearch(search) : ''
    if (term) {
      query = query.or(
        `customer_name.ilike.%${term}%,phone.ilike.%${term}%,email.ilike.%${term}%,lead_number.ilike.%${term}%`
      )
    }
    if (status) query = query.eq('status', status)
    if (statuses && statuses.length > 0) query = query.in('status', statuses)
    if (priority) query = query.eq('priority', priority)
    if (service_category_id) query = query.eq('service_category_id', service_category_id)
    if (service_id) query = query.eq('service_id', service_id)
    if (assigned_to) query = query.eq('assigned_to', assigned_to)
    if (source) query = query.eq('source', source)
    if (date_from) query = query.gte('created_at', date_from)
    if (date_to) query = query.lte('created_at', date_to)

    const from = (page - 1) * page_size
    const to = from + page_size - 1

    query = query
      .order('created_at', { ascending: false })
      .range(from, to)

    const { data, error, count } = await readAsAdmin(query)

    if (error) {
      console.error('getLeads error:', error)
      return { leads: [], total: 0 }
    }

    return { leads: data || [], total: count || 0 }
  } catch (err) {
    unstable_rethrow(err)
    return { leads: [], total: 0 }
  }
}

// ============================================================
// GET SINGLE LEAD
// ============================================================
export async function getLead(id: string) {
  try {
    const supabase = await getRequestClient()

    const { data, error } = await readAsAdmin(supabase
      .from('leads')
      .select(`
        *,
        service_categories(id, name, slug),
        services(id, name, slug),
        admins(id, full_name, email)
      `)
      .eq('id', id)
      .single())

    if (error || !data) return null
    return data
  } catch (err) {
    unstable_rethrow(err)
    return null
  }
}

// ============================================================
// GET LEAD ACTIVITIES
// ============================================================
export async function getLeadActivities(leadId: string) {
  try {
    const supabase = await getRequestClient()

    const { data, error } = await readAsAdmin(supabase
      .from('lead_activities')
      .select(`
        *,
        admins(id, full_name)
      `)
      .eq('lead_id', leadId)
      .order('created_at', { ascending: false }))

    if (error) return []
    return data || []
  } catch (err) {
    unstable_rethrow(err)
    return []
  }
}

// ============================================================
// GET LEAD NOTES
// ============================================================
export async function getLeadNotes(leadId: string) {
  try {
    const supabase = await getRequestClient()

    const { data, error } = await readAsAdmin(supabase
      .from('lead_notes')
      .select(`
        *,
        admins(id, full_name)
      `)
      .eq('lead_id', leadId)
      .order('created_at', { ascending: false }))

    if (error) return []
    return data || []
  } catch (err) {
    unstable_rethrow(err)
    return []
  }
}

// ============================================================
// GET LEAD ATTACHMENTS
// ============================================================
export async function getLeadAttachments(leadId: string) {
  try {
    const supabase = await getRequestClient()

    const { data, error } = await readAsAdmin(supabase
      .from('lead_attachments')
      .select('*')
      .eq('lead_id', leadId)
      .order('created_at', { ascending: false }))

    if (error) return []
    return data || []
  } catch (err) {
    unstable_rethrow(err)
    return []
  }
}

// ============================================================
// GET SIGNED URL FOR ATTACHMENT
// ============================================================
export async function getAttachmentSignedUrl(filePath: string): Promise<string | null> {
  try {
    const { supabase } = await requireAdmin()

    const { data, error } = await supabase.storage
      .from('lead-attachments')
      .createSignedUrl(filePath, 3600) // 1 hour expiry

    if (error || !data) return null
    return data.signedUrl
  } catch {
    return null
  }
}

// ============================================================
// UPDATE LEAD
// ============================================================
export async function updateLead(
  leadId: string,
  formData: unknown
): Promise<ActionResult> {
  try {
    const parsed = leadUpdateSchema.safeParse(formData)
    if (!parsed.success) {
      return { success: false, error: 'Invalid data provided.' }
    }

    const data = parsed.data

    // Read the current lead (for the history entry) at the same time as the
    // admin check — RLS restricts leads to admins, and nothing is written
    // until requireAdmin() has passed.
    const supabase = await getRequestClient()
    const [{ admin }, { data: currentLead }] = await Promise.all([
      requireAdmin(),
      supabase.from('leads').select('status, priority, assigned_to').eq('id', leadId).maybeSingle(),
    ])

    if (!currentLead) {
      return { success: false, error: 'Lead not found.' }
    }

    const { error } = await supabase
      .from('leads')
      .update(data)
      .eq('id', leadId)

    if (error) {
      console.error('updateLead error:', error)
      return { success: false, error: 'Could not update lead.' }
    }

    // Record activities for important changes
    const activities = []

    if (data.status && data.status !== currentLead.status) {
      activities.push({
        lead_id: leadId,
        admin_id: admin.id,
        activity_type: 'STATUS_CHANGED' as const,
        description: `Status changed from ${currentLead.status} to ${data.status}`,
        metadata: { from: currentLead.status, to: data.status },
      })
    }

    if (data.priority && data.priority !== currentLead.priority) {
      activities.push({
        lead_id: leadId,
        admin_id: admin.id,
        activity_type: 'PRIORITY_CHANGED' as const,
        description: `Priority changed to ${data.priority}`,
        metadata: { from: currentLead.priority, to: data.priority },
      })
    }

    if ('assigned_to' in data && data.assigned_to !== currentLead.assigned_to) {
      activities.push({
        lead_id: leadId,
        admin_id: admin.id,
        activity_type: 'ASSIGNED' as const,
        description: `Lead reassigned`,
        metadata: { from: currentLead.assigned_to, to: data.assigned_to },
      })
    }

    if (activities.length > 0) {
      await supabase.from('lead_activities').insert(activities)
    }

    return { success: true }
  } catch (err) {
    console.error('updateLead error:', err)
    return { success: false, error: 'Update failed.' }
  }
}

// ============================================================
// STAGE COUNTS (Enquiry / Sales / Closed)
// ============================================================
export async function getStageCounts(): Promise<StageCounts> {
  const counts: StageCounts = { enquiry: 0, sales: 0, closed: 0 }
  try {
    const supabase = await getRequestClient()
    const { data, error } = await readAsAdmin(supabase.from('leads').select('status'))
    if (error || !data) return counts

    for (const row of data as { status: LeadStatus }[]) {
      const stage = STAGE_ORDER.find((key) => STAGES[key].statuses.includes(row.status))
      if (stage) counts[stage] += 1
    }
    return counts
  } catch (err) {
    unstable_rethrow(err)
    return counts
  }
}

// ============================================================
// MOVE LEAD (to-do style actions: Move to Sales, Order successful, Order cancelled, Reopen)
// ============================================================
export async function moveLead(leadId: string, status: LeadStatus): Promise<ActionResult> {
  const result = await updateLead(leadId, { status })
  if (result.success) {
    // Refresh every admin page so the lists and sidebar counts update.
    revalidatePath('/admin', 'layout')
  }
  return result
}

// ============================================================
// ADD LEAD NOTE
// ============================================================
export async function addLeadNote(
  leadId: string,
  formData: unknown
): Promise<ActionResult> {
  try {
    const { admin, supabase } = await requireAdmin()

    const parsed = leadNoteSchema.safeParse(formData)
    if (!parsed.success) {
      return { success: false, error: 'Invalid note.' }
    }

    const { error: noteError } = await supabase.from('lead_notes').insert({
      lead_id: leadId,
      admin_id: admin.id,
      note: parsed.data.note,
    })

    if (noteError) {
      return { success: false, error: 'Could not save note.' }
    }

    // Record activity
    await supabase.from('lead_activities').insert({
      lead_id: leadId,
      admin_id: admin.id,
      activity_type: 'ADMIN_NOTE',
      description: `Note added by ${admin.full_name}`,
      metadata: { preview: parsed.data.note.slice(0, 100) },
    })

    return { success: true }
  } catch {
    return { success: false, error: 'Could not save note.' }
  }
}

// ============================================================
// GET ALL ADMINS (for assignment)
// ============================================================
export async function getAdmins() {
  try {
    const supabase = await getRequestClient()
    const { data, error } = await readAsAdmin(
      supabase
        .from('admins')
        .select('id, full_name, email, role')
        .eq('is_active', true)
        .order('full_name', { ascending: true })
    )

    if (error) return []
    return data || []
  } catch (err) {
    unstable_rethrow(err)
    return []
  }
}

// ============================================================
// GET ALL SERVICES (Admin)
// ============================================================
export async function getAdminServices() {
  try {
    const { supabase } = await requireAdmin()
    const { data, error } = await supabase
      .from('services')
      .select(`*, service_categories(id, name)`)
      .order('sort_order', { ascending: true })

    if (error) return []
    return data || []
  } catch {
    return []
  }
}

// ============================================================
// GET ALL CATEGORIES (Admin)
// ============================================================
export async function getAdminCategories() {
  try {
    const { supabase } = await requireAdmin()
    const { data, error } = await supabase
      .from('service_categories')
      .select('*')
      .order('sort_order', { ascending: true })

    if (error) return []
    return data || []
  } catch {
    return []
  }
}

// ============================================================
// CREATE / UPDATE SERVICE
// ============================================================
export async function upsertService(
  formData: unknown,
  serviceId?: string
): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase } = await requireAdmin()

    const parsed = serviceSchema.safeParse(formData)
    if (!parsed.success) {
      const fieldErrors: Record<string, string[]> = {}
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as string
        if (!fieldErrors[field]) fieldErrors[field] = []
        fieldErrors[field].push(issue.message)
      }
      return { success: false, error: 'Validation failed', fieldErrors }
    }

    if (serviceId) {
      const { error } = await supabase
        .from('services')
        .update(parsed.data)
        .eq('id', serviceId)

      if (error) return { success: false, error: 'Could not update service.' }
      return { success: true, data: { id: serviceId } }
    } else {
      const { data, error } = await supabase
        .from('services')
        .insert(parsed.data)
        .select('id')
        .single()

      if (error || !data) return { success: false, error: 'Could not create service.' }
      return { success: true, data: { id: data.id } }
    }
  } catch {
    return { success: false, error: 'Operation failed.' }
  }
}

// ============================================================
// CREATE / UPDATE CATEGORY
// ============================================================
export async function upsertCategory(
  formData: unknown,
  categoryId?: string
): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase } = await requireAdmin()

    const parsed = categorySchema.safeParse(formData)
    if (!parsed.success) {
      return { success: false, error: 'Validation failed.' }
    }

    if (categoryId) {
      const { error } = await supabase
        .from('service_categories')
        .update(parsed.data)
        .eq('id', categoryId)

      if (error) return { success: false, error: 'Could not update category.' }
      return { success: true, data: { id: categoryId } }
    } else {
      const { data, error } = await supabase
        .from('service_categories')
        .insert(parsed.data)
        .select('id')
        .single()

      if (error || !data) return { success: false, error: 'Could not create category.' }
      return { success: true, data: { id: data.id } }
    }
  } catch {
    return { success: false, error: 'Operation failed.' }
  }
}

// ============================================================
// DASHBOARD REPORT (daily / weekly / monthly)
// "Received" counts leads created in the period. Outcomes count the
// status changes recorded in lead_activities during the period, using
// each lead's last change in the period so a lead is counted once.
// ============================================================
const SUCCESS_STATUSES: LeadStatus[] = ['CONVERTED', 'COMPLETED']

function emptyReport(range: ReturnType<typeof getReportRange>): ReportData {
  const zero = () => ({ current: 0, previous: 0 })
  return {
    period: range.period,
    anchor: toAnchorString(range.anchor),
    label: range.label,
    isCurrent: range.isCurrent,
    prevAnchor: range.prevAnchor,
    nextAnchor: range.nextAnchor,
    received: zero(),
    movedToSales: zero(),
    successful: zero(),
    cancelled: zero(),
    notInterested: zero(),
    conversion: { current: null, previous: null },
    byService: [],
    bySource: [],
    enquiries: [],
  }
}

function rankCounts(counts: Map<string, number>, limit: number) {
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  if (sorted.length <= limit) return sorted.map(([name, value]) => ({ name, value }))
  const top = sorted.slice(0, limit - 1).map(([name, value]) => ({ name, value }))
  const other = sorted.slice(limit - 1).reduce((sum, [, value]) => sum + value, 0)
  return [...top, { name: 'Other', value: other }]
}

export async function getReport(periodInput: unknown, anchorInput: unknown): Promise<ReportData> {
  const range = getReportRange(periodInput, anchorInput)
  const report = emptyReport(range)

  try {
    const supabase = await getRequestClient()
    const fromIso = range.prevStart.toISOString()
    const toIso = range.end.toISOString()
    const startMs = range.start.getTime()

    const [leadsRes, activityRes] = await readAsAdmin(Promise.all([
      supabase
        .from('leads')
        .select('id, lead_number, customer_name, phone, location, status, source, created_at, service_categories(name), services(name)')
        .gte('created_at', fromIso)
        .lt('created_at', toIso)
        .order('created_at', { ascending: false }),
      supabase
        .from('lead_activities')
        .select('lead_id, metadata, created_at')
        .eq('activity_type', 'STATUS_CHANGED')
        .gte('created_at', fromIso)
        .lt('created_at', toIso)
        .order('created_at', { ascending: true }),
    ]))

    if (leadsRes.error) console.error('getReport leads error:', leadsRes.error)
    if (activityRes.error) console.error('getReport activity error:', activityRes.error)

    // ---- Received: count, by service, by source, list ----
    const services = new Map<string, number>()
    const sources = new Map<string, number>()

    for (const lead of (leadsRes.data || []) as any[]) {
      if (new Date(lead.created_at).getTime() < startMs) {
        report.received.previous++
        continue
      }
      report.received.current++

      const serviceName: string | null = lead.services?.name || lead.service_categories?.name || null
      const service = serviceName || 'Not specified'
      services.set(service, (services.get(service) || 0) + 1)

      const sourceName: string | null = SOURCE_LABELS[lead.source] || null
      const source = sourceName || 'Other'
      sources.set(source, (sources.get(source) || 0) + 1)

      const status = lead.status as LeadStatus
      report.enquiries.push({
        id: lead.id,
        leadNumber: lead.lead_number,
        customerName: lead.customer_name,
        phone: lead.phone,
        location: lead.location || null,
        service: serviceName,
        source: sourceName,
        statusLabel: LEAD_STATUS_CONFIG[status]?.label || status,
        stageLabel: STAGES[stageOfStatus(status)].label,
        receivedAt: formatIST(lead.created_at),
      })
    }

    report.byService = rankCounts(services, 6)
    report.bySource = rankCounts(sources, 6)

    // ---- Outcomes from recorded status changes ----
    const salesStatuses = STAGES.sales.statuses
    const movedCur = new Set<string>()
    const movedPrev = new Set<string>()
    const lastCur = new Map<string, LeadStatus>()
    const lastPrev = new Map<string, LeadStatus>()

    for (const act of (activityRes.data || []) as any[]) {
      const from = act.metadata?.from as LeadStatus | undefined
      const to = act.metadata?.to as LeadStatus | undefined
      if (!to) continue
      const inCurrent = new Date(act.created_at).getTime() >= startMs
      // Entered Sales from outside it: from Enquiry, or reopened from Closed.
      if (salesStatuses.includes(to) && !(from && salesStatuses.includes(from))) {
        if (inCurrent) movedCur.add(act.lead_id)
        else movedPrev.add(act.lead_id)
      }
      // Rows are in time order, so the last write is the lead's final status in the period.
      if (inCurrent) lastCur.set(act.lead_id, to)
      else lastPrev.set(act.lead_id, to)
    }

    report.movedToSales = { current: movedCur.size, previous: movedPrev.size }

    const tally = (last: Map<string, LeadStatus>) => {
      let successful = 0
      let cancelled = 0
      let notInterested = 0
      for (const to of last.values()) {
        if (SUCCESS_STATUSES.includes(to)) successful++
        else if (to === 'CANCELLED') cancelled++
        else if (to === 'LOST') notInterested++
      }
      const closed = successful + cancelled + notInterested
      return { successful, cancelled, notInterested, rate: closed > 0 ? Math.round((successful / closed) * 100) : null }
    }

    const cur = tally(lastCur)
    const prev = tally(lastPrev)
    report.successful = { current: cur.successful, previous: prev.successful }
    report.cancelled = { current: cur.cancelled, previous: prev.cancelled }
    report.notInterested = { current: cur.notInterested, previous: prev.notInterested }
    report.conversion = { current: cur.rate, previous: prev.rate }

    return report
  } catch (err) {
    unstable_rethrow(err)
    console.error('getReport error:', err)
    return report
  }
}

// ============================================================
// USERS (admin accounts, managed from Settings)
// Only super admins can add or deactivate users. A new user gets a
// Supabase Auth login plus a row in the admins table.
// ============================================================
const ASSIGNABLE_ROLES = ['admin', 'super_admin'] as const
type AssignableRole = (typeof ASSIGNABLE_ROLES)[number]

export interface AdminUserRow {
  id: string
  fullName: string
  email: string
  role: string
  isActive: boolean
  createdAt: string
}

export async function getAdminUsers(): Promise<AdminUserRow[]> {
  try {
    const adminClient = createServiceRoleClient()
    const { data } = await readAsAdmin(
      adminClient
        .from('admins')
        .select('id, full_name, email, role, is_active, created_at')
        .order('created_at', { ascending: true })
    )
    return (data || []).map((a: any) => ({
      id: a.id,
      fullName: a.full_name,
      email: a.email,
      role: a.role,
      isActive: a.is_active,
      createdAt: a.created_at,
    }))
  } catch (err) {
    unstable_rethrow(err)
    return []
  }
}

export async function createAdminUser(input: {
  fullName: unknown
  email: unknown
  password: unknown
  role: unknown
}): Promise<ActionResult> {
  try {
    const { admin } = await requireAdmin()
    if (admin.role !== 'super_admin') {
      return { success: false, error: 'Only a super admin can add users.' }
    }

    const fullName = typeof input.fullName === 'string' ? input.fullName.replace(/\s+/g, ' ').trim() : ''
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : ''
    const password = typeof input.password === 'string' ? input.password : ''
    const role = ASSIGNABLE_ROLES.includes(input.role as AssignableRole) ? (input.role as AssignableRole) : null

    if (fullName.length < 2 || fullName.length > 100) return { success: false, error: 'Enter the person\'s full name.' }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { success: false, error: 'Enter a valid email address.' }
    if (password.length < 8) return { success: false, error: 'The password must be at least 8 characters.' }
    if (!role) return { success: false, error: 'Choose a role.' }

    const adminClient = createServiceRoleClient()

    const { data: existing } = await adminClient.from('admins').select('id').eq('email', email).maybeSingle()
    if (existing) return { success: false, error: 'A user with this email already exists.' }

    const { data: created, error: authError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    })

    if (authError || !created?.user) {
      const msg = authError?.message || ''
      if (/already|registered|exists/i.test(msg)) {
        return { success: false, error: 'This email already has a login. Use a different email.' }
      }
      console.error('createAdminUser auth error:', authError)
      return { success: false, error: 'Could not create the login. Please try again.' }
    }

    const { error: insertError } = await adminClient.from('admins').insert({
      id: created.user.id,
      email,
      full_name: fullName,
      role,
      is_active: true,
    })

    if (insertError) {
      // Roll back the login so a half-created user is not left behind.
      await adminClient.auth.admin.deleteUser(created.user.id)
      console.error('createAdminUser insert error:', insertError)
      return { success: false, error: 'Could not save the user. Please try again.' }
    }

    await logAdminEvent(admin.id, 'USER_ADDED', `Added user ${fullName} (${email}) as ${role === 'super_admin' ? 'super admin' : 'admin'}`, {
      userId: created.user.id,
      email,
      role,
    })
    revalidatePath('/admin/settings')
    return { success: true }
  } catch (err) {
    console.error('createAdminUser error:', err)
    return { success: false, error: 'Could not add the user.' }
  }
}

export async function setAdminUserActive(userId: string, isActive: boolean): Promise<ActionResult> {
  try {
    const { admin } = await requireAdmin()
    if (admin.role !== 'super_admin') {
      return { success: false, error: 'Only a super admin can change users.' }
    }
    if (userId === admin.id) {
      return { success: false, error: 'You cannot deactivate your own account.' }
    }

    const adminClient = createServiceRoleClient()
    const { data: target, error } = await adminClient
      .from('admins')
      .update({ is_active: isActive })
      .eq('id', userId)
      .select('full_name, email')
      .maybeSingle()
    if (error) return { success: false, error: 'Could not update the user.' }
    await logAdminEvent(
      admin.id,
      isActive ? 'USER_REACTIVATED' : 'USER_DEACTIVATED',
      `${isActive ? 'Reactivated' : 'Deactivated'} user ${target?.full_name ?? ''}${target?.email ? ` (${target.email})` : ''}`,
      { userId }
    )

    revalidatePath('/admin/settings')
    return { success: true }
  } catch {
    return { success: false, error: 'Could not update the user.' }
  }
}

// ============================================================
// LOGS (Settings → Logs, super admins only)
// Merges lead activity (lead_activities) with admin_logs (sign-ins,
// settings and user changes), newest first, 40 at a time.
// ============================================================
const LOG_PAGE_SIZE = 40

export async function getLogs(input: { filter?: unknown; before?: unknown } = {}): Promise<LogPage> {
  const empty: LogPage = { items: [], hasMore: false, nextBefore: null, adminLogsReady: true }
  try {
    const filter = isLogFilter(input.filter) ? input.filter : 'all'
    const before =
      typeof input.before === 'string' && !Number.isNaN(Date.parse(input.before)) ? input.before : null

    // Service role: the viewer's role is checked below before anything is returned.
    const adminClient = createServiceRoleClient()

    const wantLeads = filter === 'all' || filter === 'leads'
    const wantAdmin = filter !== 'leads'

    let leadQuery = adminClient
      .from('lead_activities')
      .select('id, lead_id, activity_type, description, metadata, created_at, admins(full_name), leads(lead_number, customer_name)')
      .order('created_at', { ascending: false })
      .limit(LOG_PAGE_SIZE)
    if (before) leadQuery = leadQuery.lt('created_at', before)

    let adminQuery = adminClient
      .from('admin_logs')
      .select('id, action, description, created_at, admins(full_name)')
      .order('created_at', { ascending: false })
      .limit(LOG_PAGE_SIZE)
    if (before) adminQuery = adminQuery.lt('created_at', before)
    if (filter === 'signins') adminQuery = adminQuery.in('action', SIGN_IN_ACTIONS)
    if (filter === 'settings') adminQuery = adminQuery.not('action', 'in', `(${SIGN_IN_ACTIONS.join(',')})`)

    const none = Promise.resolve({ data: [] as any[], error: null as any })
    const [session, leadRes, adminRes] = await Promise.all([
      getAdminSession(),
      wantLeads ? leadQuery : none,
      wantAdmin ? adminQuery : none,
    ])

    if (!session) redirect('/admin/login')
    if (session.admin.role !== 'super_admin') return { ...empty, forbidden: true }

    // PGRST205 / 42P01: the admin_logs table has not been created yet.
    const adminLogsReady = !(adminRes.error && ['PGRST205', '42P01'].includes(adminRes.error.code))
    if (leadRes.error) console.error('getLogs lead activity error:', leadRes.error)
    if (adminRes.error && adminLogsReady) console.error('getLogs admin_logs error:', adminRes.error)

    const leadRows = (leadRes.data || []) as any[]
    const adminRows = (adminRes.error ? [] : adminRes.data || []) as any[]

    const items: LogItem[] = [
      ...leadRows.map((row): LogItem => ({
        id: `lead-${row.id}`,
        at: row.created_at,
        atLabel: formatIST(row.created_at),
        actor: row.admins?.full_name || 'Website',
        kind: 'lead',
        action: row.activity_type,
        text: describeLeadActivity(row),
        lead: row.leads
          ? { id: row.lead_id, label: `${row.leads.lead_number} · ${row.leads.customer_name}` }
          : undefined,
      })),
      ...adminRows.map((row): LogItem => ({
        id: `admin-${row.id}`,
        at: row.created_at,
        atLabel: formatIST(row.created_at),
        actor: row.admins?.full_name || 'Unknown user',
        kind: SIGN_IN_ACTIONS.includes(row.action) ? 'signin' : 'settings',
        action: row.action,
        text: row.description,
      })),
    ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))

    const page = items.slice(0, LOG_PAGE_SIZE)
    const hasMore =
      items.length > LOG_PAGE_SIZE || leadRows.length === LOG_PAGE_SIZE || adminRows.length === LOG_PAGE_SIZE

    return {
      items: page,
      hasMore,
      nextBefore: page.length ? page[page.length - 1].at : null,
      adminLogsReady,
    }
  } catch (err) {
    // Let Next.js redirects / dynamic-rendering signals through.
    unstable_rethrow(err)
    console.error('getLogs error:', err)
    return empty
  }
}

// ============================================================
// SERVICES LIST (managed from Settings)
// Simple name-only actions so any admin can maintain the list
// of services shown in the enquiry form.
// ============================================================
function slugifyName(name: string) {
  return name
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180) || 'service'
}

function cleanServiceName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const name = raw.replace(/\s+/g, ' ').trim()
  if (name.length < 2 || name.length > 100) return null
  return name
}

export async function getServiceCategoriesWithUsage() {
  try {
    const supabase = await getRequestClient()
    const [{ data: categories }, { data: leads }] = await readAsAdmin(Promise.all([
      supabase
        .from('service_categories')
        .select('id, name, is_active, sort_order')
        .order('sort_order', { ascending: true }),
      supabase.from('leads').select('service_category_id').not('service_category_id', 'is', null),
    ]))

    const usage = new Map<string, number>()
    for (const row of (leads || []) as { service_category_id: string }[]) {
      usage.set(row.service_category_id, (usage.get(row.service_category_id) || 0) + 1)
    }

    return (categories || []).map((c: any) => ({
      id: c.id as string,
      name: c.name as string,
      isActive: c.is_active as boolean,
      orderCount: usage.get(c.id) || 0,
    }))
  } catch (err) {
    unstable_rethrow(err)
    return []
  }
}

export async function addServiceCategory(rawName: unknown): Promise<ActionResult> {
  try {
    const { supabase, admin } = await requireAdmin()
    const name = cleanServiceName(rawName)
    if (!name) return { success: false, error: 'Enter a service name (2–100 characters).' }

    const { data: existing } = await supabase
      .from('service_categories')
      .select('name, slug, sort_order')

    const rows = (existing || []) as { name: string; slug: string; sort_order: number }[]
    if (rows.some((r) => r.name.toLowerCase() === name.toLowerCase())) {
      return { success: false, error: `"${name}" is already in the list.` }
    }

    const base = slugifyName(name)
    const slugs = new Set(rows.map((r) => r.slug))
    let slug = base
    for (let i = 2; slugs.has(slug); i++) slug = `${base}-${i}`

    const nextOrder = rows.reduce((max, r) => Math.max(max, r.sort_order || 0), 0) + 10

    const { error } = await supabase
      .from('service_categories')
      .insert({ name, slug, sort_order: nextOrder, is_active: true })

    if (error) return { success: false, error: 'Could not add the service.' }
    await logAdminEvent(admin.id, 'SERVICE_ADDED', `Added service "${name}"`, { name })
    revalidatePath('/admin', 'layout')
    return { success: true }
  } catch {
    return { success: false, error: 'Could not add the service.' }
  }
}

export async function renameServiceCategory(id: string, rawName: unknown): Promise<ActionResult> {
  try {
    const { supabase, admin } = await requireAdmin()
    const name = cleanServiceName(rawName)
    if (!name) return { success: false, error: 'Enter a service name (2–100 characters).' }

    const { data: clash } = await supabase
      .from('service_categories')
      .select('id')
      .ilike('name', name)
      .neq('id', id)
      .limit(1)
    if (clash && clash.length > 0) return { success: false, error: `"${name}" is already in the list.` }

    const { data: before } = await supabase.from('service_categories').select('name').eq('id', id).maybeSingle()

    // Only the name changes; the slug stays the same so nothing else breaks.
    const { error } = await supabase.from('service_categories').update({ name }).eq('id', id)
    if (error) return { success: false, error: 'Could not rename the service.' }
    await logAdminEvent(admin.id, 'SERVICE_RENAMED', `Renamed service "${before?.name ?? ''}" to "${name}"`, {
      id,
      from: before?.name ?? null,
      to: name,
    })
    revalidatePath('/admin', 'layout')
    return { success: true }
  } catch {
    return { success: false, error: 'Could not rename the service.' }
  }
}

export async function setServiceCategoryActive(id: string, isActive: boolean): Promise<ActionResult> {
  try {
    const { supabase, admin } = await requireAdmin()
    const { data: updated, error } = await supabase
      .from('service_categories')
      .update({ is_active: isActive })
      .eq('id', id)
      .select('name')
      .maybeSingle()
    if (error) return { success: false, error: 'Could not update the service.' }
    await logAdminEvent(
      admin.id,
      isActive ? 'SERVICE_SHOWN' : 'SERVICE_HIDDEN',
      `${isActive ? 'Showed' : 'Hid'} service "${updated?.name ?? ''}"`,
      { id, name: updated?.name ?? null }
    )
    revalidatePath('/admin', 'layout')
    return { success: true }
  } catch {
    return { success: false, error: 'Could not update the service.' }
  }
}

export async function deleteServiceCategory(id: string): Promise<ActionResult> {
  try {
    const { supabase, admin } = await requireAdmin()

    // Deleting would erase the service from existing orders (ON DELETE SET NULL),
    // so only allow it for services no order uses. Those can be hidden instead.
    const { count } = await supabase
      .from('leads')
      .select('id', { count: 'exact', head: true })
      .eq('service_category_id', id)
    if ((count || 0) > 0) {
      return {
        success: false,
        error: `This service is used by ${count} order${count === 1 ? '' : 's'}. Hide it instead so the history stays.`,
      }
    }

    const { data: deleted, error } = await supabase
      .from('service_categories')
      .delete()
      .eq('id', id)
      .select('id, name')
    if (error) return { success: false, error: 'Could not delete the service.' }
    // Database rules only let super admins delete; for others nothing is removed.
    if (!deleted || deleted.length === 0) {
      return { success: false, error: 'Only a super admin can delete services. You can hide it instead.' }
    }
    await logAdminEvent(admin.id, 'SERVICE_DELETED', `Deleted service "${deleted[0].name}"`, { id, name: deleted[0].name })
    revalidatePath('/admin', 'layout')
    return { success: true }
  } catch {
    return { success: false, error: 'Could not delete the service.' }
  }
}

// ============================================================
// GET ALL SERVICE AREAS (Admin)
// ============================================================
export async function getAdminServiceAreas() {
  try {
    const { supabase } = await requireAdmin()
    const { data, error } = await supabase
      .from('service_areas')
      .select('*')
      .order('name', { ascending: true })

    if (error) return []
    return data || []
  } catch {
    return []
  }
}

// ============================================================
// UPSERT SERVICE AREA
// ============================================================
export async function upsertServiceArea(
  formData: unknown,
  areaId?: string
): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase } = await requireAdmin()

    const parsed = serviceAreaSchema.safeParse(formData)
    if (!parsed.success) {
      return { success: false, error: 'Validation failed.' }
    }

    if (areaId) {
      const { error } = await supabase
        .from('service_areas')
        .update(parsed.data)
        .eq('id', areaId)

      if (error) return { success: false, error: 'Could not update area.' }
      return { success: true, data: { id: areaId } }
    } else {
      const { data, error } = await supabase
        .from('service_areas')
        .insert(parsed.data)
        .select('id')
        .single()

      if (error || !data) return { success: false, error: 'Could not create area.' }
      return { success: true, data: { id: data.id } }
    }
  } catch {
    return { success: false, error: 'Operation failed.' }
  }
}

// ============================================================
// GET RECENT ACTIVITIES (Dashboard)
// ============================================================
export async function getRecentActivities(limit = 10) {
  try {
    const { supabase } = await requireAdmin()

    const { data, error } = await supabase
      .from('lead_activities')
      .select(`
        *,
        leads(lead_number, customer_name),
        admins(full_name)
      `)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) return []
    return data || []
  } catch {
    return []
  }
}

// ============================================================
// GET CURRENT ADMIN PROFILE
// ============================================================
/** The signed-in, active admin — or null. Shares the cached session check. */
export async function getCurrentAdmin() {
  try {
    const session = await getAdminSession()
    return session?.admin ?? null
  } catch (err) {
    unstable_rethrow(err)
    return null
  }
}

// ============================================================
// DELETE LEAD (super admin only)
// ============================================================
export async function deleteLead(leadId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { admin } = await requireAdmin()
    if (admin.role !== "super_admin") {
      return { success: false, error: "Only super admins can delete leads." }
    }
    const adminClient = createServiceRoleClient()
    const { data: removed, error } = await adminClient
      .from("leads")
      .delete()
      .eq("id", leadId)
      .select("lead_number, customer_name")
      .maybeSingle()
    if (error) return { success: false, error: error.message }
    await logAdminEvent(admin.id, "LEAD_DELETED", `Deleted lead ${removed?.lead_number ?? ""} (${removed?.customer_name ?? ""})`, { leadId })
    return { success: true }
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Delete failed." }
  }
}

// ============================================================
// DELETE SERVICES
// ============================================================
export async function deleteServices(serviceIds: string[]): Promise<{ success: boolean; error?: string }> {
  try {
    const { admin } = await requireAdmin()
    if (admin.role !== "super_admin") {
      return { success: false, error: "Only super admins can delete services." }
    }
    
    if (!serviceIds || serviceIds.length === 0) {
      return { success: false, error: "No services selected." }
    }

    const adminClient = createServiceRoleClient()
    const { error } = await adminClient.from("services").delete().in("id", serviceIds)
    if (error) return { success: false, error: error.message }
    return { success: true }
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Delete failed." }
  }
}

// ============================================================
// DELETE CATEGORIES
// ============================================================
export async function deleteCategories(categoryIds: string[]): Promise<{ success: boolean; error?: string }> {
  try {
    const { admin } = await requireAdmin()
    if (admin.role !== "super_admin") {
      return { success: false, error: "Only super admins can delete categories." }
    }

    if (!categoryIds || categoryIds.length === 0) {
      return { success: false, error: "No categories selected." }
    }

    const adminClient = createServiceRoleClient()

    // 1. First, delete all services belonging to these categories to prevent foreign key errors
    const { error: servicesError } = await adminClient.from("services").delete().in("category_id", categoryIds)
    if (servicesError) {
      return { success: false, error: "Failed to delete associated services: " + servicesError.message }
    }

    // 2. Then delete the categories themselves
    const { error } = await adminClient.from("service_categories").delete().in("id", categoryIds)
    
    if (error) {
      return { success: false, error: error.message }
    }
    
    return { success: true }
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Delete failed." }
  }
}

// ============================================================
// MANUAL LEAD CREATION (admin)
// ============================================================
export async function createManualLead(data: {
  customer_name: string
  phone: string
  email?: string
  location: string
  address?: string
  service_category_id?: string
  service_id?: string
  requirement: string
  budget?: string
  preferred_date?: string
  preferred_time?: string
  priority: string
  source: string
  assigned_to?: string
}): Promise<{ success: boolean; lead_number?: string; error?: string }> {
  try {
    const { admin } = await requireAdmin()
    const adminClient = createServiceRoleClient()

    const { data: lead, error } = await adminClient
      .from("leads")
      .insert({
        customer_name: data.customer_name.trim(),
        phone: data.phone.trim(),
        email: data.email?.trim() || null,
        location: data.location.trim(),
        address: data.address?.trim() || null,
        service_category_id: data.service_category_id || null,
        service_id: data.service_id || null,
        requirement: data.requirement.trim(),
        budget: data.budget?.trim() || null,
        preferred_date: data.preferred_date || null,
        preferred_time: data.preferred_time || null,
        priority: data.priority || "MEDIUM",
        source: data.source || "DIRECT",
        assigned_to: data.assigned_to || null,
        status: "NEW",
      })
      .select("id, lead_number")
      .single()

    if (error) return { success: false, error: error.message }

    // Record it in the lead's history (also shows in Settings → Logs).
    await adminClient.from("lead_activities").insert({
      lead_id: lead.id,
      admin_id: admin.id,
      activity_type: "LEAD_CREATED",
      description: "Enquiry added manually",
      metadata: { source: data.source || "DIRECT" },
    })

    revalidatePath("/admin", "layout")
    return { success: true, lead_number: lead.lead_number }
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to create lead." }
  }
}
