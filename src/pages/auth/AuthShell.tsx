import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Logo } from '@/components/layout/Logo'
import { Seo } from '@/components/layout/Seo'
import { backdropUrl } from '@/lib/utils'
import { getList } from '@/services/tmdb'

export function AuthShell({ title, subtitle, children, seoTitle }: { title: string; subtitle?: ReactNode; children: ReactNode; seoTitle: string }) {
  const { data } = useQuery({ queryKey: ['list', 'trending', 1], queryFn: ({ signal }) => getList('trending', 1, signal), staleTime: Infinity })
  const bg = data?.results.find((r) => r.backdrop_path)?.backdrop_path

  return (
    <div className="relative flex min-h-dvh items-center justify-center px-4 py-10">
      <Seo title={seoTitle} noindex />
      {bg && <img src={backdropUrl(bg, 'w1280') ?? ''} alt="" aria-hidden className="absolute inset-0 -z-10 h-full w-full object-cover opacity-30 blur-[2px]" />}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-bg/60 via-bg/85 to-bg" />
      <main className="w-full max-w-md">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="rounded-3xl border border-line bg-surface/95 p-6 shadow-2xl backdrop-blur sm:p-8">
          <h1 className="text-2xl font-extrabold">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </main>
    </div>
  )
}

export function SocialButtons({ onProvider, disabled }: { onProvider: (p: 'google' | 'github') => void; disabled?: boolean }) {
  const cls = 'flex h-11 w-full items-center justify-center gap-2 rounded-full border border-line bg-surface text-sm font-semibold transition hover:bg-surface-2 disabled:opacity-50'
  return (
    <div className="space-y-3">
      <button type="button" className={cls} onClick={() => onProvider('google')} disabled={disabled}>
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.77.42 3.45 1.18 4.94l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.5 10.5 0 0 0 12 1 11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/></svg>
        Continue with Google
      </button>
      <button type="button" className={cls} onClick={() => onProvider('github')} disabled={disabled}>
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z"/></svg>
        Continue with GitHub
      </button>
      <div className="flex items-center gap-3 py-2 text-xs uppercase tracking-wider text-muted"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
    </div>
  )
}
