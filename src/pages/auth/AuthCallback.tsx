import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { safeNext } from '@/components/layout/Guards'
import { Spinner } from '@/components/ui/States'
import { useAuth } from '@/context/AuthContext'
import { AuthShell } from './AuthShell'
import { NEXT_KEY } from './Login'

export default function AuthCallback() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [timedOut, setTimedOut] = useState(false)
  const urlError = new URLSearchParams(window.location.search).get('error_description')
    ?? new URLSearchParams(window.location.hash.slice(1)).get('error_description')

  useEffect(() => {
    if (!user) return
    let next = '/'
    try { next = safeNext(sessionStorage.getItem(NEXT_KEY)); sessionStorage.removeItem(NEXT_KEY) } catch { /* ignore */ }
    navigate(next, { replace: true })
  }, [user, navigate])

  useEffect(() => { const t = setTimeout(() => setTimedOut(true), 8000); return () => clearTimeout(t) }, [])

  const failed = urlError || (timedOut && !loading && !user)
  return (
    <AuthShell seoTitle="Signing in" title={failed ? 'Sign-in failed' : 'Signing you in…'}>
      {failed ? (
        <div className="space-y-3 text-center">
          <p className="text-muted">{urlError ?? 'The sign-in link was invalid or expired.'}</p>
          <Link to="/login" className="font-semibold text-accent hover:underline">Try again</Link>
        </div>
      ) : <Spinner />}
    </AuthShell>
  )
}
