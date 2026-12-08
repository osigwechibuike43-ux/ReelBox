import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { Spinner } from '@/components/ui/States'
import { useAuth } from '@/context/AuthContext'
import { errorMessage } from '@/lib/utils'
import { AuthShell } from './AuthShell'
import { resetSchema, type ResetValues } from './schemas'

export default function ResetPassword() {
  const { user, loading, updatePassword } = useAuth()
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)
  const [waited, setWaited] = useState(false)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ResetValues>({ resolver: zodResolver(resetSchema) })

  // Give Supabase a moment to exchange the recovery code in the URL for a session.
  useEffect(() => { const t = setTimeout(() => setWaited(true), 2500); return () => clearTimeout(t) }, [])

  return (
    <AuthShell seoTitle="Choose a new password" title="Choose a new password">
      {!user && (loading || !waited) ? <Spinner /> : !user ? (
        <div className="space-y-3 text-center">
          <p className="text-muted">This reset link is invalid or has expired.</p>
          <Link to="/forgot-password" className="font-semibold text-accent hover:underline">Request a new link</Link>
        </div>
      ) : (
        <form noValidate className="space-y-4" onSubmit={handleSubmit(async (v) => {
          setFormError(null)
          try { await updatePassword(v.password); toast.success('Password updated'); navigate('/', { replace: true }) } catch (e) { setFormError(errorMessage(e)) }
        })}>
          <Input label="New password" type="password" autoComplete="new-password" {...register('password')} error={errors.password?.message} hint="8+ characters with a letter and a number" />
          <Input label="Confirm new password" type="password" autoComplete="new-password" {...register('confirm')} error={errors.confirm?.message} />
          {formError && <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">{formError}</p>}
          <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>Update password</Button>
        </form>
      )}
    </AuthShell>
  )
}
