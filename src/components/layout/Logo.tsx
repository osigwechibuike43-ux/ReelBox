import { Link } from 'react-router-dom'
import { APP_NAME } from '@/lib/config'

export function Logo({ className = '' }: { className?: string }) {
  return (
    <Link to="/" aria-label={`${APP_NAME} home`}
      className={`select-none font-[family-name:var(--font-brand)] text-[2rem] leading-none tracking-[0.04em] text-accent drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)] transition-transform hover:scale-[1.03] ${className}`}>
      {APP_NAME.toUpperCase()}
    </Link>
  )
}
