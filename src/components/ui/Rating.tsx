import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

export function RatingBadge({ value, className }: { value: number; className?: string }) {
  if (!value) return null
  return (
    <span className={cn('inline-flex items-center gap-1 text-sm font-semibold text-gold', className)} aria-label={`Rated ${value.toFixed(1)} out of 10`}>
      <Star className="h-3.5 w-3.5 fill-current" aria-hidden />{value.toFixed(1)}
    </span>
  )
}

/** 1–10 rating picker shown as 5 stars with half steps. */
export function StarPicker({ value, onChange, disabled }: { value: number; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Your rating out of 10">
      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} out of 10`} disabled={disabled}
          onClick={() => onChange(n)}
          className={cn('h-8 w-6 rounded text-sm font-bold transition-colors sm:w-7',
            n <= value ? 'bg-gold text-black' : 'bg-surface-2 text-muted hover:bg-line')}>
          {n}
        </button>
      ))}
    </div>
  )
}
