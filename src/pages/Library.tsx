import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bookmark, History, Star, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Seo } from '@/components/layout/Seo'
import { ContinueCard } from '@/components/media/LibraryRows'
import { MediaCard, Poster } from '@/components/media/MediaCard'
import { gridClass, GridSkeleton } from '@/components/media/MediaGrid'
import { Button } from '@/components/ui/Button'
import { buttonClass } from '@/components/ui/buttonClass'
import { RatingBadge } from '@/components/ui/Rating'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { useAuth } from '@/context/AuthContext'
import { useToggleWatchlist, useWatchlist } from '@/hooks/useWatchlist'
import { cn, errorMessage, formatDate, posterUrl } from '@/lib/utils'
import { clearHistory, getHistory, getMyReviews, removeHistory } from '@/services/library'

type Tab = 'list' | 'history' | 'reviews'
const TABS: { id: Tab; label: string; icon: typeof Bookmark }[] = [
  { id: 'list', label: 'My List', icon: Bookmark },
  { id: 'history', label: 'Watch history', icon: History },
  { id: 'reviews', label: 'My reviews', icon: Star },
]

export default function Library() {
  const { user } = useAuth()
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>('list')
  const [mediaFilter, setMediaFilter] = useState<'all' | 'movie' | 'tv'>('all')

  const watchlist = useWatchlist()
  const toggle = useToggleWatchlist()
  const history = useQuery({ queryKey: ['me', 'history', user?.id, 'all'], queryFn: () => getHistory(user!.id, 100), enabled: tab === 'history' })
  const reviews = useQuery({ queryKey: ['me', 'reviews', user?.id], queryFn: () => getMyReviews(user!.id), enabled: tab === 'reviews' })

  const removeOne = useMutation({
    mutationFn: (h: { source: 'archive' | 'upload'; source_id: string }) => removeHistory(user!.id, h.source, h.source_id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me', 'history'] }),
    onError: (e) => toast.error(errorMessage(e)),
  })
  const clearAll = useMutation({
    mutationFn: () => clearHistory(user!.id),
    onSuccess: () => { toast.success('History cleared'); void qc.invalidateQueries({ queryKey: ['me', 'history'] }) },
    onError: (e) => toast.error(errorMessage(e)),
  })

  const list = (watchlist.data ?? []).filter((e) => mediaFilter === 'all' || e.media_type === mediaFilter)

  return (
    <div className="container-page pb-10 pt-24">
      <Seo title="My List" noindex />
      <h1 className="mb-6 text-3xl font-extrabold sm:text-4xl">Your library</h1>
      <div className="scrollbar-none mb-8 flex gap-2 overflow-x-auto border-b border-line" role="tablist">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={cn('-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition', tab === id ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-fg')}>
            <Icon className="h-4 w-4" aria-hidden />{label}
            {id === 'list' && watchlist.data ? <span className="rounded-full bg-surface-2 px-2 text-xs">{watchlist.data.length}</span> : null}
          </button>
        ))}
      </div>

      {tab === 'list' && (
        watchlist.isLoading ? <GridSkeleton count={12} /> : watchlist.isError ? <ErrorState message={watchlist.error.message} onRetry={() => void watchlist.refetch()} /> : (
          <>
            {(watchlist.data?.length ?? 0) > 0 && (
              <div className="mb-6 flex gap-1 rounded-full bg-surface-2 p-1 w-fit" role="group" aria-label="Filter">
                {(['all', 'movie', 'tv'] as const).map((f) => (
                  <button key={f} aria-pressed={mediaFilter === f} onClick={() => setMediaFilter(f)}
                    className={cn('rounded-full px-4 py-1.5 text-sm font-medium', mediaFilter === f ? 'bg-accent text-accent-fg' : 'text-muted hover:text-fg')}>{f === 'all' ? 'All' : f === 'movie' ? 'Movies' : 'TV'}</button>
                ))}
              </div>
            )}
            {list.length === 0 ? (
              <EmptyState icon={<Bookmark className="h-7 w-7" aria-hidden />} title="Your list is empty" message="Tap “My List” on any title to save it for later."
                action={<Link to="/movies" className={buttonClass('primary')}>Browse movies</Link>} />
            ) : (
              <div className={gridClass}>
                {list.map((e) => (
                  <div key={`${e.media_type}-${e.tmdb_id}`} className="relative">
                    <MediaCard item={{ id: e.tmdb_id, media_type: e.media_type, title: e.title, poster_path: e.poster_path, backdrop_path: null, overview: '', date: '', vote_average: 0, vote_count: 0, genre_ids: [] }} />
                    <button aria-label={`Remove ${e.title} from My List`} onClick={() => toggle.mutate({ target: e, saved: true })}
                      className="absolute bottom-14 right-2 grid h-8 w-8 place-items-center rounded-full bg-black/70 text-white backdrop-blur hover:bg-danger"><X className="h-4 w-4" aria-hidden /></button>
                  </div>
                ))}
              </div>
            )}
          </>
        )
      )}

      {tab === 'history' && (
        history.isLoading ? <GridSkeleton count={6} /> : history.isError ? <ErrorState message={history.error.message} onRetry={() => void history.refetch()} /> :
        !history.data?.length ? (
          <EmptyState icon={<History className="h-7 w-7" aria-hidden />} title="Nothing watched yet" message="Films you play on ReelBox appear here so you can pick up where you left off."
            action={<Link to="/free" className={buttonClass('primary')}>Watch something free</Link>} />
        ) : (
          <>
            <div className="mb-6 flex justify-end">
              <Button variant="outline" size="sm" loading={clearAll.isPending} onClick={() => { if (window.confirm('Clear your entire watch history?')) clearAll.mutate() }}>
                <Trash2 className="h-4 w-4" aria-hidden />Clear history
              </Button>
            </div>
            <div className={gridClass}>
              {history.data.map((h) => (
                <div key={`${h.source}-${h.source_id}`} className="relative">
                  <ContinueCard entry={h} />
                  <p className="text-xs text-muted">{formatDate(h.updated_at)}</p>
                  <button aria-label={`Remove ${h.title} from history`} onClick={() => removeOne.mutate(h)}
                    className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/70 text-white backdrop-blur hover:bg-danger"><X className="h-4 w-4" aria-hidden /></button>
                </div>
              ))}
            </div>
          </>
        )
      )}

      {tab === 'reviews' && (
        reviews.isLoading ? <div className="skeleton h-40 rounded-2xl" /> : reviews.isError ? <ErrorState message={reviews.error.message} onRetry={() => void reviews.refetch()} /> :
        !reviews.data?.length ? (
          <EmptyState icon={<Star className="h-7 w-7" aria-hidden />} title="No reviews yet" message="Rate titles you’ve watched to keep track and help others decide." />
        ) : (
          <ul className="max-w-3xl space-y-3">
            {reviews.data.map((r) => (
              <li key={r.id}>
                <Link to={`/${r.media_type}/${r.tmdb_id}`} className="group flex gap-4 rounded-2xl border border-line bg-surface p-3 transition hover:border-accent">
                  <Poster src={posterUrl(r.poster_path, 'w185')} alt={r.title} className="w-16 shrink-0" />
                  <div className="min-w-0 py-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-semibold group-hover:text-accent">{r.title}</span>
                      <RatingBadge value={r.rating} />
                      <span className="text-xs text-muted">{formatDate(r.updated_at)}</span>
                    </div>
                    {r.body && <p className="mt-1.5 line-clamp-3 whitespace-pre-line text-sm text-muted">{r.body}</p>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  )
}
