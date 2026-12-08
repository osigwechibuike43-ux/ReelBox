import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const control = 'w-full rounded-xl border border-line bg-surface px-4 text-fg placeholder:text-muted/70 transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-60'

interface WrapProps { label?: string; error?: string; hint?: ReactNode; id: string; children: ReactNode; className?: string }
function Wrap({ label, error, hint, id, children, className }: WrapProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && <label htmlFor={id} className="block text-sm font-medium">{label}</label>}
      {children}
      {error ? <p id={`${id}-err`} role="alert" className="text-sm text-danger">{error}</p>
        : hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  )
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string; hint?: ReactNode; wrapClassName?: string }
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ label, error, hint, className, wrapClassName, id, ...rest }, ref) {
  const auto = useId()
  const fid = id ?? auto
  return (
    <Wrap label={label} error={error} hint={hint} id={fid} className={wrapClassName}>
      <input ref={ref} id={fid} aria-invalid={Boolean(error) || undefined} aria-describedby={error ? `${fid}-err` : undefined}
        className={cn(control, 'h-11', error && 'border-danger', className)} {...rest} />
    </Wrap>
  )
})

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string; hint?: ReactNode; wrapClassName?: string }
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ label, error, hint, className, wrapClassName, id, ...rest }, ref) {
  const auto = useId()
  const fid = id ?? auto
  return (
    <Wrap label={label} error={error} hint={hint} id={fid} className={wrapClassName}>
      <textarea ref={ref} id={fid} aria-invalid={Boolean(error) || undefined} aria-describedby={error ? `${fid}-err` : undefined}
        className={cn(control, 'min-h-28 py-3', error && 'border-danger', className)} {...rest} />
    </Wrap>
  )
})

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string; hint?: ReactNode; wrapClassName?: string }
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ label, error, hint, className, wrapClassName, id, children, ...rest }, ref) {
  const auto = useId()
  const fid = id ?? auto
  return (
    <Wrap label={label} error={error} hint={hint} id={fid} className={wrapClassName}>
      <select ref={ref} id={fid} aria-invalid={Boolean(error) || undefined}
        className={cn(control, 'h-11 appearance-none bg-[length:16px] bg-[right_14px_center] bg-no-repeat pr-10', error && 'border-danger', className)}
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}
        {...rest}>
        {children}
      </select>
    </Wrap>
  )
})
