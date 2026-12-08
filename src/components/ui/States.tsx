import type { ReactNode } from 'react'
import { AlertTriangle, Film, Loader2, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from './Button'

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('skeleton rounded-lg', className)} />
}

export function Spinner({ label = 'Loading', className }: { label?: string; className?: string }) {
  return (
    <div role="status" className={cn('flex items-center justify-center py-16', className)}>
      <Loader2 className="h-8 w-8 animate-spin text-accent" aria-hidden />
      <span className="sr-only">{label}</span>
    </div>
  )
}

export function PageLoader() {
  return <Spinner className="min-h-[60vh]" label="Loading page" />
}

export function ErrorState({ title = 'Something went wrong', message, onRetry, className }: { title?: string; message?: string; onRetry?: () => void; className?: string }) {
  return (
    <div role="alert" className={cn('mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-16 text-center', className)}>
      <span className="grid h-14 w-14 place-items-center rounded-full bg-danger/10 text-danger"><AlertTriangle className="h-7 w-7" aria-hidden /></span>
      <h2 className="text-xl font-semibold">{title}</h2>
      {message && <p className="text-muted">{message}</p>}
      {onRetry && <Button variant="outline" onClick={onRetry}><RotateCcw className="h-4 w-4" aria-hidden />Try again</Button>}
    </div>
  )
}

export function EmptyState({ icon, title, message, action, className }: { icon?: ReactNode; title: string; message?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-16 text-center', className)}>
      <span className="grid h-14 w-14 place-items-center rounded-full bg-surface-2 text-muted">{icon ?? <Film className="h-7 w-7" aria-hidden />}</span>
      <h2 className="text-xl font-semibold">{title}</h2>
      {message && <p className="text-muted">{message}</p>}
      {action}
    </div>
  )
}
