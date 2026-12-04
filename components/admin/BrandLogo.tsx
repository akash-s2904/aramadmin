import { Cctv } from 'lucide-react'
import { cn } from '@/lib/utils'

// ------------------------------------------------------------
// Aram CCTV Solution brand mark.
// Placeholder text logo until the client's official logo file
// is added — to swap it in, put the file in /public (e.g.
// /public/aram-logo.png) and render it with next/image here.
// ------------------------------------------------------------

export const BRAND = {
  name: 'Aram CCTV Solution',
  short: 'Aram',
  tagline: 'CCTV Solution',
}

interface Props {
  /** "dark" for navy backgrounds (sidebar), "light" for white/cream backgrounds. */
  variant?: 'dark' | 'light'
  size?: 'md' | 'lg'
  className?: string
}

export function BrandLogo({ variant = 'light', size = 'md', className }: Props) {
  const lg = size === 'lg'
  return (
    <div className={cn('flex items-center gap-3', lg && 'flex-col gap-3 text-center', className)}>
      <div
        className={cn(
          'flex items-center justify-center rounded-xl shrink-0',
          lg ? 'w-14 h-14' : 'w-9 h-9',
          variant === 'dark' ? 'bg-white text-[#0D1526]' : 'bg-[#0D1526] text-white'
        )}
        aria-hidden="true"
      >
        <Cctv size={lg ? 28 : 19} strokeWidth={2.2} />
      </div>
      <div className="leading-none">
        <div
          className={cn(
            'font-bold tracking-tight',
            lg ? 'text-3xl' : 'text-base',
            variant === 'dark' ? 'text-white' : 'text-[#0D1526]'
          )}
        >
          {BRAND.short}
        </div>
        <div
          className={cn(
            'font-semibold uppercase tracking-[0.18em]',
            lg ? 'mt-2 text-xs' : 'mt-1 text-[10px]',
            variant === 'dark' ? 'text-white/50' : 'text-[#6E7891]'
          )}
        >
          {BRAND.tagline}
        </div>
      </div>
    </div>
  )
}
