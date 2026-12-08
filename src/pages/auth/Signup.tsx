import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import { toast } from 'sonner'
import { safeNext } from '@/components/layout/Guards'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { useAuth } from '@/context/AuthContext'
import { errorMessage } from '@/lib/utils'
import { AuthShell, SocialButtons } from './AuthShell'
import { NEXT_KEY } from './Login'
import { signupSchema, type SignupValues } from './schemas'

export default function Signup() {
  const { signUp, signInWithProvider } = useAuth()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const next = safeNext(params.get('next'))
  const [formError, setFormError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [oauthBusy, setOauthBusy] = useState(false)
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<SignupValues>({ resolver: zodResolver(signupSchema) })
  const pwd = watch('password') ?? ''
  const strength = [pwd.length >= 8, /[A-Za-z]/.test(pwd) && /\d/.test(pwd), /[^A-Za-z0-9]/.test(pwd) || pwd.length >= 12].filter(Boolean).length

  const onSubmit = async (v: SignupValues) => {
    setFormError(null)
    try {
      const { needsConfirmation } = await signUp(v.email, v.password, v.displayName)
      if (needsConfirmation) setSentTo(v.email)
      else { toast.success('Account created — enjoy the show!'); navigate(next, { replace: true }) }
    } catch (e) {
      setFormError(errorMessage(e))
    }
  }

  if (sentTo) {
    return (
      <AuthShell seoTitle="Check your email" title="Check your inbox">
        <div className="space-y-4 text-center">
          <MailCheck className="mx-auto h-14 w-14 text-accent" aria-hidden />
          <p className="text-muted">We sent a confirmation link to <strong className="text-fg">{sentTo}</strong>. Click it to activate your account.</p>
          <Link to="/login" className="inline-block text-sm font-semibold text-accent hover:underline">Back to sign in</Link>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell seoTitle="Create account" title="Create your account" subtitle={<>Already have one? <Link className="font-semibold text-accent hover:underline" to="/login">Sign in</Link></>}>
      <SocialButtons disabled={oauthBusy || isSubmitting} onProvider={async (p) => {
        setOauthBusy(true)
        try { sessionStorage.setItem(NEXT_KEY, next) } catch { /* ignore */ }
        try { await signInWithProvider(p) } catch (e) { setFormError(errorMessage(e)); setOauthBusy(false) }
      }} />
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input label="Display name" autoComplete="nickname" {...register('displayName')} error={errors.displayName?.message} />
        <Input label="Email" type="email" autoComplete="email" inputMode="email" {...register('email')} error={errors.email?.message} />
        <div>
          <Input label="Password" type="password" autoComplete="new-password" {...register('password')} error={errors.password?.message} hint="8+ characters with a letter and a number" />
          {pwd && (
            <div className="mt-2 flex gap-1" aria-label={`Password strength: ${['weak', 'weak', 'okay', 'strong'][strength]}`}>
              {[0, 1, 2].map((i) => <span key={i} className={`h-1 flex-1 rounded-full ${i < strength ? (strength === 3 ? 'bg-success' : strength === 2 ? 'bg-gold' : 'bg-danger') : 'bg-surface-2'}`} />)}
            </div>
          )}
        </div>
        <Input label="Confirm password" type="password" autoComplete="new-password" {...register('confirm')} error={errors.confirm?.message} />
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" {...register('terms')} className="mt-0.5 h-4 w-4 accent-[var(--accent)]" />
          <span className="text-muted">I agree to the <Link to="/about" className="text-accent hover:underline">terms and privacy policy</Link>.</span>
        </label>
        {errors.terms && <p role="alert" className="text-sm text-danger">{errors.terms.message}</p>}
        {formError && <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">{formError}</p>}
        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>Create account</Button>
      </form>
    </AuthShell>
  )
}
