import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Eye, EyeOff } from 'lucide-react'
import { safeNext } from '@/components/layout/Guards'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { useAuth } from '@/context/AuthContext'
import { errorMessage } from '@/lib/utils'
import { AuthShell, SocialButtons } from './AuthShell'
import { loginSchema, type LoginValues } from './schemas'

const NEXT_KEY = 'reelbox-auth-next'

export default function Login() {
  const { signIn, signInWithProvider } = useAuth()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const next = safeNext(params.get('next'))
  const [show, setShow] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [oauthBusy, setOauthBusy] = useState(false)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) })

  const onSubmit = async (v: LoginValues) => {
    setFormError(null)
    try {
      await signIn(v.email, v.password)
      toast.success('Welcome back!')
      navigate(next, { replace: true })
    } catch (e) {
      setFormError(errorMessage(e))
    }
  }

  const onProvider = async (p: 'google' | 'github') => {
    setOauthBusy(true)
    try { sessionStorage.setItem(NEXT_KEY, next) } catch { /* ignore */ }
    try { await signInWithProvider(p) } catch (e) { setFormError(errorMessage(e)); setOauthBusy(false) }
  }

  return (
    <AuthShell seoTitle="Sign in" title="Welcome back" subtitle={<>New to ReelBox? <Link className="font-semibold text-accent hover:underline" to={`/signup${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`}>Create an account</Link></>}>
      <SocialButtons onProvider={onProvider} disabled={oauthBusy || isSubmitting} />
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input label="Email" type="email" autoComplete="email" inputMode="email" {...register('email')} error={errors.email?.message} />
        <div className="relative">
          <Input label="Password" type={show ? 'text' : 'password'} autoComplete="current-password" {...register('password')} error={errors.password?.message} className="pr-12" />
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-[34px] grid h-8 w-8 place-items-center rounded-full text-muted hover:text-fg">
            {show ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
          </button>
        </div>
        <div className="flex justify-end"><Link to="/forgot-password" className="text-sm font-medium text-accent hover:underline">Forgot password?</Link></div>
        {formError && <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">{formError}</p>}
        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>Sign in</Button>
      </form>
    </AuthShell>
  )
}

export { NEXT_KEY }
