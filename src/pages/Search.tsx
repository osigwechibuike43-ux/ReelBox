import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { Search as SearchIcon, User } from 'lucide-react'
import { Seo } from '@/components/layout/Seo'
import { FreeFilmCard } from '@/components/media/FreeFilmCard'
import { GridSkeleton, MediaGrid } from '@/components/media/MediaGrid'
import { MediaRow } from '@/components/media/MediaRow'
import { Row, rowItemClass } from '@/components/media/Row'
import { LoadMore } from '@/components/ui/LoadMore'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { useDebounce } from '@/hooks/useDebounce'
import { cn, profileUrl } from '@/lib/utils'
import { searchArchive } from '@/services/archive'
import { searchMulti } from '@/services/tmdb'

type Tab = 'all' | 'movie' | 'tv'

export default function Search() {
  const [params, setParams] = useSearchParams()
  const urlQ = params.get('q') ?? ''
  const [input, setInput] = useState(urlQ)
  const [syncedQ, setSyncedQ] = useState(urlQ)
  // External navigation (e.g. navbar search) updates the box; our own debounced writes match so they're no-ops.
  if (syncedQ !== urlQ) { setSyncedQ(urlQ); if (urlQ !== input.trim()) setInput(urlQ) }
  const [tab, setTab] = useState<Tab>('all')
  const q = useDebounce(input.trim().slice(0, 100), 350)

  useEffect(() => {
    if (q !== urlQ) setParams(q ? { q } : {}, { replace: true })
  }, [q, urlQ, setParams])

  const results = useInfiniteQuery({
    queryKey: ['search', q],
    queryFn: ({ pageParam, signal }) => searchMulti(q, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < Math.min(last.total_pages, 50) ? last.page + 1 : undefined),
    enabled: q.length >= 2,
  })
  const free = useQuery({
    queryKey: ['archive', 'search', { q, sort: 'popular' }, 1],
    queryFn: ({ signal }) => searchArchive({ q, sort: 'popular' }, 1, signal),
    enabled: q.length >= 2,
  })

  const media = useMemo(() => {
    const seen = new Set<string>()
    return (results.data?.pages.flatMap((p) => p.media) ?? [])
      .filter((m) => tab === 'all' || m.media_type === tab)
      .filter((m) => { const k = `${m.media_type}-${m.id}`; return seen.has(k) ? false : (seen.add(k), true) })
  }, [results.data, tab])
  const people = results.data?.pages[0]?.people ?? []
  const loadMore = useCallback(() => void results.fetchNextPage(), [results])

  return (
    <div className="container-page pb-10 pt-24">
      <Seo title={q ? `Search: ${q}` : 'Search'} noindex={Boolean(q)} />
      <h1 className="sr-only">Search</h1>
      <label className="relative mb-6 block">
        <span className="sr-only">Search movies, TV shows and people</span>
        <SearchIcon className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden />
        <input autoFocus type="search" value={input} onChange={(e) => setInput(e.target.value)} maxLength={100}
          placeholder="Search movies, TV shows, people…"
          className="h-14 w-full rounded-2xl border border-line bg-surface pl-14 pr-5 text-lg focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25" />
      </label>

      {q.length < 2 ? (
        <div className="-mx-4 sm:-mx-6 lg:-mx-10"><MediaRow title="Trending searches" list="trending" /></div>
      ) : results.isLoading ? <GridSkeleton count={12} /> : results.isError ? (
        <ErrorState message={results.error.message} onRetry={() => void results.refetch()} />
      ) : (
        <div className="space-y-10">
          {(free.data?.results.length ?? 0) > 0 && (
            <div className="-mx-4 sm:-mx-6 lg:-mx-10">
              <Row title="Watch free" href={`/free?q=${encodeURIComponent(q)}`}>
                {free.data!.results.slice(0, 12).map((f) => <FreeFilmCard key={f.id} film={f} className={rowItemClass} />)}
              </Row>
            </div>
          )}
          {people.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-bold">People</h2>
              <ul className="scrollbar-none -mx-4 flex gap-4 overflow-x-auto px-4">
                {people.map((p) => (
                  <li key={p.id} className="w-28 shrink-0 text-center">
                    <Link to={`/person/${p.id}`} className="group block">
                      <div className="mx-auto h-24 w-24 overflow-hidden rounded-full bg-surface-2">
                        {profileUrl(p.profile_path) ? <img src={profileUrl(p.profile_path)!} alt={p.name} loading="lazy" className="h-full w-full object-cover" /> : <User className="m-auto mt-6 h-12 w-12 text-muted" aria-hidden />}
                      </div>
                      <p className="mt-2 line-clamp-1 text-sm font-semibold group-hover:text-accent">{p.name}</p>
                      <p className="line-clamp-1 text-xs text-muted">{p.known_for_department}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Titles</h2>
              <div className="flex gap-1 rounded-full bg-surface-2 p-1" role="tablist" aria-label="Filter results">
                {(['all', 'movie', 'tv'] as Tab[]).map((t) => (
                  <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
                    className={cn('rounded-full px-4 py-1.5 text-sm font-medium', tab === t ? 'bg-accent text-accent-fg' : 'text-muted hover:text-fg')}>
                    {t === 'all' ? 'All' : t === 'movie' ? 'Movies' : 'TV'}
                  </button>
                ))}
              </div>
            </div>
            {media.length === 0 ? (
              <EmptyState icon={<SearchIcon className="h-7 w-7" aria-hidden />} title={`No results for “${q}”`} message="Check the spelling or try a shorter search." />
            ) : (
              <>
                <MediaGrid items={media} />
                <LoadMore hasMore={Boolean(results.hasNextPage)} loading={results.isFetchingNextPage} onLoad={loadMore} error={results.isFetchNextPageError} />
              </>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
