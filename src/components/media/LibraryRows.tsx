import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Play } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useInView } from '@/hooks/useInView'
import { useWatchlist } from '@/hooks/useWatchlist'
import { searchArchive } from '@/services/archive'
import { getHistory } from '@/services/library'
import { listPublishedVideos } from '@/services/videos'
import type { HistoryEntry } from '@/types/db'
import { cn } from '@/lib/utils'
import { FreeFilmCard } from './FreeFilmCard'
import { MediaCard, MediaCardSkeleton, Poster } from './MediaCard'
import { Row, rowItemClass } from './Row'

const historyHref = (h: Pick<HistoryEntry, 'source' | 'source_id'>) =>
  h.source === 'archive' ? `/watch/free/${encodeURIComponent(h.source_id)}` : `/watch/v/${encodeURIComponent(h.source_id)}`

export function ContinueCard({ entry, className }: { entry: HistoryEntry; className?: string }) {
  const pct = entry.duration_seconds ? Math.min(100, (entry.position_seconds / entry.duration_seconds) * 100) : 0
  return (
    <Link to={historyHref(entry)} className={cn('group block', className)} aria-label={`Continue watching ${entry.title}`}>
      <div className="relative">
        <Poster src={entry.poster_url} alt={entry.title} />
        <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/30 opacity-0 transition group-hover:opacity-100">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-accent text-accent-fg"><Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden /></span>
        </div>
        <div className="absolute inset-x-2 bottom-2 h-1 overflow-hidden rounded-full bg-white/30" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Watched">
          <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <h3 className="mt-2 line-clamp-1 text-sm font-semibold group-hover:text-accent">{entry.title}</h3>
    </Link>
  )
}

export function ContinueWatchingRow() {
  const { user } = useAuth()
  const { data } = useQuery({ queryKey: ['me', 'history', user?.id], queryFn: () => getHistory(user!.id, 20), enabled: Boolean(user) })
  const items = (data ?? []).filter((h) => !h.duration_seconds || h.position_seconds < h.duration_seconds * 0.95)
  if (!user || items.length === 0) return null
  return (
    <Row title="Continue watching" href="/library">
      {items.map((h) => <ContinueCard key={`${h.source}-${h.source_id}`} entry={h} className={rowItemClass} />)}
    </Row>
  )
}

export function MyListRow() {
  const { data } = useWatchlist()
  if (!data?.length) return null
  return (
    <Row title="My List" href="/library">
      {data.slice(0, 20).map((e) => (
        <MediaCard key={`${e.media_type}-${e.tmdb_id}`} className={rowItemClass}
          item={{ id: e.tmdb_id, media_type: e.media_type, title: e.title, poster_path: e.poster_path, backdrop_path: null, overview: '', date: '', vote_average: 0, vote_count: 0, genre_ids: [] }} />
      ))}
    </Row>
  )
}

export function FreeFilmsRow({ title = 'Watch free now', genre }: { title?: string; genre?: string }) {
  const { ref, inView } = useInView<HTMLDivElement>('400px', true)
  const { data, isLoading, isError } = useQuery({
    queryKey: ['archive', 'search', { genre, sort: 'popular' }, 1],
    queryFn: ({ signal }) => searchArchive({ genre, sort: 'popular' }, 1, signal),
    enabled: inView,
  })
  if (isError) return null
  return (
    <div ref={ref} className="min-h-[300px]">
      <Row title={title} subtitle="Full-length public-domain films — no subscription needed" href={genre ? `/free?genre=${encodeURIComponent(genre)}` : '/free'}>
        {!inView || isLoading || !data
          ? Array.from({ length: 8 }, (_, i) => <div key={i} className={rowItemClass}><MediaCardSkeleton /></div>)
          : data.results.map((f) => <FreeFilmCard key={f.id} film={f} className={rowItemClass} />)}
      </Row>
    </div>
  )
}

export function OriginalsRow() {
  const { data } = useQuery({ queryKey: ['videos', 'published'], queryFn: () => listPublishedVideos(30) })
  if (!data?.length) return null
  return (
    <Row title={`Streaming on ReelBox`} subtitle="Licensed titles you can watch right here">
      {data.map((v) => (
        <Link key={v.id} to={`/watch/v/${v.slug}`} className={cn('group block', rowItemClass)}>
          <Poster src={v.poster_url} alt={v.title} />
          <h3 className="mt-2 line-clamp-1 text-sm font-semibold group-hover:text-accent">{v.title}</h3>
          <p className="text-xs text-muted">{v.release_year ?? 'New'}</p>
        </Link>
      ))}
    </Row>
  )
}
