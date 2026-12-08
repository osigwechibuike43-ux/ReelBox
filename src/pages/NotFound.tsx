import { Link } from 'react-router-dom'
import { Seo } from '@/components/layout/Seo'
import { buttonClass } from '@/components/ui/buttonClass'

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[70vh] flex-col items-center justify-center pt-16 text-center">
      <Seo title="Page not found" noindex />
      <p className="font-display text-8xl font-extrabold text-accent">404</p>
      <h1 className="mt-4 text-2xl font-bold">This scene was cut</h1>
      <p className="mt-2 max-w-md text-muted">The page you’re looking for doesn’t exist or has moved.</p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className={buttonClass('primary')}>Back home</Link>
        <Link to="/search" className={buttonClass('outline')}>Search</Link>
      </div>
    </div>
  )
}
