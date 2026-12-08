import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext'
import { addToWatchlist, getWatchlist, removeFromWatchlist } from '@/services/library'
import type { WatchlistEntry } from '@/types/db'
import type { MediaType } from '@/types/tmdb'
import { errorMessage } from '@/lib/utils'

export const watchlistKey = (userId?: string) => ['me', 'watchlist', userId] as const

export function useWatchlist() {
  const { user } = useAuth()
  return useQuery({
    queryKey: watchlistKey(user?.id),
    queryFn: () => getWatchlist(user!.id),
    enabled: Boolean(user),
    staleTime: 60_000,
  })
}

export interface WatchlistTarget { media_type: MediaType; tmdb_id: number; title: string; poster_path: string | null }

export function useToggleWatchlist() {
  const { user } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ target, saved }: { target: WatchlistTarget; saved: boolean }) => {
      if (!user) throw new Error('Sign in to use your watchlist')
      if (saved) await removeFromWatchlist(user.id, target.media_type, target.tmdb_id)
      else await addToWatchlist({ ...target, user_id: user.id })
    },
    onMutate: async ({ target, saved }) => {
      const key = watchlistKey(user?.id)
      await qc.cancelQueries({ queryKey: key })
      const previous = qc.getQueryData<WatchlistEntry[]>(key)
      qc.setQueryData<WatchlistEntry[]>(key, (old = []) =>
        saved
          ? old.filter((e) => !(e.media_type === target.media_type && e.tmdb_id === target.tmdb_id))
          : [{ ...target, user_id: user?.id ?? '', added_at: new Date().toISOString() }, ...old])
      return { previous }
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(watchlistKey(user?.id), ctx.previous)
      toast.error(errorMessage(err))
    },
    onSuccess: (_d, { saved, target }) => toast.success(saved ? `Removed “${target.title}”` : `Added “${target.title}” to your list`),
    onSettled: () => qc.invalidateQueries({ queryKey: watchlistKey(user?.id) }),
  })
}
