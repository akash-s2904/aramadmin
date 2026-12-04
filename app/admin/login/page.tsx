'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import toast from 'react-hot-toast'
import { Loader2, Eye, EyeOff } from 'lucide-react'
import { adminLogin } from '@/actions/admin'
import { adminLoginSchema, type AdminLoginSchema } from '@/lib/validations'
import { cn } from '@/lib/utils'
import { BrandLogo } from '@/components/admin/BrandLogo'

export default function AdminLoginPage() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const router = useRouter()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AdminLoginSchema>({
    resolver: zodResolver(adminLoginSchema),
  })

  const onSubmit = async (data: AdminLoginSchema) => {
    setIsSubmitting(true)
    try {
      const result = await adminLogin(data.email, data.password)
      if (result.success) {
        toast.success('Welcome back!')
        router.push('/admin')
        router.refresh()
      } else {
        toast.error(result.error || 'Login failed.')
      }
    } catch {
      toast.error('An unexpected error occurred.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="relative min-h-screen bg-cream-50 flex items-center justify-center px-4 py-12">
      {/* Background pattern */}
      <div
        className="absolute inset-0 opacity-[0.05] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, #354a76 1px, transparent 0)`,
          backgroundSize: '48px 48px',
        }}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <h1 className="sr-only">Aram CCTV Solution — Admin Portal</h1>
          <BrandLogo size="lg" />
          <p className="mt-4 text-sm font-medium text-navy-500">Admin Portal</p>
        </div>

        {/* Form card */}
        <div className="bg-white border border-navy-500/20 rounded-2xl px-6 py-8 sm:px-10 sm:py-10 shadow-xl shadow-navy-900/5">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-navy-900">Sign in to continue</h2>
            <p className="mt-2 text-sm text-navy-500">
              Enter your admin email and password.
            </p>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="flex flex-col gap-5"
            aria-label="Admin login form"
          >
            {/* Email */}
            <div className="flex flex-col gap-2">
              <label htmlFor="admin_email" className="text-sm font-semibold text-navy-700">
                Email address
              </label>
              <input
                id="admin_email"
                type="email"
                autoComplete="email"
                placeholder="admin@example.com"
                aria-invalid={errors.email ? true : undefined}
                className={cn(
                  'w-full h-12 px-4 text-base rounded-xl bg-cream-50 border text-navy-900 placeholder:text-navy-500/50 outline-none transition-all duration-200 focus:ring-4 focus:ring-navy-600/15 focus:border-navy-500',
                  errors.email ? 'border-red-500' : 'border-navy-500/30'
                )}
                {...register('email')}
              />
              {errors.email && (
                <span className="text-sm font-medium text-red-500" role="alert">
                  {errors.email.message}
                </span>
              )}
            </div>

            {/* Password */}
            <div className="flex flex-col gap-2">
              <label htmlFor="admin_password" className="text-sm font-semibold text-navy-700">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin_password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  aria-invalid={errors.password ? true : undefined}
                  className={cn(
                    'w-full h-12 pl-4 pr-12 text-base rounded-xl bg-cream-50 border text-navy-900 placeholder:text-navy-500/50 outline-none transition-all duration-200 focus:ring-4 focus:ring-navy-600/15 focus:border-navy-500',
                    errors.password ? 'border-red-500' : 'border-navy-500/30'
                  )}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center justify-center w-9 h-9 rounded-lg text-navy-500 hover:text-navy-700 hover:bg-cream-100 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && (
                <span className="text-sm font-medium text-red-500" role="alert">
                  {errors.password.message}
                </span>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              id="admin-login-btn"
              className={cn(
                'mt-2 w-full flex items-center justify-center gap-2 h-12 rounded-xl font-bold uppercase tracking-wider text-sm transition-all duration-300',
                isSubmitting
                  ? 'bg-cream-200 text-navy-500 cursor-not-allowed'
                  : 'bg-navy-600 text-white hover:bg-navy-700 hover:shadow-lg hover:shadow-navy-600/30 active:scale-[0.98]'
              )}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> Signing in…
                </>
              ) : (
                'Sign in'
              )}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-sm text-navy-500">
          Admin access only. Customer registration is not available.
        </p>
      </div>
    </div>
  )
}
