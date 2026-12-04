'use client'

import { useState, useTransition } from 'react'
import toast from 'react-hot-toast'
import { Plus, Pencil, Eye, EyeOff, Trash2, Check, X, Loader2 } from 'lucide-react'
import {
  addServiceCategory,
  renameServiceCategory,
  setServiceCategoryActive,
  deleteServiceCategory,
} from '@/actions/admin'
import { cn } from '@/lib/utils'

export interface ServiceItem {
  id: string
  name: string
  isActive: boolean
  orderCount: number
}

export function ServicesManager({ services }: { services: ServiceItem[] }) {
  const [newName, setNewName] = useState('')
  const [isAdding, startAdding] = useTransition()

  const onAdd = (e: React.FormEvent) => {
    e.preventDefault()
    const name = newName.trim()
    if (!name) return
    startAdding(async () => {
      const result = await addServiceCategory(name)
      if (result.success) {
        toast.success(`"${name}" added`)
        setNewName('')
      } else {
        toast.error(result.error || 'Could not add the service.')
      }
    })
  }

  return (
    <div>
      <form onSubmit={onAdd} className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="new-service" className="sr-only">
          New service name
        </label>
        <input
          id="new-service"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Add a new service, e.g. Solar Camera Installation"
          maxLength={100}
          className="flex-1 h-10 px-3.5 text-sm rounded-xl border border-[#E5E9F2] bg-white text-[#0D1526] placeholder:text-[#9AA3B8] outline-none focus:border-[#253969]/40 focus:ring-4 focus:ring-[#253969]/10 transition-all"
        />
        <button
          type="submit"
          disabled={isAdding || newName.trim().length < 2}
          className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#0D1526] text-white text-sm font-semibold hover:bg-[#1C2D4F] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isAdding ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
          Add service
        </button>
      </form>

      {services.length === 0 ? (
        <div className="mt-4 py-8 text-center text-sm text-[#8A93A8] border border-dashed border-[#E5E9F2] rounded-xl">
          No services yet. Add the first one above.
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-[#EEF1F6] border border-[#E5E9F2] rounded-xl overflow-hidden">
          {services.map((service) => (
            <ServiceRow key={service.id} service={service} />
          ))}
        </ul>
      )}
    </div>
  )
}

function ServiceRow({ service }: { service: ServiceItem }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(service.name)
  const [isPending, startTransition] = useTransition()

  const run = (action: () => Promise<{ success: boolean; error?: string }>, message: string, after?: () => void) => {
    startTransition(async () => {
      const result = await action()
      if (result.success) {
        toast.success(message)
        after?.()
      } else {
        toast.error(result.error || 'Something went wrong.')
      }
    })
  }

  const save = () => {
    const trimmed = name.trim()
    if (trimmed === service.name) return setEditing(false)
    run(() => renameServiceCategory(service.id, trimmed), 'Service renamed', () => setEditing(false))
  }

  const remove = () => {
    if (!window.confirm(`Delete "${service.name}"? This cannot be undone.`)) return
    run(() => deleteServiceCategory(service.id), `"${service.name}" deleted`)
  }

  const iconBtn =
    'inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#6E7891] hover:text-[#0D1526] hover:bg-slate-100 transition-colors disabled:opacity-50'

  return (
    <li className={cn('flex items-center gap-3 px-4 py-2.5 bg-white', !service.isActive && 'bg-[#FAFBFD]')}>
      {editing ? (
        <form
          className="flex flex-1 items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <label htmlFor={`rename-${service.id}`} className="sr-only">
            Service name
          </label>
          <input
            id={`rename-${service.id}`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setName(service.name)
                setEditing(false)
              }
            }}
            maxLength={100}
            autoFocus
            className="flex-1 h-9 px-3 text-sm rounded-lg border border-[#253969]/40 outline-none focus:ring-4 focus:ring-[#253969]/10"
          />
          <button type="submit" disabled={isPending} className={iconBtn} aria-label="Save name">
            {isPending ? <Loader2 size={15} className="animate-spin" /> : <Check size={16} />}
          </button>
          <button
            type="button"
            onClick={() => {
              setName(service.name)
              setEditing(false)
            }}
            className={iconBtn}
            aria-label="Cancel rename"
          >
            <X size={16} />
          </button>
        </form>
      ) : (
        <>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn('text-sm font-medium', service.isActive ? 'text-[#0D1526]' : 'text-[#8A93A8] line-through')}>
                {service.name}
              </span>
              {!service.isActive && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-slate-100 text-slate-500">
                  Hidden
                </span>
              )}
            </div>
            {service.orderCount > 0 && (
              <p className="mt-0.5 text-xs text-[#8A93A8]">
                Used in {service.orderCount} order{service.orderCount !== 1 ? 's' : ''}
              </p>
            )}
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            {isPending && <Loader2 size={15} className="mr-1 animate-spin text-[#8A93A8]" />}
            <button
              type="button"
              onClick={() => setEditing(true)}
              disabled={isPending}
              className={iconBtn}
              aria-label={`Rename ${service.name}`}
              title="Rename"
            >
              <Pencil size={15} />
            </button>
            <button
              type="button"
              onClick={() =>
                run(
                  () => setServiceCategoryActive(service.id, !service.isActive),
                  service.isActive ? `"${service.name}" hidden from the form` : `"${service.name}" shown in the form`
                )
              }
              disabled={isPending}
              className={iconBtn}
              aria-label={service.isActive ? `Hide ${service.name}` : `Show ${service.name}`}
              title={service.isActive ? 'Hide from enquiry form' : 'Show in enquiry form'}
            >
              {service.isActive ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
            {service.orderCount === 0 && (
              <button
                type="button"
                onClick={remove}
                disabled={isPending}
                className={cn(iconBtn, 'hover:text-red-600 hover:bg-red-50')}
                aria-label={`Delete ${service.name}`}
                title="Delete"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        </>
      )}
    </li>
  )
}
