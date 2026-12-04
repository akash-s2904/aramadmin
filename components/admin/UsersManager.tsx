'use client'

import { useState, useTransition } from 'react'
import toast from 'react-hot-toast'
import { UserPlus, Loader2, Eye, EyeOff, Wand2, Copy, X } from 'lucide-react'
import { createAdminUser, setAdminUserActive, type AdminUserRow } from '@/actions/admin'
import { formatDate, cn } from '@/lib/utils'

interface Props {
  users: AdminUserRow[]
  currentUserId: string
  canManage: boolean
}

const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super admin',
  admin: 'Admin',
  manager: 'Manager',
  staff: 'Staff',
}

function roleBadge(role: string) {
  return role === 'super_admin'
    ? 'bg-amber-50 text-amber-700 border-amber-100'
    : 'bg-[#EEF1F7] text-[#253969] border-[#E1E6F0]'
}

/** 14-character password without look-alike characters (0/O, 1/l/I). */
function generatePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$%'
  const bytes = new Uint32Array(14)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => chars[b % chars.length]).join('')
}

const inputClass =
  'w-full h-10 px-3.5 text-sm rounded-xl border border-[#E5E9F2] bg-white text-[#0D1526] placeholder:text-[#9AA3B8] outline-none focus:border-[#253969]/40 focus:ring-4 focus:ring-[#253969]/10 transition-all'

export function UsersManager({ users, currentUserId, canManage }: Props) {
  const [showForm, setShowForm] = useState(false)

  return (
    <div>
      <ul className="divide-y divide-[#EEF1F6] border border-[#E5E9F2] rounded-xl overflow-hidden">
        {users.map((user) => (
          <UserRow key={user.id} user={user} isYou={user.id === currentUserId} canManage={canManage} />
        ))}
      </ul>

      <div className="mt-5">
        {!canManage ? (
          <p className="text-xs text-[#8A93A8]">Only a super admin can add or deactivate users.</p>
        ) : showForm ? (
          <AddUserForm onClose={() => setShowForm(false)} />
        ) : (
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#0D1526] text-white text-sm font-semibold hover:bg-[#1C2D4F] transition-colors"
          >
            <UserPlus size={16} />
            Add user
          </button>
        )}
      </div>
    </div>
  )
}

function UserRow({ user, isYou, canManage }: { user: AdminUserRow; isYou: boolean; canManage: boolean }) {
  const [isPending, startTransition] = useTransition()

  const toggle = () => {
    const next = !user.isActive
    if (!next && !window.confirm(`Deactivate ${user.fullName}? They will no longer be able to sign in.`)) return
    startTransition(async () => {
      const result = await setAdminUserActive(user.id, next)
      if (result.success) toast.success(next ? `${user.fullName} can sign in again` : `${user.fullName} deactivated`)
      else toast.error(result.error || 'Could not update the user.')
    })
  }

  return (
    <li className={cn('flex flex-wrap items-center gap-3 px-4 py-3 bg-white', !user.isActive && 'bg-[#FAFBFD]')}>
      <div
        className={cn(
          'w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-semibold shrink-0',
          user.isActive ? 'bg-[#253969]' : 'bg-slate-300'
        )}
        aria-hidden="true"
      >
        {user.fullName.charAt(0).toUpperCase()}
      </div>

      <div className="flex-1 min-w-[160px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn('text-sm font-semibold', user.isActive ? 'text-[#0D1526]' : 'text-[#8A93A8]')}>
            {user.fullName}
          </span>
          {isYou && <span className="text-xs font-medium text-[#6E7891]">(you)</span>}
        </div>
        <div className="text-xs text-[#6E7891] break-all">{user.email}</div>
      </div>

      <div className="flex items-center gap-2">
        <span className={cn('px-2 py-0.5 rounded-md border text-[11px] font-semibold', roleBadge(user.role))}>
          {ROLE_LABELS[user.role] || user.role}
        </span>
        <span
          className={cn(
            'px-2 py-0.5 rounded-md border text-[11px] font-semibold',
            user.isActive
              ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
              : 'bg-slate-100 text-slate-500 border-slate-200'
          )}
        >
          {user.isActive ? 'Active' : 'Deactivated'}
        </span>
      </div>

      <div className="flex items-center gap-3 w-full sm:w-auto sm:justify-end">
        <span className="text-xs text-[#8A93A8] whitespace-nowrap">Added {formatDate(user.createdAt)}</span>
        {canManage && !isYou && (
          <button
            type="button"
            onClick={toggle}
            disabled={isPending}
            className={cn(
              'inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold transition-colors disabled:opacity-60',
              user.isActive ? 'text-red-600 hover:bg-red-50' : 'text-[#253969] border border-[#E5E9F2] hover:bg-[#F8F9FC]'
            )}
          >
            {isPending && <Loader2 size={13} className="animate-spin" />}
            {user.isActive ? 'Deactivate' : 'Reactivate'}
          </button>
        )}
      </div>
    </li>
  )
}

function AddUserForm({ onClose }: { onClose: () => void }) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('admin')
  const [showPassword, setShowPassword] = useState(false)
  const [isPending, startTransition] = useTransition()

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    startTransition(async () => {
      const result = await createAdminUser({ fullName, email, password, role })
      if (result.success) {
        toast.success(`${fullName.trim()} added. Share their email and password with them.`)
        onClose()
      } else {
        toast.error(result.error || 'Could not add the user.')
      }
    })
  }

  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(password)
      toast.success('Password copied')
    } catch {
      toast.error('Could not copy — select the password and copy it manually.')
    }
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-[#E5E9F2] bg-[#FAFBFD] p-4 sm:p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-[#0D1526]">Add a user</h3>
        <button
          type="button"
          onClick={onClose}
          className="flex items-center justify-center w-8 h-8 rounded-lg text-[#6E7891] hover:bg-white hover:text-[#0D1526] transition-colors"
          aria-label="Close add user form"
        >
          <X size={16} />
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="user-name" className="text-xs font-semibold text-[#4B5570]">Full name</label>
          <input id="user-name" value={fullName} onChange={(e) => setFullName(e.target.value)} required minLength={2} maxLength={100} placeholder="e.g. Priya Raman" className={inputClass} autoComplete="off" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="user-email" className="text-xs font-semibold text-[#4B5570]">Email</label>
          <input id="user-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@example.com" className={inputClass} autoComplete="off" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="user-password" className="text-xs font-semibold text-[#4B5570]">Password</label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                id="user-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                placeholder="At least 8 characters"
                className={cn(inputClass, 'pr-10 font-mono')}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center w-7 h-7 rounded-md text-[#6E7891] hover:text-[#0D1526]"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setPassword(generatePassword())
                setShowPassword(true)
              }}
              className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border border-[#E5E9F2] bg-white text-xs font-semibold text-[#253969] hover:bg-[#F8F9FC] transition-colors"
            >
              <Wand2 size={14} />
              Generate
            </button>
          </div>
          {password && showPassword && (
            <button type="button" onClick={copyPassword} className="self-start inline-flex items-center gap-1 text-xs font-medium text-[#253969] hover:underline">
              <Copy size={12} /> Copy password
            </button>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="user-role" className="text-xs font-semibold text-[#4B5570]">Role</label>
          <select id="user-role" value={role} onChange={(e) => setRole(e.target.value)} className={cn(inputClass, 'cursor-pointer')}>
            <option value="admin">Admin — works on enquiries and orders</option>
            <option value="super_admin">Super admin — can also manage users and delete</option>
          </select>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#6E7891]">They sign in at the admin login page with this email and password.</p>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[#0D1526] text-white text-sm font-semibold hover:bg-[#1C2D4F] transition-colors disabled:opacity-60"
        >
          {isPending ? <Loader2 size={15} className="animate-spin" /> : <UserPlus size={15} />}
          {isPending ? 'Adding…' : 'Add user'}
        </button>
      </div>
    </form>
  )
}
