import { useQuery } from '@tanstack/react-query'
import { Seo } from '@/components/layout/Seo'
import { HeroBanner, HeroSkeleton } from '@/components/media/HeroBanner'
import { ContinueWatchingRow, FreeFilmsRow, MyListRow, OriginalsRow } from '@/components/media/LibraryRows'
import { ItemsRow, MediaRow } from '@/components/media/MediaRow'
import { FreeElsewhereRow, Top10Row } from '@/components/media/SpecialRows'
import { ErrorState } from '@/components/ui/States'
import { APP_NAME, env } from '@/lib/config'
import { getList } from '@/services/tmdb'

export default function Home() {
  const trending = useQuery({ queryKey: ['list', 'trending', 1], queryFn: ({ signal }) => getList('trending', 1, signal) })

  return (
    <>
      <Seo jsonLd={{
        '@context': 'https://schema.org', '@type': 'WebSite', name: APP_NAME, url: env.siteUrl,
        potentialAction: { '@type': 'SearchAction', target: `${env.siteUrl}/search?q={query}`, 'query-input': 'required name=query' },
      }} />
      {trending.isLoading ? <HeroSkeleton /> : trending.isError ? (
        <div className="pt-24"><ErrorState title="Couldn’t load the catalog" message={trending.error.message} onRetry={() => void trending.refetch()} /></div>
      ) : <HeroBanner items={trending.data?.results ?? []} />}

      <div className="relative z-10 -mt-10 space-y-10 sm:-mt-16">
        <ContinueWatchingRow />
        <ItemsRow title="Trending this week" items={trending.data?.results.slice(6)} loading={trending.isLoading} href="/movies" />
        <Top10Row type="movie" />
        <FreeFilmsRow />
        <FreeElsewhereRow type="movie" />
        <OriginalsRow />
        <MyListRow />
        <MediaRow title="Now in cinemas" list="movie_now_playing" href="/movies?sort=primary_release_date.desc" />
        <MediaRow title="Popular movies" list="movie_popular" href="/movies" />
        <MediaRow title="Popular TV shows" list="tv_popular" href="/tv" />
        <Top10Row type="tv" />
        <FreeElsewhereRow type="tv" />
        <FreeFilmsRow title="Free classic horror" genre="Horror" />
        <MediaRow title="Top rated movies" list="movie_top_rated" href="/movies?sort=vote_average.desc" />
        <MediaRow title="Airing today" list="tv_airing_today" href="/tv" />
        <MediaRow title="Coming soon" list="movie_upcoming" />
        <FreeFilmsRow title="Free film noir" genre="Film Noir" />
        <MediaRow title="Top rated TV" list="tv_top_rated" href="/tv?sort=vote_average.desc" />
      </div>
    </>
  )
}
