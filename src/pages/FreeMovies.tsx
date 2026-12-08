import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useInfiniteQuery } from '@tanstack/react-query'
import { Clapperboard, Search } from 'lucide-react'
import { Seo } from '@/components/layout/Seo'
import { FreeFilmCard } from '@/components/media/FreeFilmCard'
import { gridClass, GridSkeleton } from '@/components/media/MediaGrid'
import { Select } from '@/components/ui/Field'
import { LoadMore } from '@/components/ui/LoadMore'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { useDebounce } from '@/hooks/useDebounce'
import { cn } from '@/lib/utils'
import { ARCHIVE_GENRES, ARCHIVE_SORTS, searchArchive } from '@/services/archive'

export default function FreeMovies() {
  const [params, setParams] = useSearchParams()
  const genre = ARCHIVE_GENRES.find((g) => g === params.get('genre')) ?? ''
  const sort = ARCHIVE_SORTS.find((s) => s.value === params.get('sort'))?.value ?? 'popular'
  const [q, setQ] = useState(params.get('q') ?? '')
  const debouncedQ = useDebounce(q.trim().slice(0, 80), 400)

  const set = useCallback((key: string, value: string) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      if (value) next.set(key, value)
      else next.delete(key)
      return next
    }, { replace: true })
  }, [setParams])
  useEffect(() => set('q', debouncedQ), [debouncedQ, set])

  const filters = useMemo(() => ({ q: debouncedQ, genre, sort }), [debouncedQ, genre, sort])
  const query = useInfiniteQuery({
    queryKey: ['archive', 'search', filters],
    queryFn: ({ pageParam, signal }) => searchArchive(filters, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.total_pages ? last.page + 1 : undefined),
  })
  const films = useMemo(() => {
    const seen = new Set<string>()
    return (query.data?.pages.flatMap((p) => p.results) ?? []).filter((f) => (seen.has(f.id) ? false : (seen.add(f.id), true)))
  }, [query.data])
  const loadMore = useCallback(() => void query.fetchNextPage(), [query])

  return (
    <div className="container-page pb-10 pt-24">
      <Seo title="Watch free movies" description="Stream thousands of full-length public-domain films free — classics, film noir, westerns, horror, silent cinema and more. No subscription needed." />
      <header className="mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-accent/25 via-surface to-surface p-6 sm:p-10">
        <p className="mb-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-accent"><Clapperboard className="h-4 w-4" aria-hidden />Free & legal</p>
        <h1 className="text-3xl font-extrabold sm:text-5xl">Watch full movies free</h1>
        <p className="mt-3 max-w-2xl text-muted">Public-domain classics streamed from the Internet Archive’s Feature Films collection. Press play — no account or subscription required.</p>
      </header>

      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_200px]">
        <label className="relative block">
          <span className="sr-only">Search free movies</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} maxLength={80} placeholder="Search by title…"
            className="h-11 w-full rounded-xl border border-line bg-surface pl-11 pr-4 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25" />
        </label>
        <Select aria-label="Sort" value={sort} onChange={(e) => set('sort', e.target.value === 'popular' ? '' : e.target.value)}>
          {ARCHIVE_SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </Select>
      </div>

      <div className="scrollbar-none -mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Genres">
        {['', ...ARCHIVE_GENRES].map((g) => (
          <button key={g || 'all'} onClick={() => set('genre', g)} aria-pressed={genre === g}
            className={cn('shrink-0 rounded-full px-4 py-2 text-sm font-medium transition', genre === g ? 'bg-accent text-accent-fg' : 'bg-surface-2 hover:bg-line')}>{g || 'All'}</button>
        ))}
      </div>

      {query.isLoading ? <GridSkeleton /> : query.isError && !films.length ? (
        <ErrorState title="Couldn’t load free films" message={query.error.message} onRetry={() => void query.refetch()} />
      ) : films.length === 0 ? (
        <EmptyState title="No free films found" message="Try another title or genre." />
      ) : (
        <>
          <div className={gridClass}>{films.map((f) => <FreeFilmCard key={f.id} film={f} />)}</div>
          <LoadMore hasMore={Boolean(query.hasNextPage)} loading={query.isFetchingNextPage} onLoad={loadMore} error={query.isFetchNextPageError} />
        </>
      )}
    </div>
  )
}
