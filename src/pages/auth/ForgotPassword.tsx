import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { useAuth } from '@/context/AuthContext'
import { errorMessage } from '@/lib/utils'
import { AuthShell } from './AuthShell'
import { forgotSchema, type ForgotValues } from './schemas'

export default function ForgotPassword() {
  const { sendPasswordReset } = useAuth()
  const [sent, setSent] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ForgotValues>({ resolver: zodResolver(forgotSchema) })

  return (
    <AuthShell seoTitle="Reset password" title="Reset your password" subtitle="We’ll email you a secure link to choose a new one.">
      {sent ? (
        <div className="space-y-4 text-center">
          <MailCheck className="mx-auto h-14 w-14 text-accent" aria-hidden />
          <p className="text-muted">If an account exists for that email, a reset link is on its way.</p>
          <Link to="/login" className="inline-block text-sm font-semibold text-accent hover:underline">Back to sign in</Link>
        </div>
      ) : (
        <form noValidate className="space-y-4" onSubmit={handleSubmit(async (v) => {
          setFormError(null)
          try { await sendPasswordReset(v.email); setSent(true) } catch (e) { setFormError(errorMessage(e)) }
        })}>
          <Input label="Email" type="email" autoComplete="email" {...register('email')} error={errors.email?.message} />
          {formError && <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">{formError}</p>}
          <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>Send reset link</Button>
          <p className="text-center text-sm"><Link to="/login" className="text-accent hover:underline">Back to sign in</Link></p>
        </form>
      )}
    </AuthShell>
  )
}
