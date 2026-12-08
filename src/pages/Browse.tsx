import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { SlidersHorizontal, X } from 'lucide-react'
import { Seo } from '@/components/layout/Seo'
import { GridSkeleton, MediaGrid } from '@/components/media/MediaGrid'
import { Select } from '@/components/ui/Field'
import { LoadMore } from '@/components/ui/LoadMore'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { cn } from '@/lib/utils'
import { discover, getGenres, SORT_OPTIONS, type DiscoverFilters } from '@/services/tmdb'
import type { MediaType } from '@/types/tmdb'

const LANGUAGES = [
  { value: '', label: 'Any language' }, { value: 'en', label: 'English' }, { value: 'yo', label: 'Yoruba' },
  { value: 'ig', label: 'Igbo' }, { value: 'ha', label: 'Hausa' }, { value: 'fr', label: 'French' },
  { value: 'es', label: 'Spanish' }, { value: 'ko', label: 'Korean' }, { value: 'ja', label: 'Japanese' },
  { value: 'hi', label: 'Hindi' }, { value: 'zh', label: 'Chinese' }, { value: 'tr', label: 'Turkish' },
]
const thisYear = new Date().getFullYear()
const YEARS = Array.from({ length: thisYear - 1949 }, (_, i) => String(thisYear + 1 - i))

const pick = (v: string | null, allowed: (v: string) => boolean) => (v && allowed(v) ? v : '')

export default function Browse({ type }: { type: MediaType }) {
  const [params, setParams] = useSearchParams()
  const filters: DiscoverFilters = useMemo(() => ({
    genre: pick(params.get('genre'), (v) => /^\d{1,6}$/.test(v)),
    year: pick(params.get('year'), (v) => YEARS.includes(v)),
    sort: pick(params.get('sort'), (v) => SORT_OPTIONS.some((o) => o.value === v)),
    minRating: pick(params.get('rating'), (v) => ['5', '6', '7', '8'].includes(v)),
    language: pick(params.get('lang'), (v) => LANGUAGES.some((l) => l.value === v)),
  }), [params])

  const genres = useQuery({ queryKey: ['genres', type], queryFn: () => getGenres(type), staleTime: Infinity })
  const query = useInfiniteQuery({
    queryKey: ['discover', type, filters],
    queryFn: ({ pageParam, signal }) => discover(type, filters, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < Math.min(last.total_pages, 500) ? last.page + 1 : undefined),
  })
  const items = useMemo(() => {
    const seen = new Set<number>()
    return (query.data?.pages.flatMap((p) => p.results) ?? []).filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)))
  }, [query.data])

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }
  const loadMore = useCallback(() => void query.fetchNextPage(), [query])
  const label = type === 'movie' ? 'Movies' : 'TV Shows'
  const activeGenre = genres.data?.find((g) => String(g.id) === filters.genre)
  const hasFilters = Boolean(filters.genre || filters.year || filters.minRating || filters.language || filters.sort)

  return (
    <div className="container-page pb-10 pt-24">
      <Seo title={activeGenre ? `${activeGenre.name} ${label}` : `Browse ${label}`} description={`Explore ${activeGenre ? `${activeGenre.name.toLowerCase()} ` : ''}${label.toLowerCase()} — filter by genre, year, rating and language, watch trailers and find where to stream.`} />
      <header className="mb-6">
        <h1 className="text-3xl font-extrabold sm:text-4xl">{activeGenre ? `${activeGenre.name} ${label.toLowerCase()}` : label}</h1>
        {query.data && <p className="mt-1 text-sm text-muted">{query.data.pages[0]?.total_results.toLocaleString()} titles</p>}
      </header>

      <div className="scrollbar-none -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Genres">
        <button onClick={() => set('genre', '')} aria-pressed={!filters.genre}
          className={cn('shrink-0 rounded-full px-4 py-2 text-sm font-medium transition', !filters.genre ? 'bg-accent text-accent-fg' : 'bg-surface-2 hover:bg-line')}>All</button>
        {genres.data?.map((g) => (
          <button key={g.id} onClick={() => set('genre', String(g.id))} aria-pressed={filters.genre === String(g.id)}
            className={cn('shrink-0 rounded-full px-4 py-2 text-sm font-medium transition', filters.genre === String(g.id) ? 'bg-accent text-accent-fg' : 'bg-surface-2 hover:bg-line')}>{g.name}</button>
        ))}
      </div>

      <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4 lg:flex lg:items-end">
        <Select label="Sort by" value={filters.sort || 'popularity.desc'} onChange={(e) => set('sort', e.target.value === 'popularity.desc' ? '' : e.target.value)} wrapClassName="lg:w-48">
          {SORT_OPTIONS.filter((o) => type === 'movie' || o.value !== 'revenue.desc').map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
        <Select label="Year" value={filters.year} onChange={(e) => set('year', e.target.value)} wrapClassName="lg:w-36">
          <option value="">Any year</option>
          {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
        </Select>
        <Select label="Rating" value={filters.minRating} onChange={(e) => set('rating', e.target.value)} wrapClassName="lg:w-36">
          <option value="">Any rating</option>
          {['8', '7', '6', '5'].map((r) => <option key={r} value={r}>{r}+ ★</option>)}
        </Select>
        <Select label="Language" value={filters.language} onChange={(e) => set('lang', e.target.value)} wrapClassName="lg:w-44">
          {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
        </Select>
        {hasFilters && (
          <button onClick={() => setParams({}, { replace: true })} className="col-span-2 flex h-11 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-medium text-muted hover:bg-surface-2 hover:text-fg md:col-span-4 lg:col-span-1">
            <X className="h-4 w-4" aria-hidden />Clear filters
          </button>
        )}
      </div>

      {query.isLoading ? <GridSkeleton /> : query.isError && !items.length ? (
        <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState icon={<SlidersHorizontal className="h-7 w-7" aria-hidden />} title="No titles match these filters" message="Try a different genre, year or language." />
      ) : (
        <>
          <MediaGrid items={items} />
          <LoadMore hasMore={Boolean(query.hasNextPage)} loading={query.isFetchingNextPage} onLoad={loadMore} error={query.isFetchNextPageError} />
        </>
      )}
    </div>
  )
}
