import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { PageLoader } from '@/components/ui/States'
import { ErrorBoundary } from './ErrorBoundary'
import { Footer } from './Footer'
import { Navbar } from './Navbar'

export function AppLayout() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo({ top: 0 }) }, [pathname])
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main id="main" className="flex-1">
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<PageLoader />}><Outlet /></Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  )
}

/** Bare layout for full-screen pages (player, auth). */
export function BareLayout() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo({ top: 0 }) }, [pathname])
  return (
    <ErrorBoundary key={pathname}>
      <Suspense fallback={<PageLoader />}><Outlet /></Suspense>
    </ErrorBoundary>
  )
}
