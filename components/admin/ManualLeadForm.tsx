'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { createManualLead } from '@/actions/admin'
import { cn } from '@/lib/utils'

const schema = z.object({
  customer_name: z.string().min(2, 'Name required'),
  phone: z.string().min(10, 'Valid phone required'),
  email: z.string().email().optional().or(z.literal('')),
  location: z.string().min(1, 'Location required'),
  address: z.string().optional(),
  service_category_id: z.string().optional(),
  requirement: z.string().min(5, 'Please describe the requirement'),
  budget: z.string().optional(),
  preferred_date: z.string().optional(),
  preferred_time: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  source: z.enum(['WEBSITE', 'GOOGLE', 'SOCIAL_MEDIA', 'REFERRAL', 'DIRECT', 'OTHER']),
  assigned_to: z.string().optional(),
})

type FormData = z.infer<typeof schema>

interface Props {
  categories: { id: string; name: string }[]
  admins: { id: string; full_name: string }[]
}

const SOURCE_OPTIONS: { value: FormData['source']; label: string }[] = [
  { value: 'DIRECT', label: 'Direct Call' },
  { value: 'REFERRAL', label: 'Referral' },
  { value: 'WEBSITE', label: 'Website' },
  { value: 'GOOGLE', label: 'Google' },
  { value: 'SOCIAL_MEDIA', label: 'Social Media' },
  { value: 'OTHER', label: 'Other' },
]

const labelClass = 'block text-xs font-medium text-[#6B6254] mb-1.5'

export function ManualLeadForm({ categories, admins }: Props) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { priority: 'MEDIUM', source: 'DIRECT' },
  })

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true)
    try {
      const result = await createManualLead(data as any)
      if (result.success) {
        toast.success(`Lead ${result.lead_number} created successfully`)
        router.push('/admin/enquiry')
        router.refresh()
      } else {
        toast.error(result.error || 'Failed to create lead')
      }
    } catch {
      toast.error('An unexpected error occurred')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6" aria-label="New enquiry form">
      {/* Customer Details */}
      <div className="bg-white rounded-2xl border border-[#E5E9F2] p-6">
        <h2 className="font-semibold text-[#0D1526] text-sm mb-5">Customer Details</h2>
        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="customer_name" className={labelClass}>
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              id="customer_name"
              type="text"
              placeholder="e.g. Raj Kumar"
              className={cn('form-input', errors.customer_name && 'form-input-error')}
              {...register('customer_name')}
            />
            {errors.customer_name && <span className="form-error">{errors.customer_name.message}</span>}
          </div>

          <div>
            <label htmlFor="phone" className={labelClass}>
              Phone Number <span className="text-red-500">*</span>
            </label>
            <input
              id="phone"
              type="tel"
              placeholder="e.g. 9876543210"
              className={cn('form-input', errors.phone && 'form-input-error')}
              {...register('phone')}
            />
            {errors.phone && <span className="form-error">{errors.phone.message}</span>}
          </div>

          <div>
            <label htmlFor="email" className={labelClass}>
              Email Address
            </label>
            <input
              id="email"
              type="email"
              placeholder="e.g. raj@example.com"
              className={cn('form-input', errors.email && 'form-input-error')}
              {...register('email')}
            />
            {errors.email && <span className="form-error">Enter a valid email address</span>}
          </div>

          <div>
            <label htmlFor="location" className={labelClass}>
              City / Area <span className="text-red-500">*</span>
            </label>
            <input
              id="location"
              type="text"
              placeholder="e.g. Tirunelveli"
              className={cn('form-input', errors.location && 'form-input-error')}
              {...register('location')}
            />
            {errors.location && <span className="form-error">{errors.location.message}</span>}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="address" className={labelClass}>
              Full Address (optional)
            </label>
            <textarea
              id="address"
              rows={2}
              placeholder="Full address if known"
              className="form-input resize-none"
              {...register('address')}
            />
          </div>
        </div>
      </div>

      {/* Service Details */}
      <div className="bg-white rounded-2xl border border-[#E5E9F2] p-6">
        <h2 className="font-semibold text-[#0D1526] text-sm mb-5">Service Details</h2>
        <div className="grid sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2">
            <label htmlFor="service_category_id" className={labelClass}>
              Service required
            </label>
            <select id="service_category_id" className="form-input form-select" {...register('service_category_id')}>
              <option value="">Select a service…</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
            {categories.length === 0 && (
              <span className="mt-1.5 block text-xs text-[#8A93A8]">
                No services added yet.{' '}
                <Link href="/admin/settings?open=categories#categories" className="font-medium text-[#253969] hover:underline">
                  Add services
                </Link>
              </span>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="requirement" className={labelClass}>
              Requirement Description <span className="text-red-500">*</span>
            </label>
            <textarea
              id="requirement"
              rows={4}
              placeholder="Describe what the customer needs in detail…"
              className={cn('form-input resize-none', errors.requirement && 'form-input-error')}
              {...register('requirement')}
            />
            {errors.requirement && <span className="form-error">{errors.requirement.message}</span>}
          </div>

          <div>
            <label htmlFor="budget" className={labelClass}>
              Budget (optional)
            </label>
            <input
              id="budget"
              type="text"
              placeholder="e.g. ₹5,000–₹10,000"
              className="form-input"
              {...register('budget')}
            />
          </div>

          <div>
            <label htmlFor="preferred_date" className={labelClass}>
              Preferred Date (optional)
            </label>
            <input id="preferred_date" type="date" className="form-input" {...register('preferred_date')} />
          </div>

          <div>
            <label htmlFor="preferred_time" className={labelClass}>
              Preferred Time (optional)
            </label>
            <input
              id="preferred_time"
              type="text"
              placeholder="e.g. Morning / 10 AM"
              className="form-input"
              {...register('preferred_time')}
            />
          </div>
        </div>
      </div>

      {/* Lead Settings */}
      <div className="bg-white rounded-2xl border border-[#E5E9F2] p-6">
        <h2 className="font-semibold text-[#0D1526] text-sm mb-5">Lead Settings</h2>
        <div className="grid sm:grid-cols-3 gap-5">
          <div>
            <label htmlFor="priority" className={labelClass}>
              Priority
            </label>
            <select id="priority" className="form-input form-select" {...register('priority')}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>

          <div>
            <label htmlFor="source" className={labelClass}>
              Source
            </label>
            <select id="source" className="form-input form-select" {...register('source')}>
              {SOURCE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="assigned_to" className={labelClass}>
              Assign to
            </label>
            <select id="assigned_to" className="form-input form-select" {...register('assigned_to')}>
              <option value="">Unassigned</option>
              {admins.map((a) => (
                <option key={a.id} value={a.id}>{a.full_name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Submit */}
      <div className="flex items-center justify-end gap-3">
        <Link
          href="/admin/enquiry"
          className="px-5 py-2.5 text-sm text-[#6B6254] border border-[#E5E9F2] rounded-xl hover:bg-[#F8F9FC] transition-colors"
        >
          Cancel
        </Link>
        <button
          id="create-lead-submit-btn"
          type="submit"
          disabled={isSubmitting}
          className="flex items-center gap-2 px-6 py-2.5 bg-[#0D1526] text-white text-sm font-medium rounded-xl hover:bg-[#1C2D4F] transition-colors disabled:opacity-60"
        >
          {isSubmitting && <Loader2 size={14} className="animate-spin" />}
          {isSubmitting ? 'Saving…' : 'Save enquiry'}
        </button>
      </div>
    </form>
  )
}
