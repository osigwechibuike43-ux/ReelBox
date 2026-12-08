import type { Session, User } from '@supabase/supabase-js'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { env } from '@/lib/config'
import { supabase } from '@/lib/supabase'
import { getProfile } from '@/services/profile'
import type { Profile } from '@/types/db'

interface AuthState {
  user: User | null
  session: Session | null
  profile: Profile | null
  loading: boolean
  isAdmin: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, displayName: string) => Promise<{ needsConfirmation: boolean }>
  signInWithProvider: (provider: 'google' | 'github') => Promise<void>
  signOut: () => Promise<void>
  sendPasswordReset: (email: string) => Promise<void>
  updatePassword: (password: string) => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

const friendly = (message: string) => {
  if (/invalid login credentials/i.test(message)) return 'Incorrect email or password.'
  if (/email not confirmed/i.test(message)) return 'Please confirm your email first — check your inbox.'
  if (/already registered/i.test(message)) return 'An account with this email already exists. Try signing in.'
  if (/rate limit/i.test(message)) return 'Too many attempts. Please wait a minute and try again.'
  return message
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  const loadProfile = useCallback(async (userId: string | undefined) => {
    if (!userId) return setProfile(null)
    try {
      setProfile(await getProfile(userId))
    } catch {
      setProfile(null)
    }
  }, [])

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return
      setSession(data.session)
      await loadProfile(data.session?.user.id)
      if (active) setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      // Defer DB calls out of the auth callback to avoid Supabase client deadlocks.
      setTimeout(() => {
        void loadProfile(next?.user.id)
        if (event === 'SIGNED_OUT') queryClient.removeQueries({ queryKey: ['me'] })
      }, 0)
    })
    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [loadProfile, queryClient])

  const value = useMemo<AuthState>(() => ({
    user: session?.user ?? null,
    session,
    profile,
    loading,
    isAdmin: profile?.role === 'admin',
    async signIn(email, password) {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw new Error(friendly(error.message))
    },
    async signUp(email, password, displayName) {
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { data: { display_name: displayName }, emailRedirectTo: `${env.siteUrl}/auth/callback` },
      })
      if (error) throw new Error(friendly(error.message))
      // Supabase returns a user with no identities when the email is already registered.
      if (data.user && data.user.identities?.length === 0) throw new Error(friendly('already registered'))
      return { needsConfirmation: !data.session }
    },
    async signInWithProvider(provider) {
      const { error } = await supabase.auth.signInWithOAuth({
        provider, options: { redirectTo: `${env.siteUrl}/auth/callback` },
      })
      if (error) throw new Error(friendly(error.message))
    },
    async signOut() {
      const { error } = await supabase.auth.signOut()
      if (error) throw new Error(error.message)
    },
    async sendPasswordReset(email) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${env.siteUrl}/auth/reset-password` })
      if (error) throw new Error(friendly(error.message))
    },
    async updatePassword(password) {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw new Error(friendly(error.message))
    },
    refreshProfile: () => loadProfile(session?.user.id),
  }), [session, profile, loading, loadProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
