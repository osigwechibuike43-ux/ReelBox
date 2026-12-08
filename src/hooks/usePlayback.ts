import { useCallback, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/context/AuthContext'
import { getProgress, saveProgress } from '@/services/library'
import type { PlaySource } from '@/types/db'

const LOCAL_KEY = 'reelbox-progress'

function readLocal(key: string): number {
  try {
    const all = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '{}') as Record<string, number>
    return Number(all[key]) || 0
  } catch {
    return 0
  }
}
function writeLocal(key: string, pos: number) {
  try {
    const all = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '{}') as Record<string, number>
    all[key] = pos
    const keys = Object.keys(all)
    if (keys.length > 100) for (const k of keys.slice(0, keys.length - 100)) delete all[k]
    localStorage.setItem(LOCAL_KEY, JSON.stringify(all))
  } catch { /* storage unavailable */ }
}

/** Resume position + progress saving: Supabase for signed-in users, localStorage for guests. */
export function usePlayback(source: PlaySource, sourceId: string, meta: { title: string; poster_url: string | null } | null) {
  const { user, loading } = useAuth()
  const qc = useQueryClient()
  const localKey = `${source}:${sourceId}`
  const failures = useRef(0)

  const resume = useQuery({
    queryKey: ['me', 'progress', user?.id, source, sourceId],
    queryFn: async () => (await getProgress(user!.id, source, sourceId))?.position_seconds ?? 0,
    enabled: Boolean(user && sourceId),
    staleTime: 0,
  })

  const ready = !loading && (!user || !resume.isLoading)
  const startAt = user ? Number(resume.data ?? 0) : readLocal(localKey)

  const onProgress = useCallback((position: number, duration: number) => {
    // Treat the last 3% as finished so it drops out of "Continue watching".
    const pos = position >= duration * 0.97 ? duration : position
    writeLocal(localKey, pos >= duration ? 0 : pos)
    if (!user || !meta || failures.current > 3) return
    saveProgress({ user_id: user.id, source, source_id: sourceId, title: meta.title.slice(0, 300), poster_url: meta.poster_url?.startsWith('https://') ? meta.poster_url : null, position_seconds: pos, duration_seconds: duration })
      .then(() => { failures.current = 0; void qc.invalidateQueries({ queryKey: ['me', 'history'] }) })
      .catch(() => { failures.current += 1 })
  }, [user, meta, source, sourceId, localKey, qc])

  return { ready, startAt, onProgress }
}
