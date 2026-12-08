import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Calendar, Clock, ExternalLink, Globe, Play, Tv } from 'lucide-react'
import { Seo } from '@/components/layout/Seo'
import { CastList } from '@/components/media/CastList'
import { Poster } from '@/components/media/MediaCard'
import { ItemsRow } from '@/components/media/MediaRow'
import { Reviews } from '@/components/media/Reviews'
import { TrailerModal } from '@/components/media/TrailerModal'
import { WatchlistButton } from '@/components/media/WatchlistButton'
import { WhereToWatch } from '@/components/media/WhereToWatch'
import { buttonClass } from '@/components/ui/buttonClass'
import { RatingBadge } from '@/components/ui/Rating'
import { ErrorState, PageLoader } from '@/components/ui/States'
import { env } from '@/lib/config'
import { backdropUrl, formatDate, formatMoney, formatRuntime, posterUrl, yearOf } from '@/lib/utils'
import { HttpError } from '@/services/http'
import { getDetail, normalizeList, pickTrailer } from '@/services/tmdb'
import { getVideoForTitle } from '@/services/videos'
import type { MediaType, MovieDetail, TvDetail } from '@/types/tmdb'
import NotFound from './NotFound'
import { SeasonBrowser } from './SeasonBrowser'

const languageName = (code?: string) => {
  if (!code) return ''
  try { return new Intl.DisplayNames(undefined, { type: 'language' }).of(code) ?? code } catch { return code }
}

export default function TitleDetail({ type }: { type: MediaType }) {
  const { id: rawId } = useParams()
  const id = Number(rawId)
  const valid = Number.isInteger(id) && id > 0
  const [trailerOpen, setTrailerOpen] = useState(false)

  const query = useQuery({
    queryKey: [type, id, 'detail'],
    queryFn: ({ signal }) => getDetail(type, id, signal),
    enabled: valid,
  })
  const hosted = useQuery({
    queryKey: ['videos', 'for', type, id],
    queryFn: () => getVideoForTitle(type, id),
    enabled: valid,
  })

  if (!valid || (query.error instanceof HttpError && query.error.status === 404)) return <NotFound />
  if (query.isLoading) return <PageLoader />
  if (query.isError || !query.data) {
    return <div className="pt-24"><ErrorState message={query.error?.message} onRetry={() => void query.refetch()} /></div>
  }

  const d = query.data
  const movie = type === 'movie' ? (d as MovieDetail) : null
  const tv = type === 'tv' ? (d as TvDetail) : null
  const title = movie?.title ?? tv?.name ?? 'Untitled'
  const date = movie?.release_date ?? tv?.first_air_date ?? ''
  const runtime = movie ? formatRuntime(movie.runtime) : formatRuntime(tv?.episode_run_time[0])
  const trailer = pickTrailer(d.videos)
  const credits = movie?.credits ?? tv?.aggregate_credits ?? tv?.credits
  const directors = movie?.credits?.crew.filter((c) => c.job === 'Director') ?? []
  const writers = (movie?.credits?.crew.filter((c) => ['Screenplay', 'Writer', 'Story'].includes(c.job)) ?? []).slice(0, 3)
  const certification = movie
    ? movie.release_dates?.results.find((r) => r.iso_3166_1 === 'US')?.release_dates.find((x) => x.certification)?.certification
    : tv?.content_ratings?.results.find((r) => r.iso_3166_1 === 'US')?.rating
  const recommendations = normalizeList(d.recommendations?.results, type)
  const similar = normalizeList(d.similar?.results, type)
  const backdrop = backdropUrl(d.backdrop_path, 'original')

  const facts: [string, string][] = [
    ['Status', d.status ?? ''],
    [movie ? 'Release date' : 'First aired', formatDate(date)],
    ['Original language', languageName(d.original_language)],
    ...(movie ? [['Budget', formatMoney(movie.budget)], ['Box office', formatMoney(movie.revenue)]] as [string, string][] : []),
    ...(tv ? [['Seasons', String(tv.number_of_seasons ?? '')], ['Episodes', String(tv.number_of_episodes ?? '')], ['Network', tv.networks?.map((n) => n.name).join(', ') ?? '']] as [string, string][] : []),
  ].filter(([, v]) => v && v !== '0') as [string, string][]

  return (
    <>
      <Seo
        title={`${title}${yearOf(date) ? ` (${yearOf(date)})` : ''}`}
        description={d.overview || `Details, cast, trailer and where to watch ${title}.`}
        image={backdropUrl(d.backdrop_path, 'w1280') ?? posterUrl(d.poster_path, 'w780')}
        type={type === 'movie' ? 'video.movie' : 'video.tv_show'}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': type === 'movie' ? 'Movie' : 'TVSeries',
          name: title,
          description: d.overview,
          image: posterUrl(d.poster_path, 'w780'),
          datePublished: date || undefined,
          genre: d.genres.map((g) => g.name),
          url: `${env.siteUrl}/${type}/${id}`,
          ...(d.vote_count > 0 ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: d.vote_average.toFixed(1), bestRating: 10, ratingCount: d.vote_count } } : {}),
          ...(directors.length ? { director: directors.map((p) => ({ '@type': 'Person', name: p.name })) } : {}),
        }}
      />

      <section className="relative isolate overflow-hidden bg-black text-white">
        {backdrop && <img src={backdrop} alt="" aria-hidden fetchPriority="high" className="absolute inset-0 -z-10 h-full w-full object-cover object-top opacity-60" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black via-black/75 to-black/20" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-bg to-transparent" />
        <div className="container-page grid gap-8 pb-16 pt-28 md:grid-cols-[minmax(0,280px)_1fr] md:pb-24 md:pt-36 lg:gap-12">
          <Poster src={posterUrl(d.poster_path, 'w500')} alt={title} priority className="mx-auto hidden w-full max-w-[280px] shadow-2xl md:block" />
          <div className="max-w-3xl animate-fade-in">
            <h1 className="text-3xl font-extrabold leading-tight sm:text-5xl">
              {title} {yearOf(date) && <span className="font-medium text-white/60">({yearOf(date)})</span>}
            </h1>
            {d.tagline && <p className="mt-2 text-lg italic text-white/70">{d.tagline}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/80">
              <RatingBadge value={d.vote_average} className="text-base" />
              {certification && <span className="rounded border border-white/40 px-1.5 text-xs font-semibold">{certification}</span>}
              {date && <span className="inline-flex items-center gap-1"><Calendar className="h-4 w-4" aria-hidden />{formatDate(date)}</span>}
              {runtime && <span className="inline-flex items-center gap-1"><Clock className="h-4 w-4" aria-hidden />{runtime}</span>}
              {tv && <span className="inline-flex items-center gap-1"><Tv className="h-4 w-4" aria-hidden />{tv.number_of_seasons} season{tv.number_of_seasons === 1 ? '' : 's'}</span>}
            </div>
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="Genres">
              {d.genres.map((g) => (
                <li key={g.id}><Link to={`/${type === 'movie' ? 'movies' : 'tv'}?genre=${g.id}`} className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur hover:bg-white/20">{g.name}</Link></li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              {hosted.data && (
                <Link to={`/watch/v/${hosted.data.slug}`} className={buttonClass('light', 'lg', 'px-8')}><Play className="h-5 w-5 fill-current" aria-hidden />Watch now</Link>
              )}
              <button className={buttonClass(hosted.data ? 'glass' : 'light', 'lg', hosted.data ? undefined : 'px-8')} disabled={!trailer} onClick={() => setTrailerOpen(true)}>
                <Play className="h-5 w-5 fill-current" aria-hidden />{trailer ? 'Play trailer' : 'No trailer available'}
              </button>
              <WatchlistButton variant="glass" size="lg" target={{ media_type: type, tmdb_id: id, title, poster_path: d.poster_path }} />
            </div>
            {d.overview && (
              <div className="mt-7">
                <h2 className="mb-2 text-lg font-semibold">Overview</h2>
                <p className="leading-relaxed text-white/85">{d.overview}</p>
              </div>
            )}
            {(directors.length > 0 || writers.length > 0 || (tv?.created_by?.length ?? 0) > 0) && (
              <dl className="mt-6 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                {directors.slice(0, 2).map((p) => <div key={`d${p.id}`}><dt className="font-semibold"><Link className="hover:text-accent" to={`/person/${p.id}`}>{p.name}</Link></dt><dd className="text-white/60">Director</dd></div>)}
                {writers.map((p) => <div key={`w${p.id}${p.job}`}><dt className="font-semibold"><Link className="hover:text-accent" to={`/person/${p.id}`}>{p.name}</Link></dt><dd className="text-white/60">{p.job}</dd></div>)}
                {tv?.created_by?.map((p) => <div key={`c${p.id}`}><dt className="font-semibold"><Link className="hover:text-accent" to={`/person/${p.id}`}>{p.name}</Link></dt><dd className="text-white/60">Creator</dd></div>)}
              </dl>
            )}
          </div>
        </div>
      </section>

      <div className="space-y-12">
        {credits && <CastList cast={credits.cast} />}

        <div className="container-page grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="min-w-0 space-y-12">
            {tv && tv.seasons.length > 0 && <SeasonBrowser tvId={id} seasons={tv.seasons} />}
            <Reviews mediaType={type} tmdbId={id} title={title} posterPath={d.poster_path} />
          </div>
          <aside className="space-y-6">
            <WhereToWatch providers={d['watch/providers']?.results} title={title} />
            <section className="rounded-2xl border border-line bg-surface p-5">
              <h2 className="mb-4 text-lg font-bold">Details</h2>
              <dl className="space-y-3 text-sm">
                {facts.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}
              </dl>
              <div className="mt-5 flex flex-wrap gap-3 text-sm">
                {d.homepage && <a href={d.homepage} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline"><Globe className="h-4 w-4" aria-hidden />Official site</a>}
                {d.external_ids?.imdb_id && <a href={`https://www.imdb.com/title/${d.external_ids.imdb_id}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline"><ExternalLink className="h-4 w-4" aria-hidden />IMDb</a>}
              </div>
            </section>
          </aside>
        </div>

        <ItemsRow title="You might also like" items={recommendations} />
        <ItemsRow title={`Similar ${type === 'movie' ? 'movies' : 'shows'}`} items={similar} />
      </div>

      {trailerOpen && trailer && <TrailerModal videoKey={trailer.key} title={title} onClose={() => setTrailerOpen(false)} />}
    </>
  )
}
