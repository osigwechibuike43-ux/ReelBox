import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ImageOff } from 'lucide-react'
import { Select } from '@/components/ui/Field'
import { RatingBadge } from '@/components/ui/Rating'
import { Skeleton } from '@/components/ui/States'
import { backdropUrl, formatDate, formatRuntime } from '@/lib/utils'
import { getSeason } from '@/services/tmdb'
import type { SeasonSummary } from '@/types/tmdb'

export function SeasonBrowser({ tvId, seasons }: { tvId: number; seasons: SeasonSummary[] }) {
  const ordered = [...seasons].sort((a, b) => (a.season_number === 0 ? 1 : b.season_number === 0 ? -1 : a.season_number - b.season_number))
  const [season, setSeason] = useState(ordered[0]?.season_number ?? 1)
  const [expanded, setExpanded] = useState(false)
  const query = useQuery({ queryKey: ['tv', tvId, 'season', season], queryFn: ({ signal }) => getSeason(tvId, season, signal) })
  const episodes = query.data?.episodes ?? []
  const visible = expanded ? episodes : episodes.slice(0, 8)

  return (
    <section aria-labelledby="episodes-heading">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="episodes-heading" className="text-xl font-bold">Episodes</h2>
        <Select aria-label="Season" value={season} onChange={(e) => { setSeason(Number(e.target.value)); setExpanded(false) }} wrapClassName="w-56">
          {ordered.map((s) => <option key={s.id} value={s.season_number}>{s.name} ({s.episode_count} ep)</option>)}
        </Select>
      </div>
      {query.isLoading ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : query.isError ? (
        <p className="text-sm text-danger">Couldn’t load this season. <button className="underline" onClick={() => void query.refetch()}>Retry</button></p>
      ) : episodes.length === 0 ? (
        <p className="text-sm text-muted">No episode information yet.</p>
      ) : (
        <>
          <ol className="space-y-3">
            {visible.map((ep) => (
              <li key={ep.id} className="flex gap-4 rounded-2xl border border-line bg-surface p-3">
                <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-xl bg-surface-2 sm:w-48">
                  {ep.still_path ? <img src={backdropUrl(ep.still_path, 'w780')!} alt="" loading="lazy" className="h-full w-full object-cover" />
                    : <ImageOff className="absolute inset-0 m-auto h-6 w-6 text-muted" aria-hidden />}
                  <span className="absolute left-1.5 top-1.5 rounded bg-black/70 px-1.5 text-xs font-bold text-white">E{ep.episode_number}</span>
                </div>
                <div className="min-w-0 py-1">
                  <h3 className="line-clamp-1 font-semibold">{ep.name}</h3>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-muted">
                    {ep.air_date && <span>{formatDate(ep.air_date)}</span>}
                    {ep.runtime ? <span>{formatRuntime(ep.runtime)}</span> : null}
                    <RatingBadge value={ep.vote_average} className="text-xs" />
                  </p>
                  {ep.overview && <p className="mt-1.5 line-clamp-2 text-sm text-muted sm:line-clamp-3">{ep.overview}</p>}
                </div>
              </li>
            ))}
          </ol>
          {episodes.length > 8 && (
            <button className="mt-4 text-sm font-semibold text-accent hover:underline" onClick={() => setExpanded((x) => !x)}>
              {expanded ? 'Show fewer episodes' : `Show all ${episodes.length} episodes`}
            </button>
          )}
        </>
      )}
    </section>
  )
}
