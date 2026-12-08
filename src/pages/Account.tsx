import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Camera, Monitor, Moon, Sun } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import { Seo } from '@/components/layout/Seo'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Field'
import { useAuth } from '@/context/AuthContext'
import { useTheme, type ThemePref } from '@/context/ThemeContext'
import { cn, errorMessage } from '@/lib/utils'
import { updateProfile, uploadAvatar } from '@/services/profile'
import { passwordSchema } from './auth/schemas'

const REGIONS = ['NG', 'GH', 'KE', 'ZA', 'EG', 'US', 'GB', 'CA', 'IE', 'AU', 'IN', 'FR', 'DE', 'ES', 'IT', 'NL', 'BR', 'MX', 'JP', 'KR']
const regionName = (c: string) => { try { return new Intl.DisplayNames(undefined, { type: 'region' }).of(c) ?? c } catch { return c } }

const profileSchema = z.object({
  display_name: z.string().trim().min(2, 'At least 2 characters').max(60),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,24}$/, '3–24 lowercase letters, numbers or _').or(z.literal('')),
  region: z.string().regex(/^[A-Z]{2}$/),
})
type ProfileValues = z.infer<typeof profileSchema>
const pwSchema = z.object({ password: passwordSchema, confirm: z.string() }).refine((d) => d.password === d.confirm, { path: ['confirm'], message: 'Passwords don’t match' })
type PwValues = z.infer<typeof pwSchema>

const MAX_AVATAR = 2 * 1024 * 1024

export default function Account() {
  const { user, profile, refreshProfile, updatePassword } = useAuth()
  const { pref, setPref } = useTheme()
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    values: { display_name: profile?.display_name ?? '', username: profile?.username ?? '', region: profile?.region ?? 'NG' },
  })
  const pw = useForm<PwValues>({ resolver: zodResolver(pwSchema) })
  const isOAuthOnly = user?.app_metadata.provider && user.app_metadata.provider !== 'email'

  const onAvatar = async (file?: File) => {
    if (!file || !user) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return toast.error('Use a JPG, PNG or WebP image')
    if (file.size > MAX_AVATAR) return toast.error('Image must be under 2 MB')
    setUploading(true)
    try {
      const url = await uploadAvatar(user.id, file)
      await updateProfile(user.id, { avatar_url: url })
      await refreshProfile()
      toast.success('Profile photo updated')
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const themes: { id: ThemePref; label: string; icon: typeof Sun }[] = [
    { id: 'dark', label: 'Dark', icon: Moon }, { id: 'light', label: 'Light', icon: Sun }, { id: 'system', label: 'System', icon: Monitor },
  ]
  const card = 'rounded-3xl border border-line bg-surface p-5 sm:p-7'

  return (
    <div className="container-page max-w-3xl pb-10 pt-24">
      <Seo title="Account settings" noindex />
      <h1 className="mb-8 text-3xl font-extrabold">Account settings</h1>
      <div className="space-y-6">
        <section className={card} aria-labelledby="profile-h">
          <h2 id="profile-h" className="mb-5 text-lg font-bold">Profile</h2>
          <div className="mb-6 flex items-center gap-4">
            <div className="relative">
              <Avatar name={profile?.display_name ?? user?.email ?? 'U'} url={profile?.avatar_url} size={72} />
              <button onClick={() => fileRef.current?.click()} disabled={uploading} aria-label="Change profile photo"
                className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full bg-accent text-accent-fg shadow disabled:opacity-60"><Camera className="h-4 w-4" aria-hidden /></button>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => void onAvatar(e.target.files?.[0])} />
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold">{user?.email}</p>
              <p className="text-sm text-muted">{uploading ? 'Uploading…' : 'JPG, PNG or WebP, up to 2 MB'}</p>
            </div>
          </div>
          <form noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={form.handleSubmit(async (v) => {
            try {
              await updateProfile(user!.id, { display_name: v.display_name, username: v.username || null, region: v.region })
              await refreshProfile()
              toast.success('Profile saved')
            } catch (e) { toast.error(errorMessage(e)) }
          })}>
            <Input label="Display name" {...form.register('display_name')} error={form.formState.errors.display_name?.message} />
            <Input label="Username" placeholder="moviebuff_42" {...form.register('username')} error={form.formState.errors.username?.message} />
            <Select label="Country (for “Where to watch”)" {...form.register('region')} wrapClassName="sm:col-span-2">
              {REGIONS.map((r) => <option key={r} value={r}>{regionName(r)}</option>)}
            </Select>
            <div className="sm:col-span-2"><Button type="submit" loading={form.formState.isSubmitting} disabled={!form.formState.isDirty}>Save changes</Button></div>
          </form>
        </section>

        <section className={card} aria-labelledby="appearance-h">
          <h2 id="appearance-h" className="mb-5 text-lg font-bold">Appearance</h2>
          <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Theme">
            {themes.map(({ id, label, icon: Icon }) => (
              <button key={id} role="radio" aria-checked={pref === id} onClick={() => setPref(id)}
                className={cn('flex flex-col items-center gap-2 rounded-2xl border p-4 text-sm font-medium transition', pref === id ? 'border-accent bg-accent/10 text-accent' : 'border-line hover:bg-surface-2')}>
                <Icon className="h-5 w-5" aria-hidden />{label}
              </button>
            ))}
          </div>
        </section>

        <section className={card} aria-labelledby="security-h">
          <h2 id="security-h" className="mb-1 text-lg font-bold">Password</h2>
          <p className="mb-5 text-sm text-muted">{isOAuthOnly ? `You signed in with ${user?.app_metadata.provider}. You can also set a password to sign in with email.` : 'Choose a strong password you don’t use elsewhere.'}</p>
          <form noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={pw.handleSubmit(async (v) => {
            try { await updatePassword(v.password); pw.reset(); toast.success('Password updated') } catch (e) { toast.error(errorMessage(e)) }
          })}>
            <Input label="New password" type="password" autoComplete="new-password" {...pw.register('password')} error={pw.formState.errors.password?.message} />
            <Input label="Confirm password" type="password" autoComplete="new-password" {...pw.register('confirm')} error={pw.formState.errors.confirm?.message} />
            <div className="sm:col-span-2"><Button type="submit" variant="outline" loading={pw.formState.isSubmitting}>Update password</Button></div>
          </form>
        </section>
      </div>
    </div>
  )
}
