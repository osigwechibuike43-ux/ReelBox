import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/context/AuthContext'
import { useInView } from '@/hooks/useInView'
import { env } from '@/lib/config'
import { cn, posterUrl } from '@/lib/utils'
import { getFreeToStream, getList } from '@/services/tmdb'
import type { MediaType } from '@/types/tmdb'
import { MediaCard, MediaCardSkeleton, Poster } from './MediaCard'
import { Row, rowItemClass } from './Row'

const regionName = (code: string) => {
  try { return new Intl.DisplayNames(undefined, { type: 'region' }).of(code) ?? code } catch { return code }
}

/** Netflix-style "Top 10" row with large outlined rank numerals. */
export function Top10Row({ type }: { type: MediaType }) {
  const { ref, inView } = useInView<HTMLDivElement>('400px', true)
  const { data, isLoading, isError } = useQuery({
    queryKey: ['list', type === 'movie' ? 'trending_movie' : 'trending_tv', 1],
    queryFn: ({ signal }) => getList(type === 'movie' ? 'trending_movie' : 'trending_tv', 1, signal),
    enabled: inView,
  })
  if (isError) return null
  const items = data?.results.slice(0, 10) ?? []
  const title = `Top 10 ${type === 'movie' ? 'movies' : 'TV shows'} this week`
  return (
    <div ref={ref} className="min-h-[260px]">
      <Row title={title}>
        {!inView || isLoading
          ? Array.from({ length: 6 }, (_, i) => <div key={i} className="w-[58vw] max-w-[300px] shrink-0 sm:w-[40vw] lg:w-[22vw]"><MediaCardSkeleton /></div>)
          : items.map((item, i) => (
            <Link key={item.id} to={`/${item.media_type}/${item.id}`} aria-label={`Number ${i + 1}: ${item.title}`}
              className="group flex w-[58vw] max-w-[300px] shrink-0 snap-start items-end sm:w-[40vw] lg:w-[22vw]">
              <span aria-hidden className={cn('rank-numeral -mr-4 shrink-0 select-none text-[9rem] sm:text-[11rem]', i === 9 && 'tracking-[-0.12em]')}>{i + 1}</span>
              <Poster src={posterUrl(item.poster_path)} alt={item.title} className="relative w-[55%] shadow-xl transition group-hover:scale-[1.04]" />
            </Link>
          ))}
      </Row>
    </div>
  )
}

/** Titles free to stream legally on licensed services (Tubi, Pluto TV, YouTube Free…) in the viewer's region. */
export function FreeElsewhereRow({ type }: { type: MediaType }) {
  const { profile } = useAuth()
  const region = profile?.region ?? env.defaultRegion
  const { ref, inView } = useInView<HTMLDivElement>('400px', true)
  const { data, isLoading, isError } = useQuery({
    queryKey: ['free-elsewhere', type, region],
    queryFn: ({ signal }) => getFreeToStream(type, region, 1, signal),
    enabled: inView,
  })
  if (isError || (data && data.results.length === 0)) return null
  return (
    <div ref={ref} className="min-h-[300px]">
      <Row title={`Free ${type === 'movie' ? 'movies' : 'series'} to stream in ${regionName(region)}`}
        subtitle="Legally free (or free with ads) on services like Tubi, Pluto TV and YouTube — open a title to see where">
        {!inView || isLoading || !data
          ? Array.from({ length: 8 }, (_, i) => <div key={i} className={rowItemClass}><MediaCardSkeleton /></div>)
          : data.results.map((item) => <MediaCard key={item.id} item={item} className={rowItemClass} />)}
      </Row>
    </div>
  )
}
