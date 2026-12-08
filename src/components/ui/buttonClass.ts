import { cn } from '@/lib/utils'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger' | 'glass' | 'light'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'


const variants: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-fg hover:bg-accent-hover shadow-sm',
  secondary: 'bg-surface-2 text-fg hover:bg-line',
  ghost: 'text-fg hover:bg-surface-2',
  outline: 'border border-line text-fg hover:bg-surface-2',
  danger: 'bg-danger text-white hover:opacity-90',
  glass: 'bg-[rgb(109_109_110/0.7)] text-white backdrop-blur-sm hover:bg-[rgb(109_109_110/0.45)]',
  light: 'bg-white text-black hover:bg-white/75',
}
const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-sm gap-1.5',
  md: 'h-11 px-5 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
  icon: 'h-10 w-10',
}

export const buttonClass = (variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string) =>
  cn(
    'inline-flex shrink-0 items-center justify-center rounded-md font-bold transition-colors duration-150',
    'disabled:pointer-events-none disabled:opacity-50 select-none',
    variants[variant], sizes[size], className,
  )
