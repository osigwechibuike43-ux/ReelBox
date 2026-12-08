import { APP_NAME } from '@/lib/config'

/** Shown instead of the app when Supabase env vars are missing, so misconfiguration is obvious. */
export function SetupScreen() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-6">
      <h1 className="text-3xl font-extrabold">{APP_NAME} needs configuration</h1>
      <p className="text-muted">Create a <code className="rounded bg-surface-2 px-1.5">.env</code> file from <code className="rounded bg-surface-2 px-1.5">.env.example</code> and set:</p>
      <pre className="overflow-x-auto rounded-xl bg-surface-2 p-4 text-sm">VITE_SUPABASE_URL=…{'\n'}VITE_SUPABASE_ANON_KEY=…</pre>
      <p className="text-sm text-muted">Then restart the dev server. See README.md for the full setup (database migration, Edge Functions and TMDB token).</p>
    </main>
  )
}
